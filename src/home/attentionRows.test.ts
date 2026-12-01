import { EU_AI_ACT } from "@/signals/euAiAct";
import { ATG_RULING } from "@/signals/signals";
import { SEED_WORKSTREAMS } from "@/workstreams/workstreamStore";
import type { Workstream } from "@/workstreams/workstream";

import { ATTENTION_ITEMS } from "./attentionItems";
import { focusRows, newSignals, signalPriority } from "./attentionRows";

const NOW = new Date("2026-11-24T12:00:00Z");

test("a signal with no workstream is a new signal, opened with View", () => {
  const signals = newSignals(ATTENTION_ITEMS, SEED_WORKSTREAMS, NOW);
  expect(signals.map((s) => s.id)).toEqual([ATG_RULING.id]);
  const [atg] = signals;
  expect(atg.source).toEqual({ name: "Delaware Court of Chancery", kind: "Court ruling" });
  expect(atg.receivedAt).toBe("Today 6:40 am");
  expect(atg.action).toEqual({ label: "View", href: `/workstreams/new?signal=${ATG_RULING.id}` });
});

test("a signal stops being new once it has a workstream", () => {
  const atgWorkstream = { ...SEED_WORKSTREAMS[0], id: "atg", sourceSignalId: ATG_RULING.id };
  expect(newSignals(ATTENTION_ITEMS, [...SEED_WORKSTREAMS, atgWorkstream], NOW)).toEqual([]);
});

test("new signals stay out of the focus table", () => {
  const rows = focusRows(ATTENTION_ITEMS, SEED_WORKSTREAMS, NOW);
  expect(rows.some((r) => r.id === ATG_RULING.id || r.id === EU_AI_ACT.id)).toBe(false);
});

test("a signal's workstream puts its tasks that need you in the focus table", () => {
  const rows = focusRows(ATTENTION_ITEMS, SEED_WORKSTREAMS, NOW);
  const review = rows.find((r) => r.id === "eu-ai-act-marking:provider")!;
  expect(review.title).toBe("Confirm who built the AI assistant");
  expect(review.source).toEqual({ name: "EU AI marking readiness", kind: "Workstream" });
  expect(review.owner).toBe("Chris Okafor");
  expect(review.status).toEqual({ label: "Needs your review", color: "warning" });
  expect(review.action).toEqual({
    kind: "review",
    label: "Review",
    href: "/workstreams/eu-ai-act-marking?task=provider",
  });
});

test("an overdue task in any workstream asks you to nudge its owner", () => {
  const rows = focusRows(ATTENTION_ITEMS, SEED_WORKSTREAMS, NOW);
  const vendor = rows.find((r) => r.id.endsWith(":climate-assurance"))!;
  expect(vendor.status).toEqual({ label: "Overdue", color: "error" });
  expect(vendor.action).toMatchObject({ kind: "nudge", label: "Nudge", taskId: "climate-assurance" });
});

test("tasks that don't need you get no row", () => {
  const rows = focusRows(ATTENTION_ITEMS, SEED_WORKSTREAMS, NOW);
  expect(rows.some((r) => r.id.endsWith(":marking") || r.id.endsWith(":detect"))).toBe(false);
});

test("a signal's workstream with nothing waiting on you keeps one row to view it", () => {
  const eu = SEED_WORKSTREAMS.find((w) => w.sourceSignalId === EU_AI_ACT.id)!;
  const calm: Workstream = {
    ...eu,
    plan: { ...eu.plan, tasks: eu.plan.tasks.map((t) => ({ ...t, awaitingReview: false, deadline: "2026-12-20" })) },
  };
  const rows = focusRows(ATTENTION_ITEMS, [calm], NOW);
  const view = rows.find((r) => r.id === EU_AI_ACT.id)!;
  expect(view.status).toEqual({ label: "On track", color: "information" });
  expect(view.action).toEqual({ kind: "view", label: "View workstream", href: "/workstreams/eu-ai-act-marking" });
});

test("focus rows put overdue work first, then reviews", () => {
  const labels = focusRows(ATTENTION_ITEMS, SEED_WORKSTREAMS, NOW).map((r) => r.status.label);
  expect(labels.indexOf("Overdue")).toBeLessThan(labels.indexOf("Needs your review"));
});

describe("signalPriority", () => {
  const today = new Date("2026-12-01T12:00:00Z");
  const inDays = (n: number) => new Date(today.getTime() + n * 86_400_000).toISOString().slice(0, 10);

  test.each([
    [0, "Act this week", "error"],
    [7, "Act this week", "error"],
    [8, "Act within 2 weeks", "error"],
    [14, "Act within 2 weeks", "error"],
    [15, "Act within 6 weeks", "warning"],
    [45, "Act within 6 weeks", "warning"],
    [46, "Act within 2 months", "success"],
    [100, "Act within 4 months", "success"],
  ])("a deadline %i days out reads %s", (days, label, color) => {
    expect(signalPriority([inDays(days)], today)).toEqual({ label, color, date: inDays(days) });
  });

  test("the nearest date that hasn't passed sets it", () => {
    expect(signalPriority([inDays(-3), inDays(60), inDays(20)], today)).toMatchObject({
      label: "Act within 6 weeks",
      date: inDays(20),
    });
  });

  test("when every date has passed, the latest one says act now", () => {
    expect(signalPriority([inDays(-10), inDays(-2)], today)).toEqual({ label: "Act now", color: "error", date: inDays(-2) });
  });

  test("no dates reads no deadline", () => {
    expect(signalPriority([], today)).toEqual({ label: "No deadline", color: "subtle" });
  });
});

test("a new signal's card shows its time sensitivity and a one-sentence summary", () => {
  const [atg] = newSignals(ATTENTION_ITEMS, SEED_WORKSTREAMS, new Date("2026-12-01T12:00:00Z"));
  expect(atg.priority).toEqual({ label: "Act within 6 weeks", color: "warning", date: "2027-01-08" });
  expect(atg.summary).toMatch(/Jan 8/);
  expect(atg.summary.match(/[.!?](\s|$)/g)).toHaveLength(1);
});

test("a focus row carries when its task last changed", () => {
  const rows = focusRows(ATTENTION_ITEMS, SEED_WORKSTREAMS, NOW);
  const review = rows.find((r) => r.id === "eu-ai-act-marking:provider")!;
  expect(review.updatedAt).toBe("2026-11-23T16:20:00.000Z");
  for (const row of rows) expect(row.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
});

test("a story task's scripted update counts when its history doesn't show it", () => {
  const vendor = focusRows(ATTENTION_ITEMS, SEED_WORKSTREAMS, NOW).find((r) => r.id.endsWith(":climate-assurance"))!;
  expect(vendor.updatedAt).toBe("2026-11-02T14:00:00.000Z");
});
