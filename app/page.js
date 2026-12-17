"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Braces,
  Check,
  CircleUserRound,
  Code2,
  Copy,
  FileText,
  Layers,
  Loader2,
  Mail,
  Route as RouteIcon,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { DEPTHS, PERSONAS, TARGETS, getMode, getPersona } from "@/lib/personas";
import { decideRoute, detectMode } from "@/lib/router";

// Presentation lives here rather than in lib/personas.js. The library stays
// responsible for prompt behavior; this page decides how that behavior looks.
const ICONS = { Code2, Search, Mail, FileText };

const PERSONA_UI = {
  swe: {
    number: "01",
    short: "SWE",
    color: "#D94F16",
    tagline: "Build it. Fix it. Review it. Decide how it should work.",
  },
  email: {
    number: "02",
    short: "EMAIL",
    color: "#0B6B5E",
    tagline: "Say the thing clearly, in the right tone, first try.",
  },
  research: {
    number: "03",
    short: "RSCH",
    color: "#5747B8",
    tagline: "A research brief that produces evidence, not vibes.",
  },
  docs: {
    number: "04",
    short: "DOCS",
    color: "#96660A",
    tagline: "PRDs, specs, and guides from the same messy notes.",
  },
};

const RECOMMENDED_TARGETS = {
  swe: "coding-agent",
  email: "chatgpt",
  research: "gemini",
  docs: "claude",
};

const TARGET_HINTS = {
  "coding-agent": "Has access to your repository",
  claude: "Long context and careful reasoning",
  chatgpt: "General work and writing",
  gemini: "Research and long documents",
  any: "Keep the prompt portable",
};

const DEPTH_HINTS = {
  quick: "Tight, few sections",
  standard: "The everyday setting",
  deep: "Spend scarce quota",
};

const QUICK_EXAMPLES = [
  {
    label: "Build a habit app",
    icon: Code2,
    persona: "swe",
    text: "Build a React app that lets users track daily habits with streaks and reminders. I don't want accounts in the first version, and it should work well on a phone.",
  },
  {
    label: "Fix a stale total",
    icon: Code2,
    persona: "swe",
    text: "Checkout total is wrong sometimes in our Next.js app. After applying a coupon and then changing quantity, it shows the old total until refresh. It's on Vercel and the cart is in Postgres. Don't rewrite checkout or add packages if possible.",
  },
  {
    label: "Design an architecture",
    icon: Layers,
    persona: "swe",
    text: "Design a scalable production architecture for a modern web application. We're a small team, the budget is tight, and I care more about operating it simply than handling imaginary traffic.",
  },
  {
    label: "Deliver a delay",
    icon: Mail,
    persona: "email",
    text: "Tell a client the launch is delayed about a week because payments testing found problems. They already have an announcement planned, so this affects them. I don't want excuses, and I shouldn't promise an exact new date yet.",
  },
  {
    label: "Compare AI tools",
    icon: Search,
    persona: "research",
    text: "What are the best AI coding assistants right now and how do they compare? I care about real repository work, price, privacy, and model limits. Use primary sources and dates, not roundup blogs.",
  },
  {
    label: "Draft a PRD",
    icon: FileText,
    persona: "docs",
    text: "I need a PRD for Promptify v2. Users dump rough thoughts and get a proper prompt for an AI tool. V2 has four personas, internal playbooks, and routing across free models. No paid APIs are allowed, and I don't have usage numbers yet.",
  },
];

const FLOW = [
  {
    icon: Sparkles,
    title: "You dump",
    body: "Rough notes, constraints, half a bug report. No formatting and no interrogation.",
  },
  {
    icon: Layers,
    title: "Code detects the job",
    body: "Phrase scoring picks one of sixteen playbooks instantly, without spending model quota.",
  },
  {
    icon: RouteIcon,
    title: "The router chooses",
    body: "Mode, dump length, and depth select a free model, with fallbacks waiting behind it.",
  },
  {
    icon: Braces,
    title: "Output gets checked",
    body: "Broken JSON or a rate limit moves to the next provider instead of reaching your screen.",
  },
  {
    icon: ShieldCheck,
    title: "Gaps stay honest",
    body: "Missing facts get named. Promptify won't invent a deadline or metric to look complete.",
  },
];

