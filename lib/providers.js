// lib/providers.js — SERVER ONLY. Never import this file into app/page.js.
//
// Groq, Gemini's OpenAI-compatible surface, and OpenRouter all accept chat
// completions, so plain fetch covers the whole free pool. That means no new
// packages and no three SDKs to keep current.

const ENDPOINTS = {
  groq: "https://api.groq.com/openai/v1/chat/completions",
  gemini:
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
};

function apiKey(provider) {
  if (provider === "groq") return process.env.GROQ_API_KEY;
  if (provider === "gemini") {
    return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  }
  return process.env.OPENROUTER_API_KEY;
}

export function configuredProviders() {
  return {
    groq: Boolean(apiKey("groq")),
    gemini: Boolean(apiKey("gemini")),
    openrouter: Boolean(apiKey("openrouter")),
  };
}

// Free model IDs get retired. Keeping overrides in the environment turns
// that event into a settings change instead of an emergency code change.
// The old GROQ_MODEL variable is intentionally ignored: in the v1 code it
// often pointed at a Llama model that Groq no longer serves for free users.
function resolveModel(step) {
  const overrides = {
    "openai/gpt-oss-120b": process.env.GROQ_REASONING_MODEL,
    "gemini-3.8-flash": process.env.GEMINI_FLASH_MODEL,
    "gemini-3.5-flash-lite": process.env.GEMINI_LITE_MODEL,
    "openrouter/free": process.env.OPENROUTER_FREE_MODEL,
  };
  return overrides[step.model] || step.model;
}

// This guardrail keeps a fallback from quietly becoming a bill.
function assertFree(step, model) {
  if (
    step.provider === "openrouter" &&
    model !== "openrouter/free" &&
    !model.endsWith(":free")
  ) {
    throw new Error(`Refusing non-free OpenRouter model: ${model}`);
  }
}

function textFromContent(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === "string" ? part : part?.text || ""))
      .join("");
  }
  return "";
}

function strings(value, limit = 6) {
  return Array.isArray(value)
    ? value.map(String).map((item) => item.trim()).filter(Boolean).slice(0, limit)
    : [];
}

export function parseModelOutput(text) {
  const cleaned = String(text || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Model didn't return JSON");

  const data = JSON.parse(cleaned.slice(start, end + 1));
  if (!Array.isArray(data?.sections)) {
    throw new Error("Model JSON didn't contain sections");
  }

  const sections = data.sections
    .filter((section) => typeof section?.title === "string" && section.content != null)
    .slice(0, 12)
    .map((section) => {
      const isList = section.type === "list" || Array.isArray(section.content);
      return {
        title: section.title.trim().slice(0, 90),
        type: isList ? "list" : "paragraph",
        content: isList
          ? strings(Array.isArray(section.content) ? section.content : [section.content], 10)
          : String(section.content).trim(),
      };
    })
    .filter((section) =>
      Array.isArray(section.content)
        ? section.content.length > 0
        : section.content.length > 0,
    );

  if (!sections.length) throw new Error("Model JSON contained no usable sections");

  return {
    title:
      typeof data.title === "string" && data.title.trim()
        ? data.title.trim().slice(0, 140)
        : "Optimized prompt",
    gaps: strings(data.gaps),
    assumptions: strings(data.assumptions),
    // This field intentionally keeps the exact v1 shape, so the frontend
    // didn't need to be rewritten just because the engine improved.
    sections,
  };
}

async function callProvider(step, { systemPrompt, input, temperature, depth, timeoutMs }) {
  const key = apiKey(step.provider);
  if (!key) {
    const error = new Error("No API key configured");
    error.code = "NO_KEY";
    throw error;
  }

  const model = resolveModel(step);
  assertFree(step, model);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const body = {
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `My rough notes:\n\n${input}` },
      ],
      temperature,
      max_tokens: depth === "deep" ? 3000 : depth === "quick" ? 1800 : 2400,
    };

    if (step.provider === "groq") {
      body.response_format = { type: "json_object" };
      if (model.includes("gpt-oss")) {
        body.reasoning_effort = depth === "deep" ? "medium" : "low";
      }
    }

    const response = await fetch(ENDPOINTS[step.provider], {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        ...(step.provider === "openrouter"
          ? {
              "X-Title": "Promptify",
              ...(process.env.PROMPTIFY_SITE_URL
                ? { "HTTP-Referer": process.env.PROMPTIFY_SITE_URL }
                : {}),
            }
          : {}),
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 300);
      const error = new Error(`${step.providerLabel} returned ${response.status}: ${detail}`);
      error.status = response.status;
      throw error;
    }

    const json = await response.json();
    const text = textFromContent(json?.choices?.[0]?.message?.content);
    if (!text) throw new Error(`${step.providerLabel} returned an empty completion`);

    // Parsing happens inside the attempt. In v1, malformed JSON had no HTTP
    // status, so the fallback logic treated it as fatal; now it's simply a
    // reason to ask the next provider.
    return { output: parseModelOutput(text), model };
  } finally {
    clearTimeout(timer);
  }
}

function publicStatus(error) {
  if (error?.code === "NO_KEY") return "skipped — no key";
  if (error?.name === "AbortError") return "timed out";
  if (error?.status) return `HTTP ${error.status}`;
  if (/JSON|sections|empty/i.test(error?.message || "")) return "unusable output";
  return "failed";
}

// A 429 from a free tier is normal weather. Walk the chain, record what
// happened for the UI, and only surface an error when nobody can answer.
export async function runProviderChain(chain, options) {
  const attempts = [];
  const deadline = Date.now() + 50_000;

  for (const step of chain) {
    const remaining = deadline - Date.now();
    if (remaining < 2500) break;

    try {
      const { output, model } = await callProvider(step, {
        ...options,
        timeoutMs: Math.min(20_000, remaining),
      });
      attempts.push({ provider: step.providerLabel, model, status: "ok" });
      return { output, used: { ...step, model }, attempts };
    } catch (error) {
      const model = resolveModel(step);
      attempts.push({ provider: step.providerLabel, model, status: publicStatus(error) });
      if (error?.code !== "NO_KEY") {
        console.warn(`[Promptify] ${step.providerLabel}/${model} failed:`, error.message);
      }
    }
  }

  return { output: null, used: null, attempts };
}
