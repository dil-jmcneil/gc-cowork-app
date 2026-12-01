import { signalType } from "@/signals/signal";
import { EU_AI_ACT } from "@/signals/euAiAct";
import { ATG_RULING } from "@/signals/signals";
import { COMPANY } from "@/company/company";
import { formatShortDate } from "@/workstreams/taskStatus";

export type AttentionItem = {
  id: string;
  /** Where the item came from, shown first in the card's header row. */
  source: string;
  /** When Cowork surfaced it, as shown. */
  receivedAt: string;
  badge: string;
  title: string;
  summary: string;
  /** The signal card's one sentence: what it is, why it matters to the company, and the key date. */
  brief: string;
  relatedPolicy: string;
  /** Why Cowork surfaced it to this user, shown in the title's info tooltip. */
  whySurfaced: string;
};

export const ATTENTION_ITEMS: AttentionItem[] = [
  {
    id: EU_AI_ACT.id,
    source: signalType(EU_AI_ACT),
    receivedAt: "Today 6:40 am",
    badge: "New",
    title: EU_AI_ACT.title,
    summary: EU_AI_ACT.summary,
    brief: `EU rules now require marking AI-generated content, which covers ${COMPANY.possessive} AI use from ${formatShortDate(EU_AI_ACT.deadlines[0].date)}.`,
    relatedPolicy: `AI Act ${COMPANY.ai.article}: marking AI-generated content`,
    whySurfaced: `Surfaced because ${COMPANY.ai.use.replace(/\.$/, "")}, and the EU rule covers that.`,
  },
  {
    id: ATG_RULING.id,
    source: signalType(ATG_RULING),
    receivedAt: "Oct 27",
    badge: "New",
    title: ATG_RULING.title,
    summary: ATG_RULING.summary,
    brief:
      `Delaware's ATG ruling exposes gaps in ${COMPANY.possessive} 2021 nomination bylaw, which needs fixing before the nomination window opens Jan 8.`,
    relatedPolicy: "Bylaws Article II, Section 8: advance notice of director nominations",
    whySurfaced:
      `Surfaced because ${COMPANY.name} is a Delaware company, your advance notice bylaw predates the ruling, and you own the bylaws.`,
  },
];
