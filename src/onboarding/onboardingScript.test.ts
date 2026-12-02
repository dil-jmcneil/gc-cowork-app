import { afterEach, describe, expect, test, vi } from "vitest";

import type { A2uiActionEvent, A2uiComponent, A2uiSurface } from "@/chat/a2ui";
import type { CannedReply } from "@/chat/chatTypes";
import { COMPANY_STORAGE_KEY, type CompanyId } from "@/company/company";

async function load(id: CompanyId) {
  window.localStorage.setItem(COMPANY_STORAGE_KEY, id);
  vi.resetModules();
  const [script, cards, store, company, eu, links, rows] = await Promise.all([
    import("./onboardingScript"),
    import("./onboardingCards"),
    import("./onboardingStore"),
    import("@/company/company"),
    import("@/signals/euAiAct"),
    import("@/workstreams/links"),
    import("@/home/attentionRows"),
  ]);
  store.useOnboardingStore.setState({ domain: undefined, collaborators: [], answers: { regulators: [] } });
  return { ...script, ...cards, ...store, COMPANY: company.COMPANY, EU_AI_ACT: eu.EU_AI_ACT, ...links, ...rows };
}

afterEach(() => {
  window.localStorage.clear();
});

const NOW = new Date();

function ev(name: string, context: Record<string, unknown> = {}): A2uiActionEvent {
  return { surfaceId: "test", name, context };
}

function surfaceOf(reply: CannedReply | undefined): A2uiSurface | undefined {
  if (!reply || typeof reply === "string") return undefined;
  const part = reply.parts?.find((p) => p.type === "a2ui");
  return part?.type === "a2ui" ? part.surface : undefined;
}

function textOf(reply: CannedReply | undefined): string {
  if (!reply) return "";
  return typeof reply === "string" ? reply : reply.text;
}

function expectCard(reply: CannedReply | undefined, prefix: string): A2uiSurface {
  const surface = surfaceOf(reply);
  expect(surface?.surfaceId.startsWith(prefix), `expected a ${prefix} card, got ${surface?.surfaceId}`).toBe(true);
  return surface!;
}

function buttons(surface: A2uiSurface) {
  return surface.components.filter((c): c is Extract<A2uiComponent, { component: "Button" }> => c.component === "Button");
}

function picker(surface: A2uiSurface) {
  const found = surface.components.find((c) => c.component === "RadioGroup" || c.component === "CheckBoxGroup");
  return found?.component === "RadioGroup" || found?.component === "CheckBoxGroup" ? found : undefined;
}

function chipOptions(surface: A2uiSurface): string[] {
  return picker(surface)?.options.map((o) => o.label) ?? [];
}