function signatureOf({ personaId, playbook, target, depth, input }) {
  return JSON.stringify([personaId, playbook, target, depth, input]);
}

export default function Home() {
  const [personaId, setPersonaId] = useState(PERSONAS[0].id);
  const [playbook, setPlaybook] = useState(""); // empty means auto-detect
  const [target, setTarget] = useState(RECOMMENDED_TARGETS.swe);
  const [depth, setDepth] = useState("standard");
  const [input, setInput] = useState("");
  const [result, setResult] = useState(null);
  const [resultSignature, setResultSignature] = useState("");
  const [tab, setTab] = useState("prompt");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const persona = getPersona(personaId);
  const personaUi = PERSONA_UI[persona.id];
  const detection = detectMode(personaId, input);
  const activeMode = playbook ? getMode(persona, playbook) : detection.mode;
  const route = decideRoute({ personaId, modeId: activeMode.id, depth, input });
  const sections = result?.sections || null;
  const stale =
    Boolean(result) &&
    resultSignature !== signatureOf({ personaId, playbook, target, depth, input });
  const resultColor = PERSONA_UI[result?.persona]?.color || personaUi.color;

  const runImprovise = async () => {
    if (!input.trim() || loading) return;

    const submittedSignature = signatureOf({
      personaId,
      playbook,
      target,
      depth,
      input,
    });
    setLoading(true);
    setError(null);
    setCopied(false);
    setTab("prompt");

    try {
      const response = await fetch("/api/improvise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona: personaId,
          // Omit the playbook in Auto mode. The server runs the same detector,
          // so a stale browser preview can't quietly change the rules.
          playbook: playbook || undefined,
          target,
          depth,
          input,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Request failed");
      setResult(data);
      setResultSignature(submittedSignature);
    } catch (err) {
      setResult(null);
      setResultSignature("");
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      runImprovise();
    }
  };

  const handleCopy = async () => {
    if (!sections) return;

    const text = sections
      .map((section) => {
        const body =
          section.type === "list"
            ? section.content.map((item) => `- ${item}`).join("\n")
            : section.content;
        return `# ${section.title}\n${body}`;
      })
      .join("\n\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Your browser wouldn't allow copying. Select the prompt and copy it manually.");
    }
  };

  const choosePersona = (nextPersonaId, nextInput) => {
    setPersonaId(nextPersonaId);
    setPlaybook("");
    setTarget(RECOMMENDED_TARGETS[nextPersonaId] || "any");
    if (typeof nextInput === "string") setInput(nextInput);
    setResult(null);
    setResultSignature("");
    setError(null);
    setCopied(false);
    setTab("prompt");
  };

  // Changing persona keeps the dump. Realizing you picked the wrong door
  // shouldn't delete the thoughts you just typed.
  const handlePersonaChange = (nextPersonaId) => {
    if (nextPersonaId !== personaId) choosePersona(nextPersonaId);
  };

  return (
    <main className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[#181510] bg-[#f3efe4]/92 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center gap-6 px-5 py-3 sm:px-8">
          <a href="#top" className="flex shrink-0 items-center gap-2.5">
            <span className="display grid h-8 w-8 place-items-center bg-[#d94f16] text-[19px] font-semibold text-white">
              Pr
            </span>
            <span className="leading-none">
              <span className="display block text-[19px] font-semibold">Promptify</span>
              <span className="mono mt-0.5 block text-[9px] tracking-[0.2em] text-[#8d8570] uppercase">
                better prompts · better results
              </span>
            </span>
          </a>

          <nav className="mono ml-auto hidden items-center gap-6 text-[11px] font-medium tracking-[0.1em] text-[#554e3f] uppercase md:flex">
            <a href="#workspace" className="hover:text-[#d94f16]">Workspace</a>
            <a href="#how-it-works" className="hover:text-[#d94f16]">How it works</a>
          </nav>

          <span className="mono ml-auto flex shrink-0 items-center gap-1.5 border border-[#181510] px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase md:ml-0">
            <Zap size={11} fill="currentColor" /> $0 / month
          </span>
        </div>
      </header>

      <section id="top" className="grid-paper border-b border-[#181510]">
        <div className="mx-auto max-w-[1400px] px-5 pt-12 pb-12 sm:px-8 sm:pt-16">
          <p className="mono text-[11px] font-semibold tracking-[0.22em] text-[#d94f16] uppercase">
            Rough notes in — precise prompts out
          </p>

          <div className="mt-6 grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h1 className="display max-w-4xl text-[46px] leading-[0.98] font-medium text-balance sm:text-[72px] xl:text-[84px]">
                Dump the rough thought.{" "}
                <em className="text-[#d94f16]">Get a prompt worth pasting.</em>
              </h1>
              <p className="mt-7 max-w-2xl text-[18px] leading-relaxed text-[#463f31]">
                You shouldn&apos;t have to write a good prompt just to receive one. Promptify
                works out whether you&apos;re building, debugging, researching, or writing,
                then sends the job to a suitable free model.
              </p>
              <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-[#655e4f]">
                It preserves your constraints, tells you which playbook it picked, and names
                the facts it doesn&apos;t know instead of inventing them.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#workspace"
                  className="flex items-center gap-2 bg-[#181510] px-5 py-3.5 text-[14.5px] font-semibold text-[#f3efe4] shadow-[5px_5px_0_#d94f16] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[3px_3px_0_#d94f16]"
                >
                  Start with a rough thought <ArrowDown size={16} />
                </a>
                <a
                  href="#how-it-works"
                  className="flex items-center gap-2 border border-[#181510] bg-[#f8f5ec] px-5 py-3.5 text-[14.5px] font-semibold hover:bg-[#ece6d6]"
                >
                  See how it thinks <ArrowRight size={16} />
                </a>
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="grid-dark rotate-[0.6deg] bg-[#181510] p-6 text-[#f3efe4] shadow-[8px_8px_0_rgba(24,21,16,0.18)]">
                <p className="mono text-[10px] font-semibold tracking-[0.2em] text-[#e8a33d] uppercase">
                  The machinery, honestly
                </p>
                <div className="mt-5 grid grid-cols-2 gap-px bg-[#3a352a]">
                  {[
                    ["4", "personas on screen"],
                    ["16", "playbooks underneath"],
                    ["3", "free providers, chained"],
                    ["$0", "paid APIs required"],
                  ].map(([number, label]) => (
                    <div key={label} className="bg-[#181510] p-4">
                      <p className="display text-[36px] leading-none font-medium">{number}</p>
                      <p className="mt-1.5 text-[12px] leading-snug text-[#a99f86]">{label}</p>
                    </div>
                  ))}
                </div>
                <ul className="mt-5 space-y-3 text-[14px] leading-relaxed text-[#d8d0ba]">
                  <li>
                    <strong className="text-white">Simple outside.</strong> Architecture and
                    review live inside Software Engineer, loaded one at a time.
                  </li>
                  <li>
                    <strong className="text-white">Specific inside.</strong> A bug gets reproduction
                    steps; difficult news gets guardrails.
                  </li>
                  <li>
                    <strong className="text-white">Honest about gaps.</strong> Missing facts stay
                    missing until you fill them in.
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-16">
        <section id="workspace" className="scroll-mt-24">
          <div className="grid gap-5 md:grid-cols-12 md:items-end">
            <div className="md:col-span-7">
              <p className="mono flex items-center gap-3 text-[11px] font-semibold tracking-[0.2em] text-[#d94f16] uppercase">
                <span className="border border-[#d94f16] px-2 py-0.5">01</span> The workspace
              </p>
              <h2 className="display mt-4 text-[38px] leading-[1.04] font-medium text-balance sm:text-[52px]">
                Pick a door. <em className="text-[#d94f16]">Promptify finds the room.</em>
              </h2>
            </div>
            <p className="text-[15.5px] leading-relaxed text-[#554e3f] md:col-span-5">
              The playbook and routing panels update as you type, so there aren&apos;t any
              surprises after you press the button. Override the playbook whenever the
              detector reads your notes differently than you meant them.
            </p>
          </div>

          <div className="mt-10 grid gap-px border border-[#181510] bg-[#181510] sm:grid-cols-2 xl:grid-cols-4">
            {PERSONAS.map((item) => {
              const Icon = ICONS[item.icon] || CircleUserRound;
              const ui = PERSONA_UI[item.id];
              const active = item.id === personaId;

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handlePersonaChange(item.id)}
                  className={`group relative p-5 text-left transition-colors ${
                    active
                      ? "bg-[#181510] text-[#f3efe4]"
                      : "bg-[#f8f5ec] hover:bg-[#ece6d6]"
                  }`}
                >
                  <span
                    className="absolute inset-x-0 top-0 h-1"
                    style={{ background: active ? ui.color : "transparent" }}
                  />
                  <span className="mono flex items-center justify-between text-[11px] tracking-[0.18em] uppercase opacity-70">
                    <span>{ui.number} / {ui.short}</span>
                    <span>{item.modes.length} playbooks</span>
                  </span>
                  <span className="mt-4 flex items-start justify-between gap-3">
                    <span className="display text-[26px] leading-tight font-medium">{item.label}</span>
                    <Icon size={19} style={{ color: ui.color }} className="mt-1 shrink-0" />
                  </span>
                  <span className={`mt-2 block text-[13px] leading-relaxed ${active ? "text-[#cfc8b4]" : "text-[#655e4f]"}`}>
                    {ui.tagline}
                  </span>
                  <span className="mt-4 flex flex-wrap gap-1.5">
                    {item.modes.map((mode) => (
                      <span
                        key={mode.id}
                        className="mono rounded-full border px-2 py-0.5 text-[10px] tracking-wide"
                        style={{
                          borderColor: active ? "rgba(243,239,228,.35)" : "#c9bfa4",
                          background: active && mode.id === activeMode.id ? ui.color : "transparent",
                          color: active && mode.id === activeMode.id ? "#fff" : undefined,
                        }}
                      >
                        {mode.label}
                      </span>
                    ))}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid border border-t-0 border-[#181510] lg:grid-cols-12">
            <section className="bg-[#ece6d6]/60 p-5 sm:p-7 lg:col-span-5 lg:border-r lg:border-[#181510]">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="display text-2xl font-medium">Dump it here.</h3>
                <span className="mono text-[11px] tracking-[0.14em] text-[#655e4f] uppercase">
                  {input.length.toLocaleString()} / 12,000
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#655e4f]">
                Messy is fine. Constraints and things you don&apos;t want are especially useful,
                because those are usually the lines that keep an agent honest.
              </p>

              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={9}
                maxLength={12000}
                placeholder="rough thoughts, half sentences, constraints, things you don't want…"
                className="mt-4 w-full resize-y border border-[#181510] bg-[#fffdf6] p-4 text-[15px] leading-relaxed shadow-[5px_5px_0_#181510] placeholder:text-[#a39a83]"
              />
              <p className="mono mt-3 text-[10px] tracking-[0.12em] text-[#8d8570] uppercase">
                Ctrl or Cmd + Enter to improvise
              </p>

              <div className="mt-6 border border-[#c9bfa4] bg-[#f8f5ec] p-4" aria-live="polite">
                <p className="mono flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] uppercase">
                  <Layers size={13} style={{ color: personaUi.color }} /> Internal playbook
                </p>
                <p className="mt-2 text-sm leading-relaxed">
                  {!input.trim() ? (
                    <>Start typing and Promptify will work out which job you mean.</>
                  ) : playbook ? (
                    <>You picked <strong>{activeMode.label}</strong> yourself.</>
                  ) : detection.confidence === "default" ? (
                    <>
                      No clear signal in the notes, so it defaults to{" "}
                      <strong>{activeMode.label}</strong>. Override it below if that&apos;s wrong.
                    </>
                  ) : (
                    <>
                      Detected <strong style={{ color: personaUi.color }}>{activeMode.label}</strong>
                      {detection.matched.length
                        ? ` from ${detection.matched.map((word) => `“${word}”`).join(", ")}`
                        : ""}
                      {detection.confidence === "weak"
                        ? " — though it's a close call, so the override stays visible."
                        : "."}
                    </>
                  )}
                </p>
                <p className="mt-1 text-[13px] text-[#655e4f]">
                  {activeMode.description}. Detection is plain code, not a model call, so it costs no quota.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[{ id: "", label: "Auto" }, ...persona.modes].map((mode) => (
                    <button
                      key={mode.id || "auto"}
                      type="button"
                      aria-pressed={playbook === mode.id}
                      onClick={() => setPlaybook(mode.id)}
                      className={`mono rounded-full border px-3 py-1 text-[11px] transition-colors ${
                        playbook === mode.id
                          ? "border-[#181510] bg-[#181510] text-[#f3efe4]"
                          : "border-[#c9bfa4] bg-transparent hover:border-[#181510]"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <p className="mono text-[11px] font-semibold tracking-[0.16em] uppercase">
                  You&apos;ll paste it into
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-[#655e4f]">
                  Not the same thing as the model that rewrites it. A coding agent with your repo
                  needs different instructions than a chat window.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {TARGETS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      title={TARGET_HINTS[item.id]}
                      aria-pressed={target === item.id}
                      onClick={() => setTarget(item.id)}
                      className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                        target === item.id
                          ? "border-[#181510] bg-[#181510] text-[#f3efe4]"
                          : "border-[#c9bfa4] bg-[#f8f5ec] hover:border-[#181510]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <p className="mono text-[11px] font-semibold tracking-[0.16em] uppercase">Depth</p>
                <div className="mt-3 grid grid-cols-3 border border-[#181510]">
                  {DEPTHS.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={depth === item.id}
                      onClick={() => setDepth(item.id)}
                      className={`px-3 py-2.5 text-left ${index > 0 ? "border-l border-[#181510]" : ""} ${
                        depth === item.id
                          ? "bg-[#181510] text-[#f3efe4]"
                          : "bg-[#f8f5ec] hover:bg-[#ece6d6]"
                      }`}
                    >
                      <span className="block text-sm font-semibold">{item.label}</span>
                      <span className={`mt-0.5 hidden text-[11px] leading-tight sm:block ${depth === item.id ? "text-[#cfc8b4]" : "text-[#655e4f]"}`}>
                        {DEPTH_HINTS[item.id]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={runImprovise}
                disabled={!input.trim() || loading}
                className="mt-7 flex w-full items-center justify-center gap-2.5 bg-[#d94f16] px-6 py-4 text-[15px] font-semibold text-white shadow-[5px_5px_0_#181510] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[3px_3px_0_#181510] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                {loading
                  ? `Asking ${route.primary.providerLabel}, falling back if it's busy…`
                  : "Improvise this prompt"}
              </button>

              <p className="mt-4 flex gap-2 text-[13px] leading-relaxed text-[#655e4f]">
                <ShieldCheck size={15} className="mt-0.5 shrink-0" />
                Free tiers aren&apos;t private infrastructure, and their data terms vary. Don&apos;t
                paste secrets or client material you wouldn&apos;t put into another website.
              </p>

              <div className="mt-7 border-t border-[#c9bfa4] pt-5">
                <p className="mono flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] uppercase">
                  <Zap size={13} className="text-[#d94f16]" /> Try a realistic dump
                </p>
                <div className="mt-3 grid gap-px border border-[#c9bfa4] bg-[#c9bfa4] sm:grid-cols-2">
                  {QUICK_EXAMPLES.map((example) => {
                    const ExampleIcon = example.icon;
                    return (
                      <button
                        key={example.label}
                        type="button"
                        onClick={() => choosePersona(example.persona, example.text)}
                        className="flex items-center gap-2 bg-[#f8f5ec] px-3.5 py-3 text-left text-[13px] font-medium hover:bg-[#181510] hover:text-[#f3efe4]"
                      >
                        <ExampleIcon size={14} className="shrink-0 text-[#d94f16]" />
                        {example.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="min-w-0 lg:col-span-7">
              <div className="bg-[#181510] p-5 text-[#f3efe4] sm:p-7">
                <p className="mono flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
                  <RouteIcon size={13} className="text-[#e8a33d]" /> Routing decision
                  <span className="text-[#8d8570]">— updates as you type</span>
                  {route.scarce && (
                    <span className="rounded-full bg-[#e8a33d] px-2 py-0.5 text-[10px] text-[#181510]">
                      spends scarce quota
                    </span>
                  )}
                </p>
                <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="display text-[30px] leading-none font-medium">
                    {route.primary.modelLabel}
                  </span>
                  <span className="mono text-xs text-[#a99f86]">
                    {route.primary.providerLabel} · {route.primary.model}
                  </span>
                </div>
                <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-[#cfc8b4]">
                  {route.reason}
                </p>
                <p className="mono mt-3 text-[11px] tracking-wide text-[#8d8570]">
                  {route.signals.join("   ·   ")}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {route.chain.map((step, index) => (
                    <span key={step.model} className="flex items-center gap-2">
                      {index > 0 && <ArrowRight size={13} className="text-[#6d6655]" />}
                      <span className={`border px-3 py-2 ${index === 0 ? "border-[#e8a33d] bg-[#241f16]" : "border-[#3a352a]"}`}>
                        <span className="mono block text-[9px] tracking-[0.18em] text-[#8d8570] uppercase">
                          {index === 0 ? "primary" : `fallback ${index}`}
                        </span>
                        <span className="block text-[13px] font-semibold">{step.modelLabel}</span>
                        <span className="mono block text-[10px] text-[#8d8570]">{step.quota}</span>
                      </span>
                    </span>
                  ))}
                </div>

                {result && !stale && result.meta.attempts?.length > 0 && (
                  <div className="mono mt-4 space-y-1 border-t border-[#3a352a] pt-3 text-[11px] text-[#a99f86]">
                    {result.meta.attempts.map((attempt, index) => (
                      <p key={`${attempt.provider}-${index}`}>
                        ↳ {attempt.provider} · {attempt.model} — {attempt.status}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c9bfa4] px-5 pt-4 sm:px-7">
                <div className="flex gap-1" role="tablist" aria-label="Result view">
                  {[
                    ["prompt", "The prompt"],
                    ["playbook", `${activeMode.label} playbook`],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={tab === id}
                      onClick={() => setTab(id)}
                      className={`mono border-b-2 px-3 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase ${
                        tab === id
                          ? "border-[#d94f16] text-[#181510]"
                          : "border-transparent text-[#8d8570] hover:text-[#181510]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {stale && tab === "prompt" && (
                  <span className="mono flex items-center gap-1.5 text-[10px] tracking-[0.12em] text-[#96660a] uppercase">
                    <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#e8a33d]" />
                    inputs changed
                  </span>
                )}
              </div>

              <div className="prompt-scroll max-h-[880px] overflow-y-auto p-5 sm:p-7">
                {tab === "playbook" ? (
                  <div className="rise">
                    <p className="max-w-2xl text-[15px] leading-relaxed text-[#463f31]">
                      This is what {persona.label} actually loads for a{" "}
                      <strong>{activeMode.label}</strong> request — and nothing else. The other
                      three playbooks stay on the shelf, which is why four personas can feel
                      simple without making the instructions generic.
                    </p>
                    {[
                      ["Role it assigns", [activeMode.role]],
                      ["What good looks like", [activeMode.outcome]],
                      ["Approach", activeMode.guidance],
                      ["Constraints it carries", activeMode.constraints],
                      ["Verification", activeMode.checks],
                      ["Deliverable", activeMode.deliverable],
                    ].map(([title, items]) => (
                      <section key={title} className="mt-6">
                        <h4 className="mono flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.18em] uppercase">
                          {title} <span className="h-px flex-1 bg-[#d6cdb6]" />
                        </h4>
                        <ul className="mt-3 space-y-2">
                          {items.map((item) => (
                            <li key={item} className="flex gap-3 text-[14.5px] leading-relaxed">
                              <Sparkles
                                size={13}
                                className="mt-1 shrink-0"
                                style={{ color: personaUi.color }}
                              />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                ) : loading ? (
                  <div className="border border-[#c9bfa4] bg-[#fffdf6] p-6 shadow-[6px_6px_0_rgba(24,21,16,0.12)] sm:p-8">
                    <p className="mono flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] text-[#96660a] uppercase">
                      <Loader2 size={14} className="animate-spin" /> Writing the prompt
                    </p>
                    <h3 className="display mt-4 text-[28px] leading-tight font-medium">
                      Asking {route.primary.modelLabel} first.
                    </h3>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#655e4f]">
                      A free-tier limit or broken JSON won&apos;t become your problem. Promptify
                      will move quietly to the next provider in the chain.
                    </p>
                    <div className="mt-8 space-y-3" aria-hidden="true">
                      {[92, 76, 88, 58, 82, 44].map((width, index) => (
                        <div
                          key={index}
                          className="h-3 animate-pulse bg-[#e3dac4]"
                          style={{ width: `${width}%` }}
                        />
                      ))}
                    </div>
                  </div>
                ) : error ? (
                  <div className="border border-[#d94f16] bg-[#fbe4d8] p-6 sm:p-8">
                    <p className="mono text-[11px] font-semibold tracking-[0.16em] text-[#a83d10] uppercase">
                      Nobody answered
                    </p>
                    <h3 className="display mt-3 text-[28px] leading-tight font-medium">
                      That dump is still safe on the left.
                    </h3>
                    <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#5c3a2c]">{error}</p>
                  </div>
                ) : !result || !sections ? (
                  <div className="grid min-h-[520px] place-items-center border border-dashed border-[#b3a888] bg-[#f8f5ec]/70 p-8 text-center">
                    <div className="max-w-md">
                      <span className="display mx-auto grid h-14 w-14 place-items-center border border-[#181510] bg-[#fffdf6] text-[28px] shadow-[4px_4px_0_#181510]">
                        ¶
                      </span>
                      <h3 className="display mt-6 text-[30px] leading-tight font-medium">
                        Your finished prompt will land here.
                      </h3>
                      <p className="mt-3 text-[15px] leading-relaxed text-[#655e4f]">
                        It&apos;ll arrive as a document rather than a chat bubble, with the model
                        that wrote it, the playbook it used, and every important gap stated plainly.
                      </p>
                      <p className="mono mt-5 text-[10px] tracking-[0.16em] text-[#8d8570] uppercase">
                        {persona.label} · {activeMode.label} · {route.primary.modelLabel}
                      </p>
                    </div>
                  </div>
                ) : (
                  <article
                    className="rise border border-[#c9bfa4] bg-[#fffdf6] p-6 shadow-[6px_6px_0_rgba(24,21,16,0.12)] sm:p-8"
                    key={`${result.title}-${resultSignature}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#181510] pb-5">
                      <div className="min-w-0">
                        <p
                          className="mono text-[10px] font-semibold tracking-[0.18em] uppercase"
                          style={{ color: resultColor }}
                        >
                          {result.personaLabel} · {result.playbook.label} · written by {result.meta.provider}
                        </p>
                        <h3 className="display mt-2 text-[26px] leading-snug font-medium">
                          {result.title}
                        </h3>
                        <p className="mono mt-1.5 text-[11px] text-[#8d8570]">{result.meta.model}</p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="flex shrink-0 items-center gap-2 border border-[#181510] bg-[#181510] px-4 py-2.5 text-[13px] font-semibold text-[#f3efe4] hover:border-[#d94f16] hover:bg-[#d94f16]"
                      >
                        {copied ? <Check size={15} /> : <Copy size={15} />}
                        {copied ? "Copied" : "Copy prompt"}
                      </button>
                    </div>

                    {result.gaps?.length > 0 && (
                      <aside className="mt-5 border-l-2 border-[#e8a33d] bg-[#faf3df] px-4 py-3">
                        <p className="mono text-[10px] font-semibold tracking-[0.16em] text-[#96660a] uppercase">
                          It didn&apos;t invent these
                        </p>
                        <ul className="mt-1.5 space-y-1 text-[13px] leading-relaxed text-[#5c5340]">
                          {result.gaps.map((gap) => <li key={gap}>{gap}</li>)}
                        </ul>
                      </aside>
                    )}

                    {result.assumptions?.length > 0 && (
                      <aside className="mt-4 border-l-2 border-[#5747b8] bg-[#e2def5]/60 px-4 py-3">
                        <p className="mono text-[10px] font-semibold tracking-[0.16em] text-[#5747b8] uppercase">
                          Assumptions it had to make
                        </p>
                        <ul className="mt-1.5 space-y-1 text-[13px] leading-relaxed text-[#463f31]">
                          {result.assumptions.map((assumption) => (
                            <li key={assumption}>{assumption}</li>
                          ))}
                        </ul>
                      </aside>
                    )}

                    <div className="mt-6 space-y-6">
                      {sections.map((section, index) => (
                        <section key={`${section.title}-${index}`}>
                          <h4 className="mono flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.18em] uppercase">
                            <span className="text-[#b3a888]">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            {section.title}
                            <span className="h-px flex-1 bg-[#e3dac4]" />
                          </h4>
                          {section.type === "list" ? (
                            <ul className="mt-3 space-y-2">
                              {section.content.map((item, itemIndex) => (
                                <li
                                  key={itemIndex}
                                  className="flex gap-3 text-[14.5px] leading-relaxed text-[#2c2820]"
                                >
                                  <span
                                    className="mt-[9px] h-1 w-1 shrink-0 rounded-full"
                                    style={{ background: resultColor }}
                                  />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-3 text-[14.5px] leading-relaxed text-[#2c2820]">
                              {section.content}
                            </p>
                          )}
                        </section>
                      ))}
                    </div>
                  </article>
                )}
              </div>
            </section>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-24 pt-20">
          <div className="grid gap-5 md:grid-cols-12 md:items-end">
            <div className="md:col-span-7">
              <p className="mono flex items-center gap-3 text-[11px] font-semibold tracking-[0.2em] text-[#d94f16] uppercase">
                <span className="border border-[#d94f16] px-2 py-0.5">02</span> How it works
              </p>
              <h2 className="display mt-4 text-[38px] leading-[1.04] font-medium text-balance sm:text-[52px]">
                Fewer doors, <em className="text-[#d94f16]">more rooms.</em>
              </h2>
            </div>
            <p className="text-[15.5px] leading-relaxed text-[#554e3f] md:col-span-5">
              Four personas keep the first decision easy. Sixteen playbooks do the specific
              thinking afterward, while the router spends scarce free quota only where you&apos;ll
              actually notice it.
            </p>
          </div>

          <div className="mt-10 grid gap-px border border-[#181510] bg-[#181510] sm:grid-cols-2 xl:grid-cols-5">
            {FLOW.map((step, index) => {
              const StepIcon = step.icon;
              return (
                <article key={step.title} className="bg-[#f8f5ec] p-5">
                  <div className="flex items-center justify-between">
                    <StepIcon size={19} className="text-[#d94f16]" />
                    <span className="mono text-[10px] tracking-[0.18em] text-[#b3a888]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="display mt-3 text-[20px] leading-tight font-medium">{step.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#655e4f]">{step.body}</p>
                </article>
              );
            })}
          </div>

          <div className="mt-5 grid gap-px border border-[#181510] bg-[#181510] md:grid-cols-3">
            {[
              [
                "Consolidate the interface, not the instructions",
                "A debugging request shouldn't also carry architecture guidance. Promptify loads one playbook at a time, so the resulting prompt stays about your actual job.",
              ],
              [
                "Route on the job, not the label",
                "A 200-character bug and a 9,000-character architecture dump are both software engineering. They don't belong with the same free provider.",
              ],
              [
                "Show the machinery",
                "You can see the detected playbook, primary model, fallback chain, and provider that answered. Trust comes easier when the tool doesn't pretend to be magic.",
              ],
            ].map(([title, body]) => (
              <article key={title} className="bg-[#f8f5ec] p-6">
                <h3 className="display text-[21px] leading-snug font-medium">{title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#554e3f]">{body}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <footer className="grid-dark mt-20 border-t border-[#181510] bg-[#181510] text-[#cfc8b4]">
        <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-12 sm:px-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="display text-[34px] leading-tight font-medium text-[#f3efe4]">
              Rough thoughts are enough to start.
            </p>
            <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed">
              Promptify turns them into instructions an agent can follow, without smoothing
              away your constraints or inventing the parts you haven&apos;t decided yet.
            </p>
          </div>
          <div className="md:col-span-5 md:text-right">
            <p className="mono text-[11px] tracking-[0.18em] text-[#8d8570] uppercase">
              Promptify · better prompts, better results
            </p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#a99f86]">
              Four personas · sixteen playbooks · three free providers
              <br />
              No paid APIs, enforced in code rather than by intention.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
