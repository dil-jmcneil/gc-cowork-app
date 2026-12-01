import { signalType, type SignalType } from "@/signals/signal";
import { SIGNALS } from "@/signals/signals";
import { workstreamAttention } from "@/workstreams/workstreamAttention";
import { isTaskOverdue, taskActivity } from "@/workstreams/taskStatus";
import type { Workstream, WorkstreamTask } from "@/workstreams/workstream";

import type { AttentionItem } from "./attentionItems";

export type AttentionRowStatus = {
  label: "Overdue" | "Needs your review" | "No reply" | "On track";
  color: "error" | "warning" | "information";
};

export type AttentionRowAction =
  | { kind: "review"; label: "Review"; href: string }
  | { kind: "nudge"; label: "Nudge"; workstreamId: string; taskId: string }
  | { kind: "view"; label: "View workstream"; href: string };

/** One row of the Your Focus table: a task that needs you to move it, or a quiet workstream. */
export type AttentionRow = {
  /** `workstreamId:taskId` for a task, or the signal id for a workstream row. Snooze and dismiss key on it. */
  id: string;
  title: string;
  summary: string;
  /** The workstream the task belongs to. */
  source: { name: string; kind: "Workstream" };
  /** A task's owner, e.g. for the nudge confirmation. */
  owner?: string;
  status: AttentionRowStatus;
  action: AttentionRowAction;
  /** ISO date that orders rows of the same status. */
  due: string;
  /** When the task (or, for a workstream row, any of its tasks) last changed: its latest history entry. */
  updatedAt: string;
};

/** The latest history entry (or scripted update) across these tasks, or the workstream's start when there's none. */
const lastUpdate = (workstream: Workstream, tasks: WorkstreamTask[]) =>
  tasks
    .flatMap((t) => [...t.history.map((h) => h.sentAt), ...(t.updatedAt ? [t.updatedAt] : [])])
    .reduce((latest, at) => (at > latest ? at : latest), workstream.createdAt);

const RANK: Record<AttentionRowStatus["label"], number> = {
  Overdue: 0,
  "Needs your review": 1,
  "No reply": 2,
  "On track": 3,
};

/** A new signal's button opens it, named for what it is. */
export const VIEW_LABEL: Record<SignalType, string> = {
  "Court ruling": "View ruling",
  "Regulatory change": "View rule",
  "Enforcement action": "View action",
  "Peer filing": "View filing",
};

const workstreamHref = (w: Workstream, task?: WorkstreamTask) =>
  `/workstreams/${w.id}${task ? `?task=${encodeURIComponent(task.id)}` : ""}`;

function taskRows(workstream: Workstream, now: Date): AttentionRow[] {
  const { waitingOnYou, waitingOnOthers } = workstreamAttention(workstream, now);
  const base = (task: WorkstreamTask) => ({
    id: `${workstream.id}:${task.id}`,
    title: task.description,
    source: { name: workstream.name, kind: "Workstream" } as const,
    owner: task.delegate.label,
    due: task.deadline,
    updatedAt: lastUpdate(workstream, [task]),
  });
  return [
    ...waitingOnYou.map(({ task }) => ({
      ...base(task),
      summary: task.reviewPrompt ?? task.statusSummary ?? taskActivity(task, now),
      status: { label: "Needs your review", color: "warning" } as const,
      action: { kind: "review", label: "Review", href: workstreamHref(workstream, task) } as const,
    })),
    ...waitingOnOthers.map(({ task }) => ({
      ...base(task),
      summary: task.statusSummary ?? taskActivity(task, now),
      status: isTaskOverdue(task, now)
        ? ({ label: "Overdue", color: "error" } as const)
        : ({ label: "No reply", color: "warning" } as const),
      action: { kind: "nudge", label: "Nudge", workstreamId: workstream.id, taskId: task.id } as const,
    })),
  ];
}

/** How soon the GC needs to act on a new signal, from the days to its next date. */
export type SignalPriority = {
  /** An act-by window: "Act this week", "Act within 6 weeks", "No deadline". */
  label: string;
  /** Red within 14 days, amber within 45, green beyond, grey with no date (BCLOUD-17595). */
  color: "error" | "warning" | "success" | "subtle";
  /** The date that sets it, when there is one. */
  date?: string;
};

