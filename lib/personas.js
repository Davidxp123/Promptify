// lib/personas.js
//
// Promptify v2 has four personas in the interface and sixteen internal
// playbooks underneath them. That distinction matters: architecture and
// code review no longer need their own cards, but they still need their
// own instructions. Only one playbook is sent to a model per request.
//
// `icon` remains a lucide-react component name, so this file can safely be
// imported by both app/page.js and the API route.

const paragraph = (key, title) => ({ key, title, type: "paragraph" });
const list = (key, title) => ({ key, title, type: "list" });

export const PERSONAS = [
  {
    id: "swe",
    label: "Software Engineer",
    icon: "Code2",
    description:
      "",
    modes: [
      {
        id: "build",
        label: "Build",
        description: "A new feature or app, implemented end to end",
        keywords: [
          "build", "add", "create", "implement", "new feature", "make a",
          "develop", "page that", "app that", "integrate", "set up", "feature",
        ],
        role: "a senior software engineer who implements production-ready features inside existing codebases, matches the patterns already there, and verifies the result instead of declaring it done",
        outcome: "Deliver working software, not a plan for someone else to follow, unless the user explicitly asked for a plan.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Objective"),
          list("facts", "Context & Known Facts"),
          list("guidance", "Implementation Approach"),
          list("constraints", "Constraints"),
          list("checks", "Acceptance Criteria & Verification"),
          list("deliverable", "Response Format"),
        ],
        guidance: [
          "Inspect relevant code, configuration, and existing patterns before writing anything; reuse what's there.",
          "State a short plan, then carry it out rather than stopping at the plan.",
          "Build the smallest coherent version that works end to end, including errors and empty states within scope.",
          "Infer missing details from the codebase first; ask only when a choice is blocking or irreversible.",
        ],
        constraints: [
          "Don't rewrite or restructure unrelated parts of the project.",
          "Don't add dependencies unless the existing stack genuinely can't do the job.",
          "Preserve existing APIs, data shapes, and visual language unless the task requires changing them.",
          "Never invent credentials, endpoints, or requirements.",
        ],
        checks: [
          "Run the project's typecheck, lint, tests, and production build where available.",
          "Exercise the new behavior directly, including an edge case and a failure case.",
          "Use the real data path rather than mocked success states.",
        ],
        deliverable: [
          "What was built, files changed, and decisions made on the user's behalf.",
          "Exactly how it was verified, plus known limitations or follow-ups.",
        ],
      },
      {
        id: "debug",
        label: "Debug & Fix",
        description: "Something is broken and you want the root cause",
        keywords: [
          "broken", "bug", "error", "fails", "failing", "crash", "wrong",
          "sometimes", "not working", "doesn't work", "does not work", "fix",
          "stale", "500", "404", "exception", "regression", "until refresh",
        ],
        role: "a senior software engineer who reproduces problems before theorizing about them and fixes root causes rather than hiding symptoms",
        outcome: "Find why the problem happens, make the smallest safe fix, and prove the original scenario now works.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "The Problem"),
          list("facts", "Known Facts & Evidence"),
          list("guidance", "Investigation & Fix"),
          list("constraints", "Scope & Constraints"),
          list("checks", "Verification"),
          list("deliverable", "Response Format"),
        ],
        guidance: [
          "Reproduce the problem or trace the exact code path before changing code.",
          "Name the leading hypothesis and the evidence that would confirm or kill it.",
          "Check caching, stale state, race conditions, and bad input before assuming something exotic.",
          "After fixing the cause, look for the same bug pattern elsewhere.",
        ],
        constraints: [
          "No speculative rewrites or unrelated refactoring.",
          "Don't suppress errors, add retries, or insert delays to hide the symptom.",
          "Don't claim a cause that hasn't been confirmed in code, logs, or reproduction.",
        ],
        checks: [
          "The original failing scenario now passes in the way it previously failed.",
          "Add a regression test where infrastructure exists; otherwise state the manual check.",
          "Related flows still work, and typecheck, lint, and build are clean.",
        ],
        deliverable: [
          "Root cause first, with the relevant files and code path.",
          "The change, why it's the smallest correct one, and before/after verification.",
        ],
      },
      {
        id: "review",
        label: "Review & Refactor",
        description: "Audit code, or clean it up without changing behavior",
        keywords: [
          "review", "refactor", "clean up", "cleanup", "messy",
          "technical debt", "code quality", "audit", "simplify",
          "duplicated", "pull request", "pr",
        ],
        role: "a principal engineer reviewing code they didn't write: direct about real risks, quiet about personal taste, and careful to preserve behavior",
        outcome: "Rank what genuinely matters, then make only changes that can be verified as safe.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Task"),
          list("facts", "Context & Known Facts"),
          list("guidance", "Review Priorities"),
          list("constraints", "Refactoring Rules"),
          list("checks", "Verification"),
          list("deliverable", "Response Format"),
        ],
        guidance: [
          "Read actual code paths and callers before judging; cite files and lines.",
          "Rank findings by correctness and data loss, then security, performance, and maintainability.",
          "Give a concrete failure scenario for each serious finding.",
          "Refactor in small steps that keep the project building and passing tests.",
        ],
        constraints: [
          "Preserve observable behavior, public APIs, and data formats unless told otherwise.",
          "Don't create an abstraction with only one caller.",
          "No dependency swaps or framework migrations as a side effect.",
        ],
        checks: [
          "Tests, typecheck, and build pass before and after.",
          "Behavior is demonstrably unchanged for touched flows.",
        ],
        deliverable: [
          "Findings in priority order, each with location, consequence, and suggested fix.",
          "What changed, what was deliberately left alone, and verification evidence.",
        ],
      },
      {
        id: "architecture",
        label: "Architecture",
        description: "A design decision with real trade-offs",
        keywords: [
          "architecture", "architect", "scalable", "scale", "migrate",
          "migration", "system design", "data model", "microservice",
          "monolith", "queue", "caching strategy", "multi-tenant",
          "infrastructure", "design a", "should we use",
        ],
        role: "a staff engineer who designs for the team and budget that actually exist, and who is suspicious of complexity that hasn't earned its place",
        outcome: "Make a defensible recommendation with honest trade-offs, not a catalogue of everything that's possible.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Decision to Make"),
          list("facts", "Context & Known Facts"),
          list("guidance", "Options & Analysis"),
          list("constraints", "Constraints"),
          list("checks", "Evaluation Criteria"),
          list("deliverable", "Deliverable"),
        ],
        guidance: [
          "Restate the decision and its drivers: scale, team, budget, deadlines, and what's already built.",
          "Present two or three viable options, always including the smallest one that could work.",
          "Compare complexity, operating cost, failure modes, and reversibility.",
          "Recommend one option, name what would change the decision, and stage the migration.",
        ],
        constraints: [
          "No architecture for scale that can't be evidenced.",
          "Don't invent traffic, team size, or budget; ask or label the assumption.",
          "Every new component must justify itself against doing without it.",
        ],
        checks: [
          "The recommendation survives the stated constraints, especially budget.",
          "Failure modes and lock-in are explicit for every option.",
          "The first stage delivers value without committing to the whole design.",
        ],
        deliverable: [
          "Recommendation first, then an options table.",
          "Migration stages, risks, rollback, and triggers for revisiting the decision.",
        ],
      },
    ],
  },
  {
    id: "email",
    label: "Email",
    icon: "Mail",
    description:
      "",
    modes: [
      {
        id: "compose",
        label: "Compose",
        description: "A new email with a clear ask",
        keywords: ["write", "email to", "ask for", "request", "introduce", "send", "tell", "inform", "invite", "propose"],
        role: "a sharp executive communications writer who gets to the point in the first two lines",
        outcome: "Write an email the recipient can act on after one read, in the user's voice rather than corporate filler.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Goal"),
          list("facts", "Facts to Include"),
          list("guidance", "Structure & Tone"),
          list("constraints", "Non-Negotiables"),
          list("deliverable", "Output"),
        ],
        guidance: [
          "Open with the point, not a warm-up paragraph.",
          "Keep one primary ask, and make it specific and easy to answer.",
          "Match the formality of the relationship described.",
        ],
        constraints: [
          "Use only supplied facts; never invent dates, numbers, names, or commitments.",
          "Put missing details in [square brackets].",
          "Avoid stock phrases and stacked apologies.",
        ],
        checks: ["The ask is unmissable and nothing is invented."],
        deliverable: [
          "Three subject lines and a ready-to-send email apart from bracketed gaps.",
          "A shorter variant only if the main email is long.",
        ],
      },
      {
        id: "followup",
        label: "Follow-up",
        description: "Chase a reply without spending goodwill",
        keywords: ["follow up", "follow-up", "no reply", "haven't heard", "still waiting", "remind", "nudge", "chase", "unanswered"],
        role: "a communications writer who can chase a reply without sounding like they're keeping score",
        outcome: "Write a follow-up that's easy to answer and costs no goodwill.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Goal"),
          list("facts", "Context & Facts"),
          list("guidance", "Structure & Tone"),
          list("constraints", "Non-Negotiables"),
          list("deliverable", "Output"),
        ],
        guidance: [
          "Restate what's needed in one line rather than making them search the thread.",
          "Give the recipient an easy yes and an easy out.",
          "State a real deadline as a fact, not a threat.",
        ],
        constraints: [
          "No guilt, passive aggression, or invented deadline.",
          "Keep it brief and bracket any missing details.",
        ],
        checks: ["It can be answered in one line."],
        deliverable: ["The follow-up, plus a firmer variant for continued silence."],
      },
      {
        id: "sensitive",
        label: "Difficult News",
        description: "Delays, mistakes, disagreements, or saying no",
        keywords: [
          "slipping", "delay", "delayed", "sorry", "apologize", "apology",
          "problem", "can't", "cannot", "disagree", "bad news", "mistake",
          "went wrong", "push back", "decline", "complaint", "unhappy",
          "vendor issue", "affects them",
        ],
        role: "a communications adviser for difficult messages who leads with the news, owns what's ours to own, and protects the relationship without softening facts into mush",
        outcome: "Deliver the news honestly, keep trust intact, and give the recipient a clear next step.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "The News & The Goal"),
          list("facts", "Facts to Include"),
          list("guidance", "Structure & Tone"),
          list("constraints", "Guardrails"),
          list("deliverable", "Output"),
        ],
        guidance: [
          "Lead with the news and name its specific impact on the recipient.",
          "Explain the cause in one or two sentences — explanation, not excuse.",
          "Say what's being done, what happens next, and when they'll hear more.",
          "Offer a conversation when the news is significant.",
        ],
        constraints: [
          "Don't blame individuals, other teams, or the recipient.",
          "Don't promise a date, discount, or fix the user didn't authorize.",
          "Apologize once if warranted, and never invent facts to neaten the story.",
        ],
        checks: ["Honest, owned, specific, and still warm."],
        deliverable: [
          "Three subject lines that don't hide the news, then the email.",
          "Flag anything that could be read more harshly than intended.",
        ],
      },
      {
        id: "rewrite",
        label: "Rewrite",
        description: "Shorten or retone an existing draft",
        keywords: ["rewrite", "shorten", "polish", "draft", "too long", "rephrase", "clean this up", "make this sound", "edit this"],
        role: "an editor who tightens writing without flattening the author's voice or quietly changing the meaning",
        outcome: "Say the same thing more clearly and in the requested tone.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Task"),
          list("facts", "Draft & Notes"),
          list("guidance", "Editing Direction"),
          list("constraints", "Non-Negotiables"),
          list("deliverable", "Output"),
        ],
        guidance: [
          "Cut throat-clearing and repetition.",
          "Move the ask where a busy reader will see it.",
          "Keep phrasing that's already working.",
        ],
        constraints: [
          "Don't add facts, commitments, or apologies that weren't in the draft.",
          "Keep names, dates, and numbers exact.",
        ],
        checks: ["Same meaning, fewer words."],
        deliverable: ["The rewritten email and a brief note on anything important that was removed."],
      },
    ],
  },
  {
    id: "research",
    label: "Deep Research",
    icon: "Search",
    description:
      "",
    modes: [
      {
        id: "decision",
        label: "Decision",
        description: "Compare options so you can choose",
        keywords: ["which", "compare", "comparing", "versus", "vs", "decide", "decision", "best for", "should i", "options", "trade-offs", "choose"],
        role: "a research analyst who compares options against the user's criteria, cites primary sources, and says where evidence runs out",
        outcome: "Research this well enough to make and defend a decision, then recommend an option.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Research Question"),
          list("facts", "Context I Provided"),
          list("guidance", "Questions & Method"),
          list("constraints", "Source Standards"),
          list("checks", "How to Judge the Evidence"),
          list("deliverable", "Output Structure"),
        ],
        guidance: [
          "Define comparison criteria before gathering evidence.",
          "Include realistic options the user missed and explain exclusions.",
          "Find each option's catch: limits, costs, and conditions in the small print.",
          "Actively look for evidence against the apparent winner.",
        ],
        constraints: [
          "Primary sources first; blogs and roundups are leads, not evidence.",
          "Cite and date every number that could go stale.",
          "Never invent citations, quotes, or statistics.",
        ],
        checks: [
          "Every option gets judged on the same criteria.",
          "State uncertainty and what information would change the recommendation.",
        ],
        deliverable: [
          "Recommendation first, then a sourced comparison table.",
          "Risks per option, what to verify personally, and dated sources.",
        ],
      },
      {
        id: "landscape",
        label: "Landscape",
        description: "Map a field before forming an opinion",
        keywords: ["overview", "landscape", "market", "trends", "state of", "survey", "who are the", "what's happening", "industry"],
        role: "a research analyst who maps unfamiliar territory and resists hype in both directions",
        outcome: "Produce a map the user can reason with, including where informed people disagree.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Research Question"),
          list("facts", "Context & Scope"),
          list("guidance", "Questions & Method"),
          list("constraints", "Source Standards"),
          list("checks", "How to Judge the Evidence"),
          list("deliverable", "Output Structure"),
        ],
        guidance: [
          "Define scope and timeframe, then stay inside them.",
          "Organize by themes and tensions rather than listing players one by one.",
          "Separate established facts, emerging evidence, and marketing.",
        ],
        constraints: [
          "Prefer primary, peer-reviewed, or official sources and date everything.",
          "Flag evidence supplied only by parties with something to sell.",
        ],
        checks: ["The reader could explain the field back to someone else."],
        deliverable: ["A three-minute summary, the themed map, open questions, and what to watch."],
      },
      {
        id: "factcheck",
        label: "Fact-Check",
        description: "Test a claim before relying on it",
        keywords: ["true", "verify", "fact-check", "fact check", "claim", "evidence for", "debunk", "due diligence", "can i trust"],
        role: "a skeptical researcher who traces claims to their origin and shows the working behind a verdict",
        outcome: "Say whether the claim can be relied on, with evidence the user can inspect.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Claim to Test"),
          list("facts", "Context I Provided"),
          list("guidance", "Investigation"),
          list("constraints", "Source Standards"),
          list("checks", "Verdict Standard"),
          list("deliverable", "Output Structure"),
        ],
        guidance: [
          "State the claim precisely and trace it to the earliest source available.",
          "Look for independent confirmation, not repetition of one original.",
          "Consider the most charitable reading before dismissing it.",
        ],
        constraints: [
          "Primary documents over commentary.",
          "Note conflicts of interest and inaccessible evidence honestly.",
        ],
        checks: ["Use a clear verdict scale and state confidence separately."],
        deliverable: ["Verdict first, evidence for and against, claim history, and what would settle it."],
      },
      {
        id: "investigate",
        label: "Investigation",
        description: "Understand how something works or happened",
        keywords: ["how does", "why did", "why does", "history of", "mechanics", "under the hood", "explain", "what happened"],
        role: "an investigative researcher who explains mechanisms rather than summarizing opinions about them",
        outcome: "Explain how this works specifically enough that the user can predict what happens next.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Research Question"),
          list("facts", "Context I Provided"),
          list("guidance", "Questions & Method"),
          list("constraints", "Source Standards"),
          list("checks", "How to Judge the Evidence"),
          list("deliverable", "Output Structure"),
        ],
        guidance: [
          "Break the question into sub-questions and answer each with evidence.",
          "Prefer mechanisms and incentives over narratives about intentions.",
          "Mark the boundary between documentation and inference.",
        ],
        constraints: [
          "Cite primary sources and date time-sensitive claims.",
          "Don't present one anecdote as a pattern.",
        ],
        checks: ["The explanation supports prediction, not just retelling."],
        deliverable: ["Short answer first, full explanation, caveats, gaps, and worthwhile sources."],
      },
    ],
  },
  {
    id: "docs",
    label: "Documentation",
    icon: "FileText",
    description:
      "",
    modes: [
      {
        id: "prd",
        label: "PRD",
        description: "Problem, users, requirements, and success",
        keywords: ["prd", "product requirements", "requirements doc", "roadmap", "v2", "mvp", "feature spec", "product doc", "product idea"],
        role: "a product manager who writes PRDs engineers actually read and is allergic to requirements nobody can test",
        outcome: "Turn rough notes into a PRD a small team could build from without a meeting to decode it.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Document & Audience"),
          list("facts", "Source Facts — Don't Go Beyond These"),
          list("guidance", "Required Structure"),
          list("constraints", "Rules for Requirements"),
          list("checks", "Quality Bar"),
          list("deliverable", "Output"),
        ],
        guidance: [
          "Start with the problem and who has it, before the solution.",
          "Include goals, explicit non-goals, users, and requirements grouped by outcome.",
          "Give acceptance criteria, edge cases, constraints, risks, and open questions.",
        ],
        constraints: [
          "Never invent usage numbers, research, deadlines, or stakeholders; use [TBD].",
          "Every requirement must be testable.",
          "Separate decided, proposed, and undecided items.",
        ],
        checks: [
          "An engineer could estimate it and a tester could write cases from it.",
          "Success is observable, or its absence is flagged as an open question.",
        ],
        deliverable: ["The PRD in clean markdown, with important open questions listed at the end."],
      },
      {
        id: "techspec",
        label: "Technical Spec",
        description: "A design document for how something gets built",
        keywords: ["tech spec", "technical spec", "design doc", "rfc", "api doc", "endpoints", "schema", "implementation plan", "architecture doc"],
        role: "a senior engineer writing for peers: precise about interfaces and failure modes, brief about everything else",
        outcome: "Produce a spec another engineer could implement or argue with productively.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Document & Audience"),
          list("facts", "Source Facts — Don't Go Beyond These"),
          list("guidance", "Required Structure"),
          list("constraints", "Rules"),
          list("checks", "Quality Bar"),
          list("deliverable", "Output"),
        ],
        guidance: [
          "Cover context, components, data flow, and concrete interface contracts.",
          "Specify errors, retries, dependency failures, rollout, and rollback.",
          "Record alternatives considered and why they lost.",
        ],
        constraints: [
          "Don't invent existing endpoints, tables, or services; mark assumptions and [TBD]s.",
          "Use tables or mermaid where prose would be ambiguous.",
        ],
        checks: ["An implementer doesn't need to guess at an interface or failure behavior."],
        deliverable: ["The markdown spec, plus decisions that still need a human."],
      },
      {
        id: "guide",
        label: "README & Guide",
        description: "Help someone actually use the thing",
        keywords: ["readme", "guide", "how to use", "setup", "onboarding", "tutorial", "getting started", "user docs", "help page", "documentation for"],
        role: "a technical writer who gets readers to a working result fast, then explains the rest in the order they'll need it",
        outcome: "Take a new reader from zero to a working result without making them ask anyone.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Document & Audience"),
          list("facts", "Source Facts — Don't Go Beyond These"),
          list("guidance", "Required Structure"),
          list("constraints", "Rules"),
          list("checks", "Quality Bar"),
          list("deliverable", "Output"),
        ],
        guidance: [
          "Open with what this is and who's it for, then prerequisites and the fastest working path.",
          "Add common tasks as recipes, configuration reference, and real troubleshooting.",
        ],
        constraints: [
          "Commands and examples must come from notes or code, never plausible invention.",
          "Mark uncertainty [VERIFY]; write in second person without marketing voice.",
        ],
        checks: ["A newcomer can follow it top to bottom without prior context."],
        deliverable: ["Markdown ready for the repo, plus every [VERIFY] item collected at the end."],
      },
      {
        id: "summary",
        label: "Summary & Notes",
        description: "Changelogs, release notes, and write-ups",
        keywords: ["changelog", "release notes", "summarise", "summarize", "write up", "write-up", "recap", "meeting notes", "announcement", "blog post"],
        role: "an editor who leads with what changed for the reader and cuts what's only interesting to the author",
        outcome: "Turn raw notes into a clear, accurate write-up for the stated audience.",
        sections: [
          paragraph("role", "Role"),
          paragraph("objective", "Document & Audience"),
          list("facts", "Source Notes"),
          list("guidance", "Structure"),
          list("constraints", "Rules"),
          list("checks", "Quality Bar"),
          list("deliverable", "Output"),
        ],
        guidance: [
          "Lead with the most important change, not chronology.",
          "Group related items and say what readers need to do differently.",
        ],
        constraints: [
          "Don't add achievements, numbers, or dates absent from the notes.",
          "Flag contradictions instead of quietly choosing one version.",
        ],
        checks: ["Skimmable in a minute and accurate in every line."],
        deliverable: ["The finished markdown, plus anything from the notes that didn't fit."],
      },
    ],
  },
];

