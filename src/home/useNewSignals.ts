import { useWorkstreamStore } from "@/workstreams/workstreamStore";

import { ATTENTION_ITEMS } from "./attentionItems";
import { newSignals } from "./attentionRows";
import { attentionView, useAttentionStore } from "./attentionStore";

/** New signals showing on Home now: no workstream yet, not snoozed or dismissed. Drives the card and the nav dot. */
export function useNewSignals() {
  const store = useAttentionStore();
  const workstreams = useWorkstreamStore((s) => s.workstreams);
  const now = new Date();
  return attentionView(newSignals(ATTENTION_ITEMS, workstreams, now), store, now).active;
}
