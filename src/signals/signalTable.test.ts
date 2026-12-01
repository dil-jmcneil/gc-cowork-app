import { ATTENTION_ITEMS } from "@/home/attentionItems";
import { SEED_WORKSTREAMS } from "@/workstreams/workstreamStore";

import { EU_AI_ACT } from "./euAiAct";
import { signalTableRows } from "./signalTable";
import { ATG_RULING, PAST_SIGNALS, SIGNALS } from "./signals";

const NOW = new Date("2026-12-01T12:00:00Z");
const NONE = { snoozedUntil: {}, dismissed: {} };

test("every signal gets a row, newest first", () => {
  const rows = signalTableRows(SIGNALS, ATTENTION_ITEMS, SEED_WORKSTREAMS, NONE, NOW);
  expect(rows).toHaveLength(SIGNALS.length);
  const issued = rows.map((r) => r.issuedDate);
  expect(issued).toEqual([...issued].sort().reverse());
});

test("a new signal reads New and opens to start its workstream", () => {
  const eu = signalTableRows(SIGNALS, ATTENTION_ITEMS, SEED_WORKSTREAMS, NONE, NOW).find((r) => r.id === EU_AI_ACT.id)!;
  expect(eu.status).toEqual({ label: "New", color: "information" });
  expect(eu.type).toBe("Regulatory change");
  expect(eu.summary).toBe(ATTENTION_ITEMS[0].brief);
  expect(eu.action).toEqual({ kind: "link", label: "View rule", href: `/workstreams/new?signal=${EU_AI_ACT.id}` });
});

test("a dismissed signal stays findable and can be restored", () => {
  const rows = signalTableRows(SIGNALS, ATTENTION_ITEMS, SEED_WORKSTREAMS, { ...NONE, dismissed: { [EU_AI_ACT.id]: true } }, NOW);
  const eu = rows.find((r) => r.id === EU_AI_ACT.id)!;
  expect(eu.status).toEqual({ label: "Dismissed", color: "subtle" });
  expect(eu.restore).toBe("dismissed");
  expect(eu.action).toMatchObject({ kind: "link", label: "View rule" });
});

test("a snoozed signal says until when", () => {
  const until = "2026-12-07T08:00:00.000Z";
  const rows = signalTableRows(SIGNALS, ATTENTION_ITEMS, SEED_WORKSTREAMS, { ...NONE, snoozedUntil: { [EU_AI_ACT.id]: until } }, NOW);
  const eu = rows.find((r) => r.id === EU_AI_ACT.id)!;
  expect(eu.status).toEqual({ label: "Snoozed until Mon, Dec 7", color: "subtle" });
  expect(eu.restore).toBe("snoozed");
});

test("a signal with a workstream links to it", () => {
  const atg = signalTableRows(SIGNALS, ATTENTION_ITEMS, SEED_WORKSTREAMS, NONE, NOW).find((r) => r.id === ATG_RULING.id)!;
  expect(atg.status).toEqual({ label: "In progress", color: "success" });
  expect(atg.action).toEqual({ kind: "link", label: "View workstream", href: "/workstreams/atg-v-lane-workstream" });
  expect(atg.restore).toBeUndefined();
});

test("a closed past signal opens its details and says what happened", () => {
  const ftc = PAST_SIGNALS.find((s) => s.id === "ftc-subscription-enforcement")!;
  const row = signalTableRows(SIGNALS, ATTENTION_ITEMS, SEED_WORKSTREAMS, NONE, NOW).find((r) => r.id === ftc.id)!;
  expect(row.status).toEqual({ label: "Closed", color: "subtle" });
  expect(row.summary).toBe(ftc.outcome);
  expect(row.action).toEqual({ kind: "details", label: "View details" });
});