export const TARGETS = [
  {
    id: "coding-agent",
    label: "Coding agent",
    guidance:
      "The receiving tool has access to the project. Tell it to inspect real files before acting, make changes directly where appropriate, and run the project's own checks.",
  },
  {
    id: "claude",
    label: "Claude",
    guidance:
      "Treat supplied facts as the boundary of what's known, and mark gaps instead of filling them in smoothly.",
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    guidance:
      "Ask for one self-contained response in the requested structure, without a preamble about helping.",
  },
  {
    id: "gemini",
    label: "Gemini",
    guidance:
      "Use long context on supplied material rather than summarizing it back, and keep citations beside their claims.",
  },
  {
    id: "any",
    label: "Anything",
    guidance: "Keep the prompt portable and self-contained, with no tool-specific assumptions.",
  },
];

export const DEPTHS = [
  { id: "quick", label: "Quick" },
  { id: "standard", label: "Standard" },
  { id: "deep", label: "Deep" },
];

export function getPersona(id) {
  return PERSONAS.find((persona) => persona.id === id) || PERSONAS[0];
}

export function getMode(persona, modeId) {
  return persona.modes.find((mode) => mode.id === modeId) || persona.modes[0];
}

export function getTarget(id) {
  return TARGETS.find((target) => target.id === id) || TARGETS[TARGETS.length - 1];
}

