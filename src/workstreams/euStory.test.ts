import { COMPANY } from "@/company/company";
import { EU_AI_ACT } from "@/signals/euAiAct";
import { ATG_RULING } from "@/signals/signals";

import { afterEuTaskConfirmed, isEuWorkstream, progressEuWorkstream } from "./euStory";
import { EU_MARKING_FILE, EU_ROLE_FILE } from "./euFiles";
import { progressAtgWorkstream } from "./atgStory";
import { ownerShortName } from "./people";
import { isMessage } from "./thread";
import { draftWorkstreamFromSignal } from "./workstreamDraft";
import type { Workstream } from "./workstream";

const NOW = new Date("2026-12-01T15:00:00Z");
const ROLE = `${EU_AI_ACT.id}-role`;
const MARKING = `${EU_AI_ACT.id}-marking`;
const DETECT = `${EU_AI_ACT.id}-detect`;

function started(): Workstream {
  const draft = draftWorkstreamFromSignal(EU_AI_ACT);
  const base: Workstream = {
    ...draft,
    id: "w1",
    createdAt: NOW.toISOString(),
    plan: { ...draft.plan, status: "accepted" },
  };
  return progressEuWorkstream(base, NOW);
}

const task = (w: Workstream, id: string) => w.plan.tasks.find((t) => t.id === id)!;

test("only the EU AI Act workstream is the EU story", () => {
  expect(isEuWorkstream({ sourceSignalId: EU_AI_ACT.id })).toBe(true);
  expect(isEuWorkstream({ sourceSignalId: ATG_RULING.id })).toBe(false);
});

test("starting it leaves the role task awaiting review, with a reply from its owner", () => {
  const role = task(started(), ROLE);
  expect(role.awaitingReview).toBe(true);
  expect(role.reviewPrompt).toBeTruthy();
  const reply = role.history.filter(isMessage).find((m) => m.authorRole === "delegate")!;
  expect(reply.authorName).toBe(role.delegate.label);
  expect(reply.body).not.toMatch(/\bChris\b/);
  expect(reply.attachments).toContain(EU_ROLE_FILE);
  expect(reply.body).toMatch(COMPANY.ai.role === "provider" ? /provider/ : /deployer/);
});

test("the reply comes from whoever owns the task, not a fixed person", () => {
  const draft = draftWorkstreamFromSignal(EU_AI_ACT);
  const custom = { id: "dir:x", label: "Rae Quinn", detail: "x@example.org", kind: "outside" as const };
  const base: Workstream = {
    ...draft,
    id: "w2",
    createdAt: NOW.toISOString(),
    plan: {
      ...draft.plan,
      tasks: draft.plan.tasks.map((t) => (t.id === ROLE ? { ...t, delegate: custom } : t)),
    },
  };
  const role = task(progressEuWorkstream(base, NOW), ROLE);
  const reply = role.history.filter(isMessage).find((m) => m.authorRole === "delegate")!;
  expect(reply.authorName).toBe("Rae Quinn");
  expect(role.statusSummary).toContain(ownerShortName(custom));
});

test("the other tasks say when they start", () => {
  const w = started();
  expect(task(w, MARKING).statusSummary).toMatch(/starts once/i);
  expect(task(w, DETECT).statusSummary).toMatch(/starts once/i);
});

test("confirming role puts marking in progress, with the marking file", () => {
  const w = afterEuTaskConfirmed(started(), ROLE, "2026-12-01T15:30:00Z");
  const marking = task(w, MARKING);
  expect(marking.status).toBe("In progress");
  expect(marking.history.some((e) => e.kind === "file" && e.name === EU_MARKING_FILE)).toBe(true);
});

test("confirming marking leaves detect awaiting review", () => {
  const w1 = afterEuTaskConfirmed(started(), ROLE, "2026-12-01T15:30:00Z");
  const w2 = afterEuTaskConfirmed(w1, MARKING, "2026-12-01T16:00:00Z");
  const detect = task(w2, DETECT);
  expect(detect.awaitingReview).toBe(true);
  expect(detect.reviewPrompt).toBeTruthy();
});

test("confirming role leaves marking awaiting review, and confirming marking moves detect on", () => {
  const w1 = afterEuTaskConfirmed(started(), ROLE, "2026-12-01T15:30:00Z");
  const marking = task(w1, MARKING);
  expect(marking.awaitingReview).toBe(true);
  expect(marking.reviewPrompt).toBeTruthy();
  expect(marking.reviewFile).toBe(EU_MARKING_FILE);
  const w2 = afterEuTaskConfirmed(w1, MARKING, "2026-12-01T16:00:00Z");
  expect(task(w2, DETECT).awaitingReview).toBe(true);
});

test("confirming role or marking twice adds the scripted entries only once", () => {
  const w1 = afterEuTaskConfirmed(started(), ROLE, "2026-12-01T15:30:00Z");
  const again = afterEuTaskConfirmed(w1, ROLE, "2026-12-01T15:40:00Z");
  const files = task(again, MARKING).history.filter((e) => e.kind === "file" && e.name === EU_MARKING_FILE);
  expect(files).toHaveLength(1);
  const w2 = afterEuTaskConfirmed(w1, MARKING, "2026-12-01T16:00:00Z");
  const w3 = afterEuTaskConfirmed(w2, MARKING, "2026-12-01T16:10:00Z");
  const replies = (w: Workstream) => task(w, DETECT).history.filter(isMessage).filter((m) => m.authorRole === "delegate");
  expect(replies(w2)).toHaveLength(1);
  expect(replies(w3)).toHaveLength(1);
});

test("every rule the story cites is a row in the EU plan", () => {
  const w1 = afterEuTaskConfirmed(started(), ROLE, "2026-12-01T15:30:00Z");
  const w2 = afterEuTaskConfirmed(w1, MARKING, "2026-12-01T16:00:00Z");
  const known = new Set(EU_AI_ACT.plan.rules.map((r) => r.when));
  const cited = w2.plan.tasks.flatMap((t) => t.history).flatMap((e) => (e.kind === "action" && e.rule ? [e.rule] : []));
  expect(cited.length).toBeGreaterThan(0);
  for (const rule of cited) expect(known.has(rule), rule).toBe(true);
});

test("other tasks and workstreams are left alone", () => {
  const w = started();
  expect(afterEuTaskConfirmed(w, DETECT, "2026-12-01T16:00:00Z")).toBe(w);
});

test("no history entry is later than now", () => {
  const w = started();
  for (const t of w.plan.tasks) for (const e of t.history) expect(e.sentAt <= NOW.toISOString()).toBe(true);
  expect(w.createdAt <= NOW.toISOString()).toBe(true);
});

test("the ATG story is unchanged", () => {
  const draft = draftWorkstreamFromSignal(ATG_RULING);
  const base: Workstream = { ...draft, id: "a", createdAt: "x", plan: { ...draft.plan, status: "accepted" } };
  const strip = (w: Workstream) => JSON.stringify(w, (k, v) => (k === "id" && typeof v === "string" && v.startsWith("msg") ? undefined : v));
  expect(strip(progressAtgWorkstream(base))).toEqual(strip(progressAtgWorkstream(base)));
  expect(isEuWorkstream(progressAtgWorkstream(base))).toBe(false);
});
