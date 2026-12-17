// Run with: node --test lib/promptify.test.mjs
// These tests don't call a provider, so they don't spend any free quota.

import assert from "node:assert/strict";
import test from "node:test";

import { PERSONAS, buildSystemPrompt } from "./personas.js";
import { parseModelOutput } from "./providers.js";
import { decideRoute, detectMode } from "./router.js";

test("the interface has four personas and sixteen playbooks", () => {
  assert.deepEqual(
    PERSONAS.map((persona) => persona.id),
    ["swe", "email", "research", "docs"],
  );
  assert.equal(
    PERSONAS.reduce((sum, persona) => sum + persona.modes.length, 0),
    16,
  );
});

test("software requests detect their internal playbook", () => {
  assert.equal(
    detectMode("swe", "Checkout total is wrong sometimes until refresh. Fix the bug.").mode.id,
    "debug",
  );
  assert.equal(
    detectMode("swe", "Design a scalable production architecture for a web application.").mode.id,
    "architecture",
  );
  assert.equal(
    detectMode("swe", "Review this PR and refactor the duplicated payment code.").mode.id,
    "review",
  );
  assert.equal(
    detectMode("swe", "Build a habit app with streaks and reminders.").mode.id,
    "build",
  );
});

test("awkward email and product notes don't fall into generic modes", () => {
  assert.equal(
    detectMode("email", "Tell the client launch is delayed because testing found a problem.").mode.id,
    "sensitive",
  );
  assert.equal(
    detectMode("docs", "I need a PRD for Promptify v2, but I don't have usage numbers.").mode.id,
    "prd",
  );
});

test("routing considers length and depth, not only the persona", () => {
  const shortBug = decideRoute({
    personaId: "swe",
    modeId: "debug",
    depth: "standard",
    input: "The total is stale after a coupon.",
  });
  assert.equal(shortBug.primary.provider, "groq");

  const longArchitecture = decideRoute({
    personaId: "swe",
    modeId: "architecture",
    depth: "deep",
    input: "context ".repeat(1400),
  });
  assert.equal(longArchitecture.primary.provider, "gemini");
  assert.equal(longArchitecture.chain.some((step) => step.provider === "groq"), false);

  const research = decideRoute({
    personaId: "research",
    modeId: "decision",
    depth: "standard",
    input: "Compare the realistic free options.",
  });
  assert.equal(research.primary.model, "gemini-3.8-flash");
});

test("every OpenRouter fallback is explicitly free", () => {
  for (const persona of PERSONAS) {
    for (const mode of persona.modes) {
      const route = decideRoute({
        personaId: persona.id,
        modeId: mode.id,
        depth: "deep",
        input: "A realistic request with constraints.",
      });
      for (const step of route.chain.filter((item) => item.provider === "openrouter")) {
        assert.ok(step.model === "openrouter/free" || step.model.endsWith(":free"));
      }
    }
  }
});

test("the system prompt loads one playbook and protects missing facts", () => {
  const prompt = buildSystemPrompt("swe", "debug", {
    target: "coding-agent",
    depth: "standard",
  });
  assert.match(prompt, /root causes/);
  assert.match(prompt, /"gaps"/);
  assert.match(prompt, /Never invent/);
  assert.doesNotMatch(prompt, /migration stages, risks, rollback/i);
});

test("model output is validated before it reaches the frontend", () => {
  const output = parseModelOutput(`\`\`\`json
    {
      "title": "Stale checkout total",
      "gaps": ["No exact error was provided"],
      "assumptions": [],
      "sections": [
        { "title": "Role", "type": "paragraph", "content": "You are a senior engineer." },
        { "title": "Constraints", "type": "list", "content": ["Don't rewrite checkout."] }
      ]
    }
  \`\`\``);

  assert.equal(output.title, "Stale checkout total");
  assert.equal(output.sections.length, 2);
  assert.throws(() => parseModelOutput("not json"));
});
