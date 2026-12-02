import type { A2uiActionEvent, A2uiSurface } from "@/chat/a2ui";
import type { CannedReply } from "@/chat/chatTypes";
import { COMPANY, type Company } from "@/company/company";
import { EU_AI_ACT } from "@/signals/euAiAct";
import { validCollaborators } from "@/workstreams/suggestedOwners";
import { draftWorkstreamHref } from "@/workstreams/links";

import {
  collaboratorCard,
  companyCard,
  DOMAIN_PATTERN,
  domainEntryCard,
  domainGuessCard,
  matchCard,
  NOT_SURE,
  questionCard,
  questionOffer,
  signalCard,
  type QuestionNumber,
} from "./onboardingCards";
import { useOnboardingStore, type Collaborator, type PrivateAnswers } from "./onboardingStore";

/** Every action an onboarding card fires. */
export const ONBOARDING_EVENTS = [
  "confirm_company",
  "not_quite",
  "pick_match",
  "answer_questions",
  "skip_questions",
  "answer",
  "skip_question",
  "confirm_regulators",
  "confirm_domain",
  "wrong_domain",
  "enter_domain",
  "save_collaborators",
  "skip_collaborators",
  "create_workstream",
  "not_now",
] as const;

export type OnboardingEvent = (typeof ONBOARDING_EVENTS)[number];

export function isOnboardingEvent(name: string): name is OnboardingEvent {
  return (ONBOARDING_EVENTS as readonly string[]).includes(name);
}

export type OnboardingStepResult = { userText: string; reply?: CannedReply; navigate?: string };

const card = (text: string, surface: A2uiSurface): CannedReply => ({ text, parts: [{ type: "a2ui", surface }] });

/** The welcome: a headed hello, then the step-2 card for the company's path. */
export function welcomeParts(company: Company): CannedReply[] {
  const last = company.isPublic
    ? card("First, let's make sure I know your company.", companyCard(company))
    : card(
        `First, let's make sure I know your company. ${company.name} is private, so there's little public information to go on. Four quick questions will help me find what applies.`,
        questionOffer(company),
      );
  return [
    [
      "### Welcome to Diligent Cowork",
      `I keep watch for new laws, rulings and regulations that affect ${company.name}, and turn each one into a plan you can assign and track. Got a project or a review of your own? Bring it to me and I'll run it the same way.`,
    ].join("\n\n"),
    last,
  ];
}

/** The domain step: the guess to confirm, or the question when there's no guess. `lead` plays back what came before. */
const domainStep = (c: Company, lead?: string): CannedReply =>
  c.domainGuess
    ? card(lead ?? "", domainGuessCard(c.domainGuess))
    : card([lead, `I couldn't find ${c.possessive} email domain.`].filter(Boolean).join("\n\n"), domainEntryCard(c));

/** Trimmed, lower-case, without a leading "@"; undefined unless it looks like a domain. */
export function normalizeDomain(input: unknown): string | undefined {
  if (typeof input !== "string") return undefined;
  const value = input.trim();
  return new RegExp(DOMAIN_PATTERN).test(value) ? value.toLowerCase().replace(/^@/, "") : undefined;
}

const collaboratorStep = (lead: string): CannedReply =>
  card(`${lead}\n\nWant to add a few people you work with often? I'll suggest them as owners.`, collaboratorCard());

const list = (items: string[]) =>
  items.length <= 2 ? items.join(" and ") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** "IT Services" reads "IT services": each word lower-case unless it carries an acronym. */
const lowerKeepingAcronyms = (s: string) =>
  s
    .split(" ")
    .map((w) => (/[A-Z]{2,}/.test(w) ? w : w.toLowerCase()))
    .join(" ");

/** The answers in one line, or the "less information" line when nothing was answered. */
export function playBack(c: Company, a: PrivateAnswers): string {
  const regulators = a.regulators.filter((r) => r !== NOT_SURE).map((r) => r.replace("State attorneys", "state attorneys"));
  // Regulators go last: their own "and" reads cleanly only at the end of the list.
  const facts = [
    a.regions && (a.regions === "Global" ? "works globally" : `works in the ${a.regions.replace("US only", "US")}`),
    a.industry && `is in ${lowerKeepingAcronyms(a.industry)}`,
    a.employees && `has ${a.employees.replace("Under", "under")} employees`,
    regulators.length ? `deals with ${list(regulators)}` : undefined,
  ].filter((f): f is string => !!f);
  if (!facts.length) return "No problem. I'll match on less information, so some signals may be broader than you need.";
  return `Got it: ${c.name} ${list(facts)}.`;
}

