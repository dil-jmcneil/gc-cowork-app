import { COMPANIES } from "@/company/company";
import { signalPriority } from "@/home/attentionRows";

import { euAiActSignal } from "./euAiAct";

const TODAY = new Date("2026-12-01T09:00:00Z");
const plan = euAiActSignal(COMPANIES.coursera, TODAY).plan;

test("the deadline is 14 days out, so the card reads Act within 2 weeks", () => {
  const s = euAiActSignal(COMPANIES.coursera, TODAY);
  expect(s.deadlines[0].date).toBe("2026-12-15");
  expect(signalPriority(s.deadlines.map((d) => d.date), TODAY).label).toBe("Act within 2 weeks");
});

test("the signal was issued the day before today", () => {
  expect(euAiActSignal(COMPANIES.coursera, TODAY).issuedDate).toBe("2026-11-30");
});

test("every task is due between today and the deadline", () => {
  for (const t of plan.tasks) {
    expect(t.due >= "2026-12-01" && t.due <= "2026-12-15", t.id).toBe(true);
  }
  expect(plan.tasks.map((t) => t.due)).toEqual(["2026-12-05", "2026-12-12", "2026-12-15"]);
});

test("tasks run role → marking → detect, with roles", () => {
  expect(plan.tasks.map((t) => [t.id, t.waitingOn, t.role])).toEqual([
    ["role", undefined, "Product"],
    ["marking", "role", "Engineering"],
    ["detect", "marking", "Privacy"],
  ]);
});

test("the first task asks for the company's role under the Act", () =>
  expect(euAiActSignal(COMPANIES.vox, TODAY).plan.tasks[0].description).toBe(
    "Work out Vox Media's role under the AI Act: provider, deployer or both",
  ));

test("relevance cites the company's own article", () => {
  expect(JSON.stringify(euAiActSignal(COMPANIES.coursera, TODAY))).toContain("Article 50(2)");
  expect(JSON.stringify(euAiActSignal(COMPANIES.vox, TODAY))).toContain("Article 50(4)");
});

test("dates in copy are formatted, never hard-coded", () =>
  expect(JSON.stringify(euAiActSignal(COMPANIES.coursera, TODAY))).not.toMatch(/Dec 2\b|2026-12-02/));

test("the copy names the formatted deadline", () =>
  expect(euAiActSignal(COMPANIES.coursera, TODAY).summary).toContain("Dec 15"));

test("has tailored rules, not only the shared four", () => {
  expect(plan.rules.length).toBeGreaterThanOrEqual(6);
  const ids = plan.rules.map((r) => r.id);
  for (const id of ["vendor-provider", "cant-ship", "team-pushback", "detect-fails", "follow-up", "stuck"]) {
    expect(ids).toContain(id);
  }
});

test("the brief headline covers labeling for a deployer", () => {
  expect(euAiActSignal(COMPANIES.vox, TODAY).plan.brief.headline).toContain("label");
});

test("the plan has a review-gate rule", () => {
  expect(plan.rules.some((r) => r.id === "review-gate")).toBe(true);
});
