import { deriveCalendarEvents } from "@/calendar/complianceEvents";
import type { Workstream } from "@/workstreams/workstream";
import { DIRECTORY } from "@/workstreams/people";
import { ATG_RULING, SIGNALS, PAST_SIGNALS } from "@/signals/signals";
import { isTaskOverdue } from "@/workstreams/taskStatus";
import { SEED_WORKSTREAMS } from "@/workstreams/workstreamStore";

const NOW = new Date("2026-11-01T00:00:00Z");
const owner = (name: string) => DIRECTORY.find((p) => p.label === name)!;

const WORKSTREAM: Workstream = {
  id: "workstream-1",
  name: "Online cancellation update",
  sourceSignalId: "atg-v-lane",
  description: "d",
  reasonsRelevant: [],
  createdAt: "2026-10-01T00:00:00Z",
  plan: {
    proposedApproach: "p",
    status: "accepted",
    milestones: [],
    rules: [],
    tasks: [
      {
        id: "t1",
        milestoneId: "m1",
        description: "Compare the rule against our policies",
        delegator: "Peter",
        delegate: owner("Maya Chen"),
        ccs: [],
        deadline: "2026-10-20",
        status: "Done",
        history: [],
      },
      {
        id: "t2",
        milestoneId: "m1",
        description: "Build the online cancellation flow",
        delegator: "Peter",
        delegate: owner("Jordan Lee"),
        ccs: [],
        deadline: "2026-10-25",
        status: "In progress",
        history: [],
      },
      {
        id: "t3",
        milestoneId: "m1",
        description: "Update customer terms §7",
        delegator: "Peter",
        delegate: owner("Sam Ortiz"),
        ccs: [],
        deadline: "2026-12-01",
        status: "In progress",
        history: [],
      },
      {
        id: "t4",
        milestoneId: "m1",
        description: "Brief the board",
        delegator: "Peter",
        delegate: owner("Alex Kim"),
        ccs: [],
        deadline: "2027-03-01",
        status: "Not started",
        history: [],
      },
    ],
  },
};

const events = () => deriveCalendarEvents([WORKSTREAM], NOW);
const byId = (id: string) => events().find((e) => e.id === id)!;

test("every regulatory deadline shows as an external deadline, with or without a workstream", () => {
  const externals = events().filter((e) => e.kind === "external");
  const expected = SIGNALS.reduce((n, c) => n + c.deadlines.length, 0);
  expect(externals).toHaveLength(expected);
  for (const event of externals) {
    expect(event.status).toBe("External");
    expect(event.signalId).toBeDefined();
  }
});

test("a change with no workstream yet has no tasks on the calendar, only its external deadlines", () => {
  const ruling = deriveCalendarEvents([], NOW).filter((e) => e.source === ATG_RULING.title);
  expect(ruling.length).toBe(ATG_RULING.deadlines.length);
  expect(ruling.every((e) => e.kind === "external")).toBe(true);
});

test("an external deadline whose signal has no workstream is awaiting your response", () => {
  const event = deriveCalendarEvents([], NOW).find((e) => e.kind === "external" && e.signalId === ATG_RULING.id)!;
  expect(event.attention).toBe("awaiting-response");
});

test("a past signal's deadline needs no response, because it was already handled", () => {
  for (const signal of PAST_SIGNALS) {
    for (const event of deriveCalendarEvents([], NOW).filter((e) => e.kind === "external" && e.signalId === signal.id)) {
      expect(event.attention, signal.id).toBeUndefined();
    }
  }
});

test("past workstreams' tasks are on the calendar as display-only events, mostly done", () => {
  const reference = deriveCalendarEvents([], NOW).filter((e) => e.kind === "reference");
  const pastTasks = PAST_SIGNALS.flatMap((i) => i.pastWorkstream?.tasks ?? []);
  expect(reference).toHaveLength(pastTasks.length);
  expect(reference.every((e) => !("href" in e) || e.href === undefined)).toBe(true);
  const done = reference.filter((e) => e.status === "Complete").length;
  expect(done * 2).toBeGreaterThan(reference.length);
});