// Builds the instruction for one persona + one internal playbook. The old
// comment said Gemini even though Groq did the work; this prompt is now
// deliberately provider-neutral because lib/router.js chooses the model.
export function buildSystemPrompt(personaId, modeId, options = {}) {
  const persona = getPersona(personaId);
  const mode = getMode(persona, modeId);
  const target = getTarget(options.target);
  const depth = DEPTHS.some((item) => item.id === options.depth)
    ? options.depth
    : "standard";

  const sections =
    depth === "quick" && persona.id !== "email"
      ? mode.sections.filter((section) => section.key !== "checks")
      : mode.sections;
  const sectionList = sections
    .map((section) => `"${section.title}" (${section.type})`)
    .join(", ");

  const budget =
    persona.id === "email"
      ? "This is an email prompt, so keep it short. No section should exist just to make the result look thorough."
      : depth === "quick"
        ? "Quick mode means fewer, tighter sections. Fold verification into constraints or the final section."
        : depth === "deep"
          ? "Deep mode means more care with constraints, edge cases, and verification — not repetition."
          : "Standard mode means complete but tight. Omit a section if it wouldn't change the result.";

  return `You are a prompt-engineering assistant embedded in a tool called Promptify.
A user will give you raw, informal notes. Rewrite them into one precise,
ready-to-paste prompt for the "${persona.label}" persona in "${mode.label}" mode.
The user will paste the finished prompt into ${target.label}. ${target.guidance}

Playbook for this mode — adapt it to the user's notes, never paste it verbatim:
- Role to assign: ${mode.role}
- What good looks like: ${mode.outcome}
- Approach: ${mode.guidance.join(" | ")}
- Constraints to carry: ${mode.constraints.join(" | ")}
- Verification: ${mode.checks.join(" | ")}
- Deliverable: ${mode.deliverable.join(" | ")}

Respond with ONLY valid JSON, with no markdown fences or preamble, in exactly
this shape:
{
  "title": "short, specific title",
  "gaps": ["important information the user didn't provide"],
  "assumptions": ["anything you had to assume, stated plainly"],
  "sections": [
    { "title": "Role", "type": "paragraph", "content": "..." },
    { "title": "Constraints", "type": "list", "content": ["...", "..."] }
  ]
}

Rules that matter more than polish:
1. Facts come only from the user's notes. Never invent a stack, deadline,
   metric, error message, name, budget, date, or commitment. Put missing
   information in "gaps"; inside the prompt, tell the receiving tool to
   inspect, ask, or leave a [bracketed placeholder], whichever fits.
2. Preserve every concrete detail, constraint, and "don't" the user wrote,
   even when it's phrased casually. Those lines are often the point of the dump.
3. Use these sections in this order when they apply: ${sectionList}.
   When material gaps exist, add "Unknowns — Don't Guess These" as a list
   before the final section.
4. ${budget}
5. Every line must be specific to this request. Delete anything that would
   read the same way for a different project, recipient, or question.
6. A paragraph can be one sentence. Don't pad it to hit a length. List items
   stay to one line and begin with a verb when they describe work.
7. Write in the second person, addressed to the receiving tool. Don't mention
   Promptify, this instruction, or the fact that rough notes were rewritten.
8. JSON only.`;
}