const DAY_MS = 86_400_000;
const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

/**
 * The window to act in before the signal's next date. The nearest date that
 * hasn't passed counts; if all have passed, the latest one does, as Act now.
 */
export function signalPriority(dates: string[], now: Date): SignalPriority {
  if (!dates.length) return { label: "No deadline", color: "subtle" };
  const today = utcDay(now);
  const sorted = [...dates].sort();
  const date = sorted.find((d) => Date.parse(d) >= today) ?? sorted[sorted.length - 1];
  const days = Math.round((Date.parse(date) - today) / DAY_MS);
  if (days < 0) return { label: "Act now", color: "error", date };
  if (days <= 7) return { label: "Act this week", color: "error", date };
  if (days <= 14) return { label: "Act within 2 weeks", color: "error", date };
  if (days <= 45) return { label: "Act within 6 weeks", color: "warning", date };
  return { label: `Act within ${Math.ceil(days / 30)} months`, color: "success", date };
}

/** A new signal: one with no workstream yet, shown as a card above Your Focus. */
export type NewSignal = {
  id: string;
  title: string;
  /** One sentence: what it is, why it matters to the company, and the key date. */
  summary: string;
  priority: SignalPriority;
  /** Who issued it, and its type. */
  source: { name: string; kind: SignalType };
  /** When Cowork surfaced it, as shown. */
  receivedAt: string;
  /** Why Cowork surfaced it, for the title's info tooltip. */
  whySurfaced: string;
  /** Opens the signal to start its workstream. */
  action: { label: string; href: string };
};

/** Signals that don't have a workstream yet. Few arrive, so each gets its own card. */
export function newSignals(signalItems: AttentionItem[], workstreams: Workstream[], now: Date): NewSignal[] {
  return signalItems
    .filter((item) => !workstreams.some((w) => w.sourceSignalId === item.id))
    .map((item) => {
      const signal = SIGNALS.find((s) => s.id === item.id);
      const kind = signal ? signalType(signal) : (item.source as SignalType);
      return {
        id: item.id,
        title: item.title,
        summary: item.brief,
        priority: signalPriority(signal?.deadlines.map((d) => d.date) ?? [], now),
        source: { name: signal?.source ?? item.source, kind },
        receivedAt: item.receivedAt,
        whySurfaced: item.whySurfaced,
        action: { label: "View", href: `/workstreams/new?signal=${encodeURIComponent(item.id)}` },
      };
    });
}

/**
 * The Your Focus table: tasks in any workstream that wait on the GC. A
 * signal's workstream with nothing waiting on them keeps one row to view it.
 * Overdue work comes first, then reviews, then unanswered follow-ups, each by date.
 */
export function focusRows(signalItems: AttentionItem[], workstreams: Workstream[], now: Date): AttentionRow[] {
  const rows: AttentionRow[] = [];

  for (const item of signalItems) {
    const workstream = workstreams.find((w) => w.sourceSignalId === item.id);
    if (!workstream) continue;
    const allDone = workstream.plan.tasks.every((t) => t.status === "Done");
    if (!allDone && !taskRows(workstream, now).length) {
      const next = workstream.plan.tasks.filter((t) => t.status !== "Done").sort((a, b) => a.deadline.localeCompare(b.deadline))[0];
      rows.push({
        id: item.id,
        title: workstream.name,
        summary: workstreamAttention(workstream, now).summary.headline,
        source: { name: workstream.name, kind: "Workstream" },
        owner: next.delegate.label,
        status: { label: "On track", color: "information" },
        action: { kind: "view", label: "View workstream", href: workstreamHref(workstream) },
        due: next.deadline,
        updatedAt: lastUpdate(workstream, workstream.plan.tasks),
      });
    }
  }

  for (const workstream of workstreams) rows.push(...taskRows(workstream, now));

  return rows.sort((a, b) => RANK[a.status.label] - RANK[b.status.label] || a.due.localeCompare(b.due));
}