const ANSWER_KEY = { 1: "regions", 2: "industry", 4: "employees" } as const;

function questionNumber(value: unknown): QuestionNumber | undefined {
  const n = Number(value);
  return n === 1 || n === 2 || n === 3 || n === 4 ? n : undefined;
}

/** After question `n`: the next question, or the play-back and the domain card. */
function afterQuestion(n: QuestionNumber, c: Company): CannedReply {
  const answers = useOnboardingStore.getState().answers;
  if (n < 4) return card("", questionCard((n + 1) as QuestionNumber, c, answers));
  return domainStep(c, playBack(c, answers));
}

function scanReply(c: Company, saved: Collaborator[], now: Date): CannedReply {
  const added = saved.length ? `Added ${list(saved.map((p) => p.name))}.\n\n` : "";
  return card(
    `${added}Checking ${c.name} against this year's rulings and regulations…\n\nFound 1 that needs your attention.`,
    signalCard(EU_AI_ACT, now),
  );
}

/**
 * One step of the onboarding chat: what to post as the GC, Cowork's reply, and
 * where to go next. Reads and writes the onboarding store; undefined for an event it doesn't know.
 */
export function onboardingStep(event: A2uiActionEvent, now: Date): OnboardingStepResult | undefined {
  const c = COMPANY;
  const store = useOnboardingStore.getState();
  const ctx = event.context ?? {};
  if (!isOnboardingEvent(event.name)) return undefined;
  switch (event.name) {
    case "confirm_company":
      return { userText: "Yes, that's us", reply: domainStep(c) };
    case "not_quite":
      return { userText: "Not quite", reply: card("What's the right name?", matchCard(c)) };
    case "pick_match":
      return { userText: typeof ctx.name === "string" && ctx.name ? ctx.name : c.legalName, reply: domainStep(c) };
    case "answer_questions":
      store.setAnswers({ regulators: [] });
      return { userText: "Answer 4 questions", reply: card("", questionCard(1, c, { regulators: [] })) };
    case "skip_questions":
      store.setAnswers({ regulators: [] });
      return { userText: "Skip for now", reply: domainStep(c, "No problem. I'll match on less information, so some signals may be broader than you need.") };
    case "answer": {
      const n = questionNumber(ctx.question);
      const value = typeof ctx.value === "string" ? ctx.value : "";
      if (!n || n === 3 || !value) return undefined;
      store.setAnswers({ ...store.answers, [ANSWER_KEY[n]]: value });
      return { userText: value, reply: afterQuestion(n, c) };
    }
    case "skip_question": {
      const n = questionNumber(ctx.question);
      if (!n) return undefined;
      return { userText: "Skip", reply: afterQuestion(n, c) };
    }
    case "confirm_regulators": {
      const regulators = Array.isArray(ctx.regulators) ? ctx.regulators.filter((r): r is string => typeof r === "string") : [];
      store.setAnswers({ ...store.answers, regulators });
      return { userText: regulators.length ? regulators.join(", ") : "None of these", reply: afterQuestion(3, c) };
    }
    case "confirm_domain":
      if (!c.domainGuess) return undefined;
      store.setDomain(c.domainGuess);
      return { userText: "Yes, that's it", reply: collaboratorStep(`Got it. I'll email people at @${c.domainGuess}.`) };
    case "wrong_domain":
      return { userText: "No", reply: card("", domainEntryCard(c)) };
    case "enter_domain": {
      const domain = normalizeDomain(ctx.domain);
      if (!domain) return undefined;
      store.setDomain(domain);
      return { userText: `@${domain}`, reply: collaboratorStep(`Got it. I'll email people at @${domain}.`) };
    }
    case "save_collaborators": {
      const rows = Array.isArray(ctx.rows) ? (ctx.rows as Partial<Collaborator>[]) : [];
      const saved = validCollaborators(rows);
      store.setCollaborators(saved);
      return { userText: "Done", reply: scanReply(c, saved, now) };
    }
    case "skip_collaborators":
      store.setCollaborators([]);
      return { userText: "Skip", reply: scanReply(c, [], now) };
    case "create_workstream":
      return { userText: "Create workstream", reply: "Opening the workstream builder.", navigate: draftWorkstreamHref(EU_AI_ACT.id) };
    case "not_now":
      return { userText: "Not now", reply: "I'll keep it on Home for you.", navigate: "/" };
    default:
      return undefined;
  }
}