test("an open past task that slipped its date asks for a nudge", () => {
  const vendor = deriveCalendarEvents([], new Date("2026-11-04T00:00:00Z")).find((e) => e.id === "climate-assurance")!;
  expect(vendor).toMatchObject({ kind: "reference", status: "Blocked", attention: "nudge", owner: "Maya Chen" });
});

test("an external deadline whose change has a workstream needs no attention", () => {
  const atg = events().filter((e) => e.kind === "external" && e.signalId === ATG_RULING.id);
  expect(atg.length).toBeGreaterThan(0);
  for (const event of atg) expect(event.attention).toBeUndefined();
});

test("task events point at their workstream and task", () => {
  const event = byId("t3");
  expect(event).toMatchObject({
    kind: "task",
    workstreamId: "workstream-1",
    taskId: "t3",
  });
  expect(event.owner).toBe("Sam Ortiz");
});

test("a done task is Complete regardless of its date", () => {
  expect(byId("t1").status).toBe("Complete");
  expect(byId("t1").attention).toBeUndefined();
});

test("an unfinished task past its deadline is Blocked and asks for a nudge", () => {
  expect(byId("t2")).toMatchObject({ status: "Blocked", attention: "nudge" });
  expect(byId("t2").description).toContain("Jordan Lee");
});

test("an in-progress task that isn't overdue shows a new status", () => {
  expect(byId("t3")).toMatchObject({
    status: "Assigned",
    attention: "new-status",
  });
});

test("a not-started task that isn't due yet is Assigned with no attention", () => {
  expect(byId("t4")).toMatchObject({ status: "Assigned" });
  expect(byId("t4").attention).toBeUndefined();
});

test("every event says what it links to and suggests a next step", () => {
  for (const event of events()) {
    expect(event.linkLabel.length).toBeGreaterThan(0);
    expect(event.nextStep.length).toBeGreaterThan(0);
  }
});

test("events are sorted by date, earliest first", () => {
  const dates = events().map((e) => e.date);
  expect(dates).toEqual([...dates].sort());
});

describe("priority labels", () => {
  const AFTER_NOV_2 = new Date("2026-11-04T00:00:00Z");
  const label = (id: string, now = AFTER_NOV_2) => deriveCalendarEvents([], now).find((e) => e.id === id)!.priority.label;

  test("an open task past its date is Overdue, a done one is Done", () => {
    expect(label("climate-assurance")).toBe("Overdue");
    expect(label("climate-data")).toBe("Done");
  });

  test("an open task due within a week is Due soon; later ones show their own status", () => {
    // The pre-read is due Nov 12: eight days out on Nov 4, six days out on Nov 6.
    expect(label("cyber-preread")).toBe("Not started");
    expect(label("cyber-preread", new Date("2026-11-06T00:00:00Z"))).toBe("Due soon");
  });

  test("a handled signal's deadline reads Deadline; an unhandled one needs a workstream", () => {
    expect(label("california-climate-disclosure-deadline-0")).toBe("Deadline");
    expect(label("atg-v-lane-deadline-0")).toBe("Needs a workstream");
  });

  test("every task event carries a one-line summary and its workstream", () => {
    for (const event of deriveCalendarEvents([], AFTER_NOV_2).filter((e) => e.kind !== "external")) {
      expect(event.summary.length, event.id).toBeGreaterThan(0);
      expect(event.workstream?.name, event.id).toBeTruthy();
    }
  });
});

test("an overdue task still waiting on another shows Blocked, with no nudge", () => {
  const atg = SEED_WORKSTREAMS.find((w) => w.id === "atg-v-lane-workstream")!;
  const task = atg.plan.tasks.find((t) => t.id === "atg-v-lane-prepare")!;
  const now = new Date(`${task.deadline}T00:00:00Z`);
  now.setUTCDate(now.getUTCDate() + 1);
  expect(isTaskOverdue(task, now)).toBe(true);
  expect(task.waitingOn).toBe("atg-v-lane-counsel");
  const prepare = deriveCalendarEvents([atg], now).find((e) => e.id === "atg-v-lane-prepare")!;
  expect(prepare.priority).toEqual({ label: "Blocked", color: "error" });
  expect(prepare.attention).toBeUndefined();
  expect(prepare.description).toBe(`${atg.name} — waiting on your review of the task before it`);
});
