import type { AttentionItem } from "@/home/attentionItems";
import { VIEW_LABEL } from "@/home/attentionRows";
import type { Workstream } from "@/workstreams/workstream";

import { signalType, type Signal, type SignalType } from "./signal";
import { workstreamActionForSignal } from "./signalActions";
import { currentStatus, STATUS_COLOR } from "./signalStatus";

const SNOOZE_DATE = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });

/** One row of the Signals page: every signal Cowork has surfaced, whatever happened to it. */
export type SignalTableRow = {
  id: string;
  title: string;
  /** The card's one sentence for a new signal, the outcome for a closed one, else the summary's first sentence. */
  summary: string;
  type: SignalType;
  source: string;
  issuedDate: string;
  status: { label: string; color: "information" | "warning" | "success" | "subtle" };
  /** A link to start or view its workstream, or the signal's details when there's nothing to start. */
  action: { kind: "link"; label: string; href: string } | { kind: "details"; label: "View details" };
  /** Set when the GC set it aside, so the row can bring it back to Home. */
  restore?: "dismissed" | "snoozed";
};

const firstSentence = (text: string) => text.match(/^.*?[.!?](\s|$)/)?.[0].trim() ?? text;

/**
 * All signals, newest first, so one the GC dismissed or snoozed on Home can be
 * found again. Status says where each stands: New, Snoozed, Dismissed, or the
 * signal's own status once it has a workstream or was closed.
 */
export function signalTableRows(
  signals: Signal[],
  attentionItems: AttentionItem[],
  workstreams: Workstream[],
  state: { snoozedUntil: Record<string, string>; dismissed: Record<string, true> },
  now: Date,
): SignalTableRow[] {
  return signals
    .map((signal): SignalTableRow => {
      const workstream = workstreams.find((w) => w.sourceSignalId === signal.id);
      const item = attentionItems.find((i) => i.id === signal.id);
      const type = signalType(signal);
      const until = state.snoozedUntil[signal.id];
      const snoozed = !workstream && until && new Date(until) > now;
      const dismissed = !workstream && state.dismissed[signal.id];
      const status = currentStatus(signal, Boolean(workstream));

      const action = workstreamActionForSignal(signal, workstream);
      return {
        id: signal.id,
        title: signal.title,
        summary: item?.brief ?? signal.outcome ?? firstSentence(signal.summary),
        type,
        source: signal.source,
        issuedDate: signal.issuedDate,
        status: dismissed
          ? { label: "Dismissed", color: "subtle" }
          : snoozed
            ? { label: `Snoozed until ${SNOOZE_DATE.format(new Date(until))}`, color: "subtle" }
            : { label: status, color: STATUS_COLOR[status] },
        action:
          action.kind === "view"
            ? { kind: "link", label: "View workstream", href: action.href }
            : action.kind === "create"
              ? { kind: "link", label: VIEW_LABEL[type], href: action.href }
              : { kind: "details", label: "View details" },
        ...(dismissed ? { restore: "dismissed" as const } : snoozed ? { restore: "snoozed" as const } : {}),
      };
    })
    .sort((a, b) => b.issuedDate.localeCompare(a.issuedDate));
}
