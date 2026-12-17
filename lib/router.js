// lib/router.js
//
// Pure routing logic: no network calls and no environment variables. The
// browser can import this file to preview a decision, while the API route
// imports exactly the same code to make the real one.

import { getMode, getPersona } from "./personas.js";

export const MODELS = {
  groqReasoning: {
    provider: "groq",
    providerLabel: "Groq",
    model: "openai/gpt-oss-120b",
    modelLabel: "GPT-OSS 120B",
    quota: "Free · 10/min · 100/day · 8K tokens/min",
  },
  geminiFlash: {
    provider: "gemini",
    providerLabel: "Google AI Studio",
    model: "gemini-3.8-flash",
    modelLabel: "Gemini 3.8 Flash",
    quota: "Free · roughly 20/day · scarce",
  },
  geminiLite: {
    provider: "gemini",
    providerLabel: "Google AI Studio",
    model: "gemini-3.5-flash-lite",
    modelLabel: "Gemini 3.5 Flash-Lite",
    quota: "Free · roughly 500/day · long context",
  },
  openrouterFree: {
    provider: "openrouter",
    providerLabel: "OpenRouter",
    model: "openrouter/free",
    modelLabel: "Free router",
    quota: "Free · 20/min · 50/day · models rotate",
  },
};

function normalize(value) {
  return ` ${String(value || "")
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[^a-z0-9']+/g, " ")
    .trim()} `;
}

function keywordWeight(keyword) {
  return keyword.includes(" ") ? 3 : keyword.length > 7 ? 2 : 1;
}

// Classification is deliberately boring code. A model call here would burn
// scarce free quota to answer a question that phrase scoring usually knows.
export function detectMode(personaId, input) {
  const persona = getPersona(personaId);
  const text = normalize(input);

  const scored = persona.modes.map((mode) => {
    const matched = mode.keywords.filter((keyword) =>
      text.includes(normalize(keyword)),
    );
    return {
      mode,
      matched,
      score: matched.reduce((sum, keyword) => sum + keywordWeight(keyword), 0),
    };
  });
  const ranked = [...scored].sort((a, b) => b.score - a.score);
  const best = ranked[0];

  return {
    mode: best.score === 0 ? persona.modes[0] : best.mode,
    matched: best.matched.slice(0, 4),
    confidence:
      best.score === 0
        ? "default"
        : best.score >= 4 || best.score - ranked[1].score >= 3
          ? "clear"
          : "weak",
    scores: scored.map(({ mode, score }) => ({ id: mode.id, score })),
  };
}

function uniqueChain(models) {
  const seen = new Set();
  return models.filter((model) => {
    if (seen.has(model.model)) return false;
    seen.add(model.model);
    return true;
  });
}

// Persona alone is too blunt. A 200-character bug and a 9,000-character
// architecture dump both say "Software Engineer", but they don't belong
// with the same provider. Length and depth therefore form part of the route.
export function decideRoute({ personaId, modeId, depth = "standard", input = "" }) {
  const persona = getPersona(personaId);
  const mode = getMode(persona, modeId);
  const characters = String(input).trim().length;
  const estimatedTokens = Math.max(1, Math.ceil(characters / 4));
  const longDump = characters > 5000;

  let primary;
  let reason;

  if (persona.id === "swe") {
    if (mode.id === "architecture" && (depth === "deep" || longDump)) {
      primary = MODELS.geminiFlash;
      reason =
        "Architecture at this depth needs synthesis across a lot of context, which is where Gemini Flash earns its scarce daily quota.";
    } else if (longDump) {
      primary = MODELS.geminiLite;
      reason =
        "This dump is long enough to crowd Groq's 8K tokens-per-minute ceiling, so Gemini's long context is the safer first stop.";
    } else {
      primary = MODELS.groqReasoning;
      reason =
        "Building, debugging, and reviewing need tight reasoning and clean JSON in a small window. GPT-OSS 120B is the strongest practical free option for that.";
    }
  } else if (persona.id === "email") {
    if (mode.id === "sensitive" && depth !== "quick") {
      primary = MODELS.geminiFlash;
      reason =
        "Difficult news is occasional and consequential, so nuance matters more here than preserving a few requests.";
    } else {
      primary = MODELS.geminiLite;
      reason =
        "Email is mostly a tone task. Flash-Lite handles it well and leaves Groq's daily tokens for code.";
    }
  } else if (persona.id === "research") {
    if (depth === "quick") {
      primary = MODELS.geminiLite;
      reason =
        "A quick research brief doesn't need the best model, so Flash stays available for the questions that do.";
    } else {
      primary = MODELS.geminiFlash;
      reason =
        "Framing the question, choosing criteria, and anticipating counter-evidence is exactly what the strongest free model should handle.";
    }
  } else if (depth === "deep") {
    primary = MODELS.geminiFlash;
    reason =
      "Deep documentation means holding all the notes in mind while structuring them, so this gets Gemini Flash.";
  } else {
    primary = MODELS.geminiLite;
    reason =
      "Documentation usually needs restructuring and context more than hard reasoning, which suits Flash-Lite's allowance.";
  }

  const fallbacks =
    primary === MODELS.geminiFlash
      ? [MODELS.groqReasoning, MODELS.geminiLite, MODELS.openrouterFree]
      : primary === MODELS.geminiLite
        ? depth === "deep"
          ? [MODELS.geminiFlash, MODELS.groqReasoning, MODELS.openrouterFree]
          : [MODELS.groqReasoning, MODELS.openrouterFree]
        : [MODELS.geminiLite, MODELS.openrouterFree];

  // Long inputs shouldn't fall back to Groq first merely because the primary
  // had a bad minute; its token ceiling was the original problem.
  const chain = uniqueChain([primary, ...fallbacks]).filter(
    (step, index) => !(longDump && index > 0 && step.provider === "groq" && characters > 9000),
  );

  return {
    primary,
    chain,
    reason,
    estimatedTokens,
    longDump,
    scarce: primary === MODELS.geminiFlash,
    signals: [
      persona.label,
      mode.label,
      longDump ? "long dump" : "normal length",
      `${depth} depth`,
    ],
  };
}
