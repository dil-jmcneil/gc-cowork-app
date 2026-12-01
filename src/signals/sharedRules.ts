import type { PlanRule } from "@/workstreams/workstream";

/** Plan-wide rules that fit any workstream. Each signal's plan adds its own on top. */
export const SHARED_RULES: PlanRule[] = [
  {
    id: "follow-up",
    when: "An owner hasn't replied for three business days.",
    actions: "Follow up in the same thread.",
    circuitBreaker: "After three follow-ups, stop and ask you.",
    until: "The owner replies, or you reassign, extend, or drop the task.",
    kind: "progress",
  },
  {
    id: "more-time",
    when: "An owner asks for more time.",
    actions: "Ask you for the new date.",
    until: "You approve it and Cowork tells the owner, or you keep the date.",
    kind: "exception",
  },
  {
    id: "wrong-owner",
    when: "An owner says the task belongs to someone else.",
    actions: "Ask you who should own it, then brief the new owner.",
    until: "The new owner confirms.",
    kind: "exception",
  },
  {
    id: "stuck",
    when: "No rule fits what's happening.",
    actions: "Stop, and tell you what happened and what Cowork tried. Log it, so a rule can be added.",
    until: "You decide what happens next.",
    kind: "exception",
  },
];