describe("public path (Coursera)", () => {
  test("walks from the company card to the signal and creates the workstream", async () => {
    const s = await load("coursera");
    const welcome = s.welcomeParts(s.COMPANY);
    expect(welcome).toHaveLength(2);
    expect(textOf(welcome[0])).toMatch(/^### Welcome to Diligent Cowork\n\n/);
    expect(textOf(welcome[0])).toContain("Coursera");
    expect(textOf(welcome[0])).toContain("project or a review");
    const company = expectCard(welcome[1], "company-");
    expect(JSON.stringify(company)).toContain("NYSE: COUR");

    const confirmed = s.onboardingStep(ev("confirm_company"), NOW);
    expect(confirmed?.userText).toBe("Yes, that's us");
    const guess = expectCard(confirmed?.reply, "domain-guess-");
    expect(JSON.stringify(guess)).toContain("Is @coursera.org your email domain?");
    expect(buttons(guess).map((b) => b.label)).toEqual(["Yes, that's it", "No"]);
    expect(guess.components.some((c) => c.component === "TextField")).toBe(false);

    const yes = s.onboardingStep(ev("confirm_domain"), NOW);
    expect(yes?.userText).toBe("Yes, that's it");
    expect(s.useOnboardingStore.getState().domain).toBe("coursera.org");
    expectCard(yes?.reply, "collaborators-");

    const scanned = s.onboardingStep(ev("skip_collaborators"), NOW);
    expect(textOf(scanned?.reply)).toContain("Checking Coursera against this year's rulings and regulations…");
    expect(textOf(scanned?.reply)).toContain("Found 1 that needs your attention.");
    const signal = expectCard(scanned?.reply, "signal-");
    const texts = signal.components.flatMap((c) => (c.component === "Text" ? [c.text] : []));
    expect(texts[0]).toBe("New Signal · Regulatory Change · European Union");
    const status = signal.components.find((c) => c.component === "StatusIndicator");
    const priority = s.signalPriority(s.EU_AI_ACT.deadlines.map((d) => d.date), NOW);
    expect(status).toMatchObject({ label: priority.label, color: priority.color });
    expect(texts).toContain(s.EU_AI_ACT.title);
    expect(buttons(signal).map((b) => b.label)).toEqual(["Create workstream", "Not now"]);

    const created = s.onboardingStep(ev("create_workstream"), NOW);
    expect(created?.navigate).toBe(s.draftWorkstreamHref(s.EU_AI_ACT.id));
  });

  test("not quite offers close matches, and picking one reaches the domain card", async () => {
    const s = await load("coursera");
    const notQuite = s.onboardingStep(ev("not_quite"), NOW);
    expect(textOf(notQuite?.reply)).toBe("What's the right name?");
    const matches = expectCard(notQuite?.reply, "matches-");
    expect(chipOptions(matches)).toEqual(["Coursera, Inc.", "Coursera Global Ltd", "Coursera Ventures"]);
    expect(picker(matches)?.component).toBe("RadioGroup");
    expect(buttons(matches).map((b) => b.label)).toEqual(["Continue"]);
    const picked = s.onboardingStep(ev("pick_match", { name: "Coursera Ventures" }), NOW);
    expect(picked?.userText).toBe("Coursera Ventures");
    expectCard(picked?.reply, "domain-guess-");
  });

  test("a wrong guess asks for the domain, and the answer is stored clean", async () => {
    const s = await load("coursera");
    const no = s.onboardingStep(ev("wrong_domain"), NOW);
    expect(no?.userText).toBe("No");
    const entry = expectCard(no?.reply, "domain-entry-");
    expect(JSON.stringify(entry)).toContain("What's Coursera's email domain?");
    const entered = s.onboardingStep(ev("enter_domain", { domain: " @Coursera.COM " }), NOW);
    expect(entered?.userText).toBe("@coursera.com");
    expect(s.useOnboardingStore.getState().domain).toBe("coursera.com");
    expectCard(entered?.reply, "collaborators-");
  });

  test("a domain that isn't one moves nothing on", async () => {
    const s = await load("coursera");
    expect(s.onboardingStep(ev("enter_domain", { domain: "coursera" }), NOW)).toBeUndefined();
    expect(s.onboardingStep(ev("enter_domain", { domain: "" }), NOW)).toBeUndefined();
    expect(s.useOnboardingStore.getState().domain).toBeUndefined();
  });

  test("not now goes home", async () => {
    const s = await load("coursera");
    expect(s.onboardingStep(ev("not_now"), NOW)?.navigate).toBe("/");
  });
});

describe("private path (Vox Media)", () => {
  test("answers all four questions and plays them back", async () => {
    const s = await load("vox");
    const welcome = s.welcomeParts(s.COMPANY);
    const offer = expectCard(welcome[1], "questions-");
    expect(buttons(offer).map((b) => b.label)).toEqual(["Answer 4 questions", "Skip for now"]);

    const q1 = s.onboardingStep(ev("answer_questions"), NOW);
    expect(q1?.userText).toBe("Answer 4 questions");
    const card1 = expectCard(q1?.reply, "question-1-");
    expect(chipOptions(card1)).toEqual(["US only", "US and EU", "US, EU and UK", "Global"]);
    expect(picker(card1)?.component).toBe("RadioGroup");
    expect(buttons(card1).map((b) => b.label)).toEqual(["Continue", "Skip"]);

    const q2 = s.onboardingStep(ev("answer", { question: "1", value: "US and EU" }), NOW);
    expect(q2?.userText).toBe("US and EU");
    const card2 = expectCard(q2?.reply, "question-2-");
    const dropdown = card2.components.find((c) => c.component === "Dropdown");
    expect(dropdown?.component === "Dropdown" && dropdown.options).toHaveLength(74);
    expect(dropdown).toMatchObject({ required: true, placeholder: "Choose an industry" });
    expect(dropdown?.component === "Dropdown" && dropdown.options).toContainEqual({ label: "Media", value: "Media" });
    expect(picker(card2)).toBeUndefined();
    expect(buttons(card2).map((b) => b.label)).toEqual(["Continue", "Skip"]);
    expect(buttons(card2)[0].requireFields).toBe(true);

    const q3 = s.onboardingStep(ev("answer", { question: "2", value: "Media" }), NOW);
    const card3 = expectCard(q3?.reply, "question-3-");
    expect(chipOptions(card3)).toEqual(["FTC", "FCC", "European Commission", "Ofcom", "State attorneys general", "Not sure"]);
    expect(picker(card3)?.component).toBe("CheckBoxGroup");
    expect(buttons(card3).map((b) => b.label)).toEqual(["Continue", "Skip"]);
    expect(JSON.stringify(card3)).toContain("Which regulators does Vox Media deal with? Pick any.");

    const q4 = s.onboardingStep(ev("confirm_regulators", { regulators: ["FTC", "European Commission"] }), NOW);
    expect(q4?.userText).toBe("FTC, European Commission");
    const card4 = expectCard(q4?.reply, "question-4-");
    expect(chipOptions(card4)).toEqual(["Under 250", "250–1,000", "1,000+"]);
    expect(buttons(card4).map((b) => b.label)).toEqual(["Continue", "Skip"]);

    const done = s.onboardingStep(ev("answer", { question: "4", value: "1,000+" }), NOW);
    const playback = textOf(done?.reply);
    for (const answer of ["US and EU", "is in media,", "FTC", "European Commission", "1,000+"]) {
      expect(playback).toContain(answer);
    }
    expectCard(done?.reply, "domain-entry-");
    expect(s.useOnboardingStore.getState().answers).toEqual({
      regions: "US and EU",
      industry: "Media",
      regulators: ["FTC", "European Commission"],
      employees: "1,000+",
    });
  });

  test("the play-back lowercases an industry but keeps its acronyms", async () => {
    const s = await load("vox");
    expect(s.playBack(s.COMPANY, { industry: "IT Services", regulators: [] })).toBe("Got it: Vox Media is in IT services.");
    expect(s.playBack(s.COMPANY, { industry: "Mortgage Real Estate Investment Trusts (REITs)", regulators: [] })).toBe(
      "Got it: Vox Media is in mortgage real estate investment trusts (REITs).",
    );
  });

  test("question 3 suggests the media regulators for any media industry", async () => {
    const s = await load("vox");
    s.onboardingStep(ev("answer_questions"), NOW);
    s.onboardingStep(ev("answer", { question: "1", value: "Global" }), NOW);
    const q3 = s.onboardingStep(ev("answer", { question: "2", value: "Interactive Media & Services" }), NOW);
    expect(chipOptions(expectCard(q3?.reply, "question-3-"))).toContain("Ofcom");
  });

  test("question 3 suggests the general regulators for other industries", async () => {
    const s = await load("vox");
    s.onboardingStep(ev("answer_questions"), NOW);
    s.onboardingStep(ev("answer", { question: "1", value: "Global" }), NOW);
    const q3 = s.onboardingStep(ev("answer", { question: "2", value: "Software" }), NOW);
    expect(chipOptions(expectCard(q3?.reply, "question-3-"))).toEqual([
      "FTC",
      "SEC",
      "State attorneys general",
      "European Commission",
      "Not sure",
    ]);
  });

  test("question 3 leaves out the European Commission for US only", async () => {
    const s = await load("vox");
    s.onboardingStep(ev("answer_questions"), NOW);
    s.onboardingStep(ev("answer", { question: "1", value: "US only" }), NOW);
    const q3 = s.onboardingStep(ev("answer", { question: "2", value: "Media" }), NOW);
    expect(chipOptions(expectCard(q3?.reply, "question-3-"))).toEqual(["FTC", "SEC", "State attorneys general", "Not sure"]);
  });

  test("skipping every question still reaches the signal", async () => {
    const s = await load("vox");
    s.onboardingStep(ev("answer_questions"), NOW);
    expectCard(s.onboardingStep(ev("skip_question", { question: "1" }), NOW)?.reply, "question-2-");
    expectCard(s.onboardingStep(ev("skip_question", { question: "2" }), NOW)?.reply, "question-3-");
    expectCard(s.onboardingStep(ev("skip_question", { question: "3" }), NOW)?.reply, "question-4-");
    const done = s.onboardingStep(ev("skip_question", { question: "4" }), NOW);
    expect(done?.userText).toBe("Skip");
    expect(textOf(done?.reply)).toContain(
      "No problem. I'll match on less information, so some signals may be broader than you need.",
    );
    expectCard(done?.reply, "domain-entry-");
    expectCard(s.onboardingStep(ev("enter_domain", { domain: "voxmedia.com" }), NOW)?.reply, "collaborators-");
    expectCard(s.onboardingStep(ev("skip_collaborators"), NOW)?.reply, "signal-");
  });

  test("skip for now goes straight to the domain card", async () => {
    const s = await load("vox");
    const skipped = s.onboardingStep(ev("skip_questions"), NOW);
    expect(skipped?.userText).toBe("Skip for now");
    expect(textOf(skipped?.reply)).toContain("I couldn't find Vox Media's email domain.");
    const entry = expectCard(skipped?.reply, "domain-entry-");
    expect(buttons(entry).map((b) => b.label)).toEqual(["Continue"]);
    expect(buttons(entry)[0].requireFields).toBe(true);
    const fields = entry.components.filter((c) => c.component === "TextField");
    expect(fields).toHaveLength(1);
    expect(fields[0]).toMatchObject({ label: "Email domain", required: true });
  });

  test("saves only the complete collaborator rows", async () => {
    const s = await load("vox");
    const saved = s.onboardingStep(
      ev("save_collaborators", {
        rows: [
          { name: "Dana Lee", email: "dana@voxmedia.com", role: "Privacy" },
          { name: "Sam Park", email: "", role: "" },
          { name: "", email: "", role: "" },
        ],
      }),
      NOW,
    );
    expect(saved?.userText).toBe("Done");
    expect(s.useOnboardingStore.getState().collaborators).toEqual([
      { name: "Dana Lee", email: "dana@voxmedia.com", role: "Privacy" },
    ]);
    expectCard(saved?.reply, "signal-");
  });

  test("the collaborator card has three blank rows with the six roles", async () => {
    const s = await load("vox");
    const card = s.collaboratorCard();
    expect(card.surfaceId.startsWith("collaborators-")).toBe(true);
    const selects = card.components.filter((c) => c.component === "Dropdown");
    expect(selects).toHaveLength(3);
    expect(selects[0]).toMatchObject({
      label: "What they handle",
      options: ["Privacy", "Product", "Engineering", "Board and governance", "Finance", "Other"].map((r) => ({ label: r, value: r })),
    });
    expect(card.components.filter((c) => c.component === "TextField")).toHaveLength(6);
    expect(buttons(card).map((b) => b.label)).toEqual(["Done", "Skip"]);
  });

  test("every reply names Vox Media and never Coursera", async () => {
    const s = await load("vox");
    const replies: (CannedReply | undefined)[] = [...s.welcomeParts(s.COMPANY)];
    const steps: A2uiActionEvent[] = [
      ev("answer_questions"),
      ev("answer", { question: "1", value: "US, EU and UK" }),
      ev("answer", { question: "2", value: "Media" }),
      ev("confirm_regulators", { regulators: ["Ofcom"] }),
      ev("answer", { question: "4", value: "250–1,000" }),
      ev("enter_domain", { domain: "voxmedia.com" }),
      ev("save_collaborators", { rows: [] }),
      ev("not_now"),
    ];
    for (const step of steps) replies.push(s.onboardingStep(step, NOW)?.reply);
    const all = JSON.stringify(replies);
    expect(all).not.toMatch(/Coursera/);
    expect(all).toContain("Vox Media");
    expect(textOf(replies[1])).toContain("Vox Media");
  });
});
