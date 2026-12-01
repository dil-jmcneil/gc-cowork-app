import { ATG_RULING } from "@/signals/signals";

import { PAST_WORKSTREAMS } from "./pastWorkstreams";
import { summarySentences } from "./summary";
import { isTaskOverdue } from "./taskStatus";
import { workstreamAttention, workstreamStatus } from "./workstreamAttention";
import { draftWorkstreamFromSignal } from "./workstreamDraft";
import { SEED_WORKSTREAMS, useWorkstreamStore } from "./workstreamStore";

const NOW = new Date("2026-11-03T12:00:00Z");

beforeEach(() => useWorkstreamStore.setState({ workstreams: [...SEED_WORKSTREAMS] }));

function startAtgWorkstream() {
  const draft = draftWorkstreamFromSignal(ATG_RULING);
  return useWorkstreamStore.getState().createWorkstream({ ...draft, plan: { ...draft.plan, status: "accepted" } });
}

test("the headline is your next action: review Dana's memo", () => {
  const { summary, waitingOnYou } = workstreamAttention(startAtgWorkstream(), NOW);
  expect(summary.headline).toMatch(/^Review Dana's memo/);
  expect(waitingOnYou.map((i) => i.task.id)).toEqual(["atg-v-lane-counsel"]);
  expect(waitingOnYou[0].action).toBe("confirm");
});

test("the support says what happened and who's held up, in two sentences at most", () => {
  const { summary } = workstreamAttention(startAtgWorkstream(), NOW);
  expect(summary.support.length).toBeLessThanOrEqual(2);
  expect(summary.support.join(" ")).toMatch(/Nov 2/);
  expect(summary.support.join(" ")).toMatch(/Alex Kim/);
});

test("nobody else in the ATG story needs a nudge", () => {
  expect(workstreamAttention(startAtgWorkstream(), NOW).waitingOnOthers).toHaveLength(0);
});

test("an owner who hasn't answered a follow-up is waiting on a nudge", () => {
  const workstream = startAtgWorkstream();
  useWorkstreamStore.getState().nudgeTask(workstream.id, "atg-v-lane-adopt");
  const { waitingOnOthers } = workstreamAttention(useWorkstreamStore.getState().getWorkstream(workstream.id)!, NOW);
  expect(waitingOnOthers.map((i) => i.task.delegate.label)).toEqual(["Pete Lin"]);
  expect(waitingOnOthers[0].action).toBe("nudge");
});

test("once you confirm counsel's view, the headline turns to progress", () => {
  const workstream = startAtgWorkstream();
  useWorkstreamStore.getState().confirmTaskDone(workstream.id, "atg-v-lane-counsel");
  const after = workstreamAttention(useWorkstreamStore.getState().getWorkstream(workstream.id)!, NOW);
  expect(after.waitingOnYou).toHaveLength(0);
  expect(after.summary.headline).toBe("On track: 1 of 4 tasks done.");
  expect(after.summary.support[0]).toMatch(/^Next up: prepare the change \(Alex Kim, due Nov 13\)/);
});

test("an overdue task is the headline when nothing waits on you", () => {
  const climate = PAST_WORKSTREAMS.find((w) => w.name === "Climate disclosure readiness")!;
  const { summary, waitingOnOthers } = workstreamAttention(climate, NOW);
  expect(summary.headline).toMatch(/^Nudge Maya Chen/);
  expect(summary.headline).toMatch(/was due Nov 2/);
  expect(waitingOnOthers[0].task.id).toBe("climate-assurance");
});

test("with nothing waiting, the headline is progress", () => {
  const cyber = PAST_WORKSTREAMS.find((w) => w.name === "Cyber 8-K readiness")!;
  const { summary } = workstreamAttention(cyber, NOW);
  expect(summary.headline).toMatch(/On track/);
  expect(summary.headline).toMatch(/3 of 4 tasks done/);
});

test("every workstream summary follows the rules: one headline, two support sentences at most", () => {
  const all = [startAtgWorkstream(), ...PAST_WORKSTREAMS];
  for (const workstream of all) {
    const { summary } = workstreamAttention(workstream, NOW);
    expect(summarySentences(summary.headline)).toBe(1);
    expect(summary.support.reduce((n, s) => n + summarySentences(s), 0)).toBeLessThanOrEqual(2);
  }
});

describe("tone", () => {
  test("a step waiting on you is a warning", () => {
    expect(workstreamAttention(startAtgWorkstream(), NOW).tone).toBe("warning");
  });

  test("a blocking issue on someone else is an error", () => {
    const climate = PAST_WORKSTREAMS.find((w) => w.name === "Climate disclosure readiness")!;
    expect(workstreamAttention(climate, NOW).tone).toBe("error");
  });

  test("on track is informational", () => {
    const cyber = PAST_WORKSTREAMS.find((w) => w.name === "Cyber 8-K readiness")!;
    expect(workstreamAttention(cyber, NOW).tone).toBe("information");
  });
});

describe("the overall status badge follows the summary's tone", () => {
  test("a step waiting on you: Needs your review", () => {
    expect(workstreamStatus(startAtgWorkstream(), NOW)).toEqual({ label: "Needs your review", color: "warning" });
  });

  test("an overdue owner: At risk", () => {
    const climate = PAST_WORKSTREAMS.find((w) => w.name === "Climate disclosure readiness")!;
    expect(workstreamStatus(climate, NOW)).toEqual({ label: "At risk", color: "error" });
  });

  test("nothing waiting: On track", () => {
    const cyber = PAST_WORKSTREAMS.find((w) => w.name === "Cyber 8-K readiness")!;
    expect(workstreamStatus(cyber, NOW)).toEqual({ label: "On track", color: "information" });
  });

  test("every task done: Done", () => {
    const cyber = PAST_WORKSTREAMS.find((w) => w.name === "Cyber 8-K readiness")!;
    const done = { ...cyber, plan: { ...cyber.plan, tasks: cyber.plan.tasks.map((t) => ({ ...t, status: "Done" as const })) } };
    expect(workstreamStatus(done, NOW)).toEqual({ label: "Done", color: "success" });
  });
});

test("the status panel is two sentences: what's done, then what's next with the blocker", () => {
  const all = [startAtgWorkstream(), ...PAST_WORKSTREAMS];
  for (const workstream of all) {
    const { status } = workstreamAttention(workstream, NOW);
    expect(summarySentences(status.done), workstream.name).toBe(1);
    if (status.next) expect(summarySentences(status.next), workstream.name).toBe(1);
  }
  const atg = workstreamAttention(startAtgWorkstream(), NOW).status;
  expect(atg.done).toBe("Cowork has sent all 4 tasks to their owners.");
  expect(atg.next).toMatch(/^Your review is holding up Alex Kim: review Dana's memo/);
  const climate = workstreamAttention(PAST_WORKSTREAMS.find((w) => w.name === "Climate disclosure readiness")!, NOW);
  expect(climate.status.done).toMatch(/^2 of 4 tasks are done/);
  expect(climate.status.next).toMatch(/^Maya Chen is behind: "Choose a third-party assurance vendor" was due Nov 2/);
});

test("the action list says what each blocked or delayed task needs, yours first", () => {
  const atg = workstreamAttention(startAtgWorkstream(), NOW).actions;
  expect(atg.map((a) => a.text)).toEqual(["You: review Dana's memo and draft Section 8, then confirm."]);
  const climate = workstreamAttention(PAST_WORKSTREAMS.find((w) => w.name === "Climate disclosure readiness")!, NOW);
  expect(climate.actions.map((a) => a.text)).toEqual(["Nudge Maya: due Nov 2, not done yet."]);
});

test("an overdue task still waiting on another isn't one to nudge", () => {
  const atg = SEED_WORKSTREAMS.find((w) => w.id === "atg-v-lane-workstream")!;
  const prepare = atg.plan.tasks.find((t) => t.id === "atg-v-lane-prepare")!;
  const now = new Date(`${prepare.deadline}T00:00:00Z`);
  now.setUTCDate(now.getUTCDate() + 1);
  expect(isTaskOverdue(prepare, now)).toBe(true);
  expect(prepare.waitingOn).toBe("atg-v-lane-counsel");
  const { waitingOnOthers } = workstreamAttention(atg, now);
  expect(waitingOnOthers.map((i) => i.task.id)).not.toContain("atg-v-lane-prepare");
  expect(waitingOnOthers.map((i) => i.task.id)).not.toContain("atg-v-lane-adopt");
});
