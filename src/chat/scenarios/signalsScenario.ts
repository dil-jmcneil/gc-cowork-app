import type { ChatStreamChunk, ToolIconKind } from "@/chat/chatTypes";
import { EU_AI_ACT } from "@/signals/euAiAct";
import { SIGNALS } from "@/signals/signals";

import { sleep, streamReasoning, streamText } from "./streamHelpers";
import { COMPANY } from "@/company/company";
import { formatShortDate } from "@/workstreams/taskStatus";

const SIGNAL_WORD = /\b(signals?|insights?)\b/i;
const CHANGE_WORD = /\b(changes?|updates?|new|recent)\b/i;
const SOURCE_WORD = /\b(regulatory|regulations?|rules?|rulings?|court|cases?)\b/i;
const RESEARCH_WORD = /\bresearch\b/i;

/** True when a prompt asks for the list of recent signals. */
export function isSignalsPrompt(text: string): boolean {
  if (RESEARCH_WORD.test(text)) return false;
  return SIGNAL_WORD.test(text) || (CHANGE_WORD.test(text) && SOURCE_WORD.test(text));
}

const DUE = formatShortDate(EU_AI_ACT.deadlines[0].date);

const TOOLS: {
  id: string;
  toolName: string;
  toolKind: ToolIconKind;
  detail: string;
}[] = [
  {
    id: "signal-search",
    toolName: "Reading new EU rules and Delaware court opinions",
    toolKind: "web_search",
    detail: `Found the EU AI Act marking rule. It applies to ${COMPANY.name}. The Delaware ruling is already being worked on.`,
  },
  {
    id: "signal-read",
    toolName: "Reading the EU rule's text and amendments",
    toolKind: "web_fetch",
    detail: `${COMPANY.ai.use} The marking deadline is ${DUE}.`,
  },
  {
    id: "signal-policies",
    toolName: "Checking your policy library",
    toolKind: "arca",
    detail: "Compared the EU rule with your AI product policies.",
  },
];

/** Scripted reply: reasoning, three tool calls, an intro line, then the list. */
export async function* streamSignals(signal: AbortSignal, charDelayMs = 6): AsyncGenerator<ChatStreamChunk> {
  const toolDelayMs = charDelayMs === 0 ? 0 : 600;

  yield* streamReasoning(
    "Checking new rulings and rules against your documents",
    "Look for new court rulings and rules that cover the company, then compare each one with the bylaws and policies it touches.",
    signal,
    charDelayMs,
  );

  for (const tool of TOOLS) {
    if (signal.aborted) return;
    yield {
      type: "tool-start",
      id: tool.id,
      toolName: tool.toolName,
      toolKind: tool.toolKind,
    };
    await sleep(toolDelayMs, signal);
    if (signal.aborted) return;
    yield {
      type: "tool-update",
      id: tool.id,
      status: "success",
      detail: tool.detail,
    };
  }

  yield* streamText(
    `Here are your recent signals, newest first. The EU AI Act rule needs action by ${DUE}. The Delaware ruling is already being worked on.`,
    signal,
    charDelayMs,
  );
  if (signal.aborted) return;
  yield { type: "signal-list", items: SIGNALS };
}
