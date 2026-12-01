import { ATG_RULING } from "@/signals/signals";

import { progressAtgWorkstream } from "./atgStory";
import { draftWorkstreamFromSignal } from "./workstreamDraft";
import { assignmentEmail } from "./threadMessages";
import type { Workstream } from "./workstream";

/** Same instant as `progressAtgWorkstream`'s start: the assignment emails go out then. */
const STARTED_AT = "2026-10-27T13:25:00Z";

/**
 * The ATG v. Lane workstream, already under way when the app loads, so the
 * attention pane shows a started workstream's tasks next to a new signal.
 */
function atgWorkstream(): Workstream {
  const draft = draftWorkstreamFromSignal(ATG_RULING);
  const tasks = draft.plan.tasks.map((t) => ({ ...t, history: [assignmentEmail(t, STARTED_AT)] }));
  return progressAtgWorkstream({
    ...draft,
    id: "atg-v-lane-workstream",
    createdAt: STARTED_AT,
    plan: { ...draft.plan, status: "accepted", tasks },
  });
}

export const ATG_WORKSTREAM: Workstream = atgWorkstream();
