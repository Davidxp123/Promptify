// app/api/improvise/route.js
//
// Thin orchestration only. Personas live in lib/personas.js, decisions in
// lib/router.js, and network/fallback behavior in lib/providers.js.

import { buildSystemPrompt, getMode, getPersona } from "@/lib/personas";
import { configuredProviders, runProviderChain } from "@/lib/providers";
import { decideRoute, detectMode } from "@/lib/router";

export const maxDuration = 60;

const MAX_INPUT_CHARACTERS = 12_000;
const TARGETS = new Set(["coding-agent", "claude", "chatgpt", "gemini", "any"]);
const DEPTHS = new Set(["quick", "standard", "deep"]);

// Lets an older frontend keep working while you deploy the new page.
const LEGACY_MODES = {
  architecture: { persona: "swe", playbook: "architecture" },
  "code-review": { persona: "swe", playbook: "review" },
  prd: { persona: "docs", playbook: "prd" },
};

// Free quota belongs to your API key, not to each visitor. This lightweight
// limit won't be perfect across serverless instances, but it stops one
// browser from casually spending the whole day's Gemini Flash allowance.
// Set PROMPTIFY_RATE_LIMIT=0 locally if it ever gets in your way.
const rateLimitStore = (globalThis.__promptifyRateLimit ||= new Map());

function isRateLimited(request) {
  const limit = Number(process.env.PROMPTIFY_RATE_LIMIT ?? 15);
  if (!Number.isFinite(limit) || limit <= 0) return false;

  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip");
  if (!ip) return false;

  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (rateLimitStore.get(ip) || []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) return true;

  recent.push(now);
  rateLimitStore.set(ip, recent);

  if (rateLimitStore.size > 1000) {
    for (const [key, times] of rateLimitStore) {
      if (!times.some((time) => now - time < windowMs)) rateLimitStore.delete(key);
    }
  }
  return false;
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const input = typeof body?.input === "string" ? body.input.trim() : "";

    if (!input) {
      return Response.json(
        { error: "Please provide some raw thoughts to improvise." },
        { status: 400 },
      );
    }
    if (input.length > MAX_INPUT_CHARACTERS) {
      return Response.json(
        { error: `Please keep the dump under ${MAX_INPUT_CHARACTERS.toLocaleString()} characters.` },
        { status: 400 },
      );
    }
    if (isRateLimited(request)) {
      return Response.json(
        { error: "You've hit Promptify's short-term limit. Give it a few minutes and try again." },
        { status: 429 },
      );
    }

    const legacy = LEGACY_MODES[body.mode];
    const persona = getPersona(body.persona || legacy?.persona || body.mode);
    const detection = detectMode(persona.id, input);
    const requestedPlaybook = body.playbook || legacy?.playbook;
    const mode = requestedPlaybook ? getMode(persona, requestedPlaybook) : detection.mode;
    const target = TARGETS.has(body.target) ? body.target : "any";
    const depth = DEPTHS.has(body.depth) ? body.depth : "standard";
    const route = decideRoute({ personaId: persona.id, modeId: mode.id, depth, input });

    const result = await runProviderChain(route.chain, {
      systemPrompt: buildSystemPrompt(persona.id, mode.id, { target, depth }),
      input,
      depth,
      // 0.6 was high for a structured rewriting job. Email gets a little
      // room; code, research, and documentation stay close to the notes.
      temperature:
        persona.id === "email"
          ? mode.id === "sensitive"
            ? 0.25
            : 0.4
          : persona.id === "swe"
            ? 0.15
            : 0.2,
    });

    if (!result.output) {
      const anyKey = Object.values(configuredProviders()).some(Boolean);
      return Response.json(
        {
          error: anyKey
            ? "Every free provider is busy or rate-limited right now. Try again in a minute."
            : "Promptify doesn't have a provider key yet. Add GROQ_API_KEY or GEMINI_API_KEY.",
          meta: { attempts: result.attempts, routeReason: route.reason },
        },
        { status: 503 },
      );
    }

    return Response.json({
      persona: persona.id,
      personaLabel: persona.label,
      playbook: {
        id: mode.id,
        label: mode.label,
        detectedAutomatically: !requestedPlaybook,
        matchedSignals: detection.matched,
      },
      title: result.output.title,
      gaps: result.output.gaps,
      assumptions: result.output.assumptions,
      // Same field and shape as v1, so older rendering code still works.
      sections: result.output.sections,
      meta: {
        provider: result.used.providerLabel,
        model: result.used.model,
        modelLabel: result.used.modelLabel,
        routeReason: route.reason,
        chain: route.chain.map((step) => ({
          provider: step.providerLabel,
          model: step.model,
          modelLabel: step.modelLabel,
        })),
        attempts: result.attempts,
      },
    });
  } catch (error) {
    console.error("[/api/improvise] error:", error);
    return Response.json(
      { error: "Something went wrong generating your prompt. Please try again in a moment." },
      { status: 500 },
    );
  }
}
