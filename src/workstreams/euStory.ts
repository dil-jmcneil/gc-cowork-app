import { COMPANY } from "@/company/company";
import { EU_AI_ACT } from "@/signals/euAiAct";

import { EU_MARKING_BODY, EU_MARKING_FILE, EU_ROLE_BODY, EU_ROLE_FILE } from "./euFiles";
import { ownerShortName } from "./people";
import {
  assignmentEmail,
  coworkAction,
  coworkNote,
  fileAdded,
  ownerReply,
} from "./threadMessages";
import { isMessage } from "./thread";
import type { Workstream, WorkstreamTask } from "./workstream";

/**
 * Demo shortcut: when the GC starts the EU AI Act workstream, the role owner
 * has already answered, so the first thing waiting is the GC's review. The
 * rest follows as the GC confirms each step.
 */
const ROLE_ID = `${EU_AI_ACT.id}-role`;
const MARKING_ID = `${EU_AI_ACT.id}-marking`;
const DETECT_ID = `${EU_AI_ACT.id}-detect`;

const MINUTE = 60_000;
const at = (now: Date, minutesAgo: number) => new Date(now.getTime() - minutesAgo * MINUTE).toISOString();

const { role, article } = COMPANY.ai;

const REVIEW_GATE = EU_AI_ACT.plan.rules.find((r) => r.id === "review-gate")!.when;

const ROLE_REPLY =
  role === "provider"
    ? `${COMPANY.name} built the AI itself. We license the underlying model, but our team built the product and ships it under our name, so we're the provider. The marking is ours to build. My analysis is attached.`
    : `We publish AI-assisted text, so we're a deployer, and ${article} says we must label it unless a person reviews it and takes editorial responsibility. My analysis is attached.`;

const MARKING_REPLY =
  role === "provider"
    ? "Thanks. I'm starting the marking now: a machine-readable mark on translated and dubbed courses and on assistant answers. The approach is attached."
    : "Thanks. I'm starting the labels now: a visible AI disclosure on AI-assisted articles, with a reviewed-by-editor exception. The approach is attached.";

function withTask(task: WorkstreamTask, patch: Partial<WorkstreamTask>): WorkstreamTask {
  return { ...task, ...patch };
}

function storyFor(task: WorkstreamTask, now: Date): WorkstreamTask {
  const assigned = assignmentEmail(task, at(now, 8));
  const owner = ownerShortName(task.delegate);

  if (task.id === ROLE_ID) {
    return withTask(task, {
      status: "In progress",
      history: [
        assigned,
        ownerReply(task.delegate, ROLE_REPLY, at(now, 5), [EU_ROLE_FILE]),
        fileAdded(EU_ROLE_FILE, task.delegate.label, at(now, 5), `Attached to ${owner}'s email`, EU_ROLE_BODY),
        coworkAction("Held the task open for your review", at(now, 4), {
          detail: `${owner}'s answer sets who ${COMPANY.name} is under the Act. You confirm it before the marking starts.`,
          rule: REVIEW_GATE,
        }),
        coworkNote(
          `${owner} says ${COMPANY.name} is a ${role}. Review the analysis, then confirm and I'll start the marking.`,
          at(now, 3),
        ),
      ],
      awaitingReview: true,
      reviewPrompt: `Review ${owner}'s answer: ${COMPANY.name} is a ${role} under ${article}.`,
      reviewFile: EU_ROLE_FILE,
      statusSummary: `${owner} says ${COMPANY.name} is a ${role}. Analysis attached.`,
    });
  }

  if (task.id === MARKING_ID) {
    return withTask(task, {
      history: [assigned],
      statusSummary: `${owner} starts once you confirm ${COMPANY.possessive} role.`,
    });
  }

  if (task.id === DETECT_ID) {
    return withTask(task, {
      history: [assigned],
      statusSummary: `${owner} starts once the marking is in.`,
    });
  }

  return withTask(task, { history: [assigned] });
}

export function isEuWorkstream(workstream: Pick<Workstream, "sourceSignalId">): boolean {
  return workstream.sourceSignalId === EU_AI_ACT.id;
}

/** The EU AI Act workstream a few minutes after it started: the role owner has replied. */
export function progressEuWorkstream(workstream: Workstream, now: Date): Workstream {
  return {
    ...workstream,
    createdAt: at(now, 10),
    plan: { ...workstream.plan, tasks: workstream.plan.tasks.map((task) => storyFor(task, now)) },
  };
}

/**
 * After the GC confirms a step, the next owner moves: confirming the role
 * starts the marking, and confirming the marking brings in the detection test.
 */
export function afterEuTaskConfirmed(workstream: Workstream, taskId: string, sentAt: string): Workstream {
  if (!isEuWorkstream(workstream)) return workstream;
  if (taskId !== ROLE_ID && taskId !== MARKING_ID) return workstream;
  const nextId = taskId === ROLE_ID ? MARKING_ID : DETECT_ID;

  const tasks = workstream.plan.tasks.map((task) => {
    if (task.id !== nextId || task.status === "Done") return task;
    const owner = ownerShortName(task.delegate);
    // Confirming a step again must not replay the next owner's scripted entries.
    const alreadyPlayed =
      nextId === MARKING_ID
        ? task.history.some((e) => e.kind === "file" && e.name === EU_MARKING_FILE)
        : task.history.some((e) => isMessage(e) && e.authorRole === "delegate");
    if (alreadyPlayed) return task;

    if (nextId === MARKING_ID) {
      return withTask(task, {
        status: "In progress",
        history: [
          ...task.history,
          ownerReply(task.delegate, MARKING_REPLY, sentAt, [EU_MARKING_FILE]),
          fileAdded(EU_MARKING_FILE, task.delegate.label, sentAt, `Attached to ${owner}'s email`, EU_MARKING_BODY),
        ],
        awaitingReview: true,
        reviewPrompt: `Review ${owner}'s approach to marking ${COMPANY.possessive} AI content, then confirm.`,
        reviewFile: EU_MARKING_FILE,
        statusSummary: `${owner} is marking ${COMPANY.possessive} AI content. Approach attached.`,
      });
    }

    return withTask(task, {
      status: "In progress",
      history: [
        ...task.history,
        ownerReply(
          task.delegate,
          "The detection test passed. Our checker found the marking in every sample.",
          sentAt,
        ),
        coworkAction("Held the task open for your review", sentAt, {
          detail: `${owner}'s test result closes the work. You confirm it.`,
          rule: REVIEW_GATE,
        }),
      ],
      awaitingReview: true,
      reviewPrompt: `Confirm ${owner}'s test: the marking is detectable.`,
      statusSummary: `${owner} says the detection test passed.`,
    });
  });
  return { ...workstream, plan: { ...workstream.plan, tasks } };
}
