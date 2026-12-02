import type { A2uiComponent, A2uiSurface } from "@/chat/a2ui";
import type { Company } from "@/company/company";
import { ATTENTION_ITEMS } from "@/home/attentionItems";
import { signalPriority } from "@/home/attentionRows";
import { signalType, type CollaboratorRole, type PlannedSignal } from "@/signals/signal";
import { EMAIL_PATTERN } from "@/workstreams/ownerForm";

import { GICS_INDUSTRIES, MEDIA_INDUSTRIES } from "./gicsIndustries";
import type { PrivateAnswers } from "./onboardingStore";

export type QuestionNumber = 1 | 2 | 3 | 4;

export const QUESTION_OPTIONS = {
  1: ["US only", "US and EU", "US, EU and UK", "Global"],
  2: GICS_INDUSTRIES,
  4: ["Under 250", "250–1,000", "1,000+"],
} as const;

export const COLLABORATOR_ROLES: CollaboratorRole[] = [
  "Privacy",
  "Product",
  "Engineering",
  "Board and governance",
  "Finance",
  "Other",
];

export const NOT_SURE = "Not sure";

let counter = 0;
/** A surface id that's unique in the thread, so each card keeps its own read-only state. */
const surfaceId = (prefix: string) => `${prefix}-${Date.now()}-${++counter}`;

const text = (id: string, value: string, variant: "h6" | "body1" | "textMd" = "body1", muted = false): A2uiComponent => ({
  id,
  component: "Text",
  text: value,
  variant,
  ...(muted ? { color: "muted" as const } : {}),
});

/** A Card whose body is a Column of the given components, in order. */
function cardSurface(prefix: string, body: A2uiComponent[], dataModel: Record<string, unknown> = {}, extra: A2uiComponent[] = []): A2uiSurface {
  return {
    surfaceId: surfaceId(prefix),
    root: "card",
    components: [
      { id: "card", component: "Card", child: "body" },
      { id: "body", component: "Column", children: body.map((c) => c.id) },
      ...body,
      ...extra,
    ],
    dataModel,
  };
}

/** A muted label over its value: one labeled datapoint. */
function field(id: string, label: string, value: string): A2uiComponent[] {
  return [
    { id, component: "Column", gap: "pair", children: [`${id}-label`, `${id}-value`] },
    text(`${id}-label`, label, "textMd", true),
    text(`${id}-value`, value),
  ];
}

/** Public path: the question as the header, the name and ticker, then labeled HQ, sector and products. */
export function companyCard(c: Company): A2uiSurface {
  return cardSurface("company", [
    text("question", "Is this your company?", "h6"),
    { id: "details", component: "Column", gap: "item", children: ["name", "hq", "sector", "products"] },
    { id: "actions", component: "Row", children: ["yes", "no"] },
  ], {}, [
    { id: "name", component: "Text", text: c.ticker ? `${c.legalName} (${c.ticker})` : c.legalName, weight: "emphasis" },
    ...field("hq", "Headquarters", c.hq),
    ...field("sector", "Sector", c.sector),
    ...field("products", "Products", c.products.join(", ")),
    { id: "yes", component: "Button", label: "Yes, that's us", action: { event: { name: "confirm_company" } } },
    { id: "no", component: "Button", label: "Not quite", variant: "outlined", action: { event: { name: "not_quite" } } },
  ]);
}

/** Close matches after "Not quite", as a radio list. Any of them carries on with the company's data. */
export function matchCard(c: Company): A2uiSurface {
  const names = [c.legalName, `${c.name} Global Ltd`, `${c.name} Ventures`];
  return cardSurface("matches", [
    { id: "options", component: "ChoicePicker", variant: "mutuallyExclusive", value: { path: "/name" }, options: names, required: true },
    {
      id: "continue",
      component: "Button",
      label: "Continue",
      requireFields: true,
      action: { event: { name: "pick_match", context: { name: { path: "/name" } } } },
    },
  ], { name: "" });
}

/** Private path: the offer to answer four questions. */
export function questionOffer(c: Company): A2uiSurface {
  return cardSurface("questions", [
    text("title", "4 Quick Questions", "h6"),
    text("about", `Where ${c.name} works, its industry, its regulators and its size.`, "body1", true),
    { id: "actions", component: "Row", children: ["answer", "skip"] },
  ], {}, [
    { id: "answer", component: "Button", label: "Answer 4 questions", action: { event: { name: "answer_questions" } } },
    { id: "skip", component: "Button", label: "Skip for now", variant: "outlined", action: { event: { name: "skip_questions" } } },
  ]);
}

const includesEu = (regions?: string) => !!regions && (/\bEU\b/.test(regions) || regions === "Global");

/** Question 3's chips, suggested from where the company works and its industry. */
export function regulatorOptions(answers: PrivateAnswers): string[] {
  const eu = includesEu(answers.regions);
  if (answers.industry && MEDIA_INDUSTRIES.includes(answers.industry) && eu) {
    return ["FTC", "FCC", "European Commission", "Ofcom", "State attorneys general", NOT_SURE];
  }
  return ["FTC", "SEC", "State attorneys general", ...(eu ? ["European Commission"] : []), NOT_SURE];
}

function questionText(n: QuestionNumber, c: Company): string {
  switch (n) {
    case 1:
      return "Where do you do business?";
    case 2:
      return "What industry are you in?";
    case 3:
      return `Which regulators does ${c.name} deal with? Pick any.`;
    case 4:
      return "How many employees?";
  }
}

/** One question: "Question N of 4", the question, its options (a radio list; a dropdown of GICS industries for 2; checkboxes for 3), then Continue and Skip. */
export function questionCard(n: QuestionNumber, c: Company, answers: PrivateAnswers): A2uiSurface {
  const question = String(n);
  const head = [text("step", `Question ${n} of 4`, "textMd", true), text("question", questionText(n, c), "h6")];
  const actions: A2uiComponent[] = [
    { id: "actions", component: "Row", children: ["continue", "skip"] },
    n === 3
      ? {
          id: "continue",
          component: "Button",
          label: "Continue",
          action: { event: { name: "confirm_regulators", context: { regulators: { path: "/value" } } } },
        }
      : {
          id: "continue",
          component: "Button",
          label: "Continue",
          requireFields: true,
          action: { event: { name: "answer", context: { question, value: { path: "/value" } } } },
        },
    { id: "skip", component: "Button", label: "Skip", variant: "text", action: { event: { name: "skip_question", context: { question } } } },
  ];
  const picker: A2uiComponent =
    n === 3
      ? { id: "options", component: "ChoicePicker", variant: "multipleSelection", value: { path: "/value" }, options: regulatorOptions(answers) }
      : n === 2
        ? { id: "options", component: "Select", value: { path: "/value" }, options: QUESTION_OPTIONS[2], placeholder: "Choose an industry", required: true }
        : { id: "options", component: "ChoicePicker", variant: "mutuallyExclusive", value: { path: "/value" }, options: [...QUESTION_OPTIONS[n]], required: true };
  return cardSurface(`question-${n}`, [...head, picker, actions[0]], { value: n === 3 ? [] : "" }, actions.slice(1));
}

/** A domain like "example.com", with or without a leading "@". */
export const DOMAIN_PATTERN = "^@?[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+$";

/** The guessed email domain as a yes-or-no question. */
export function domainGuessCard(guess: string): A2uiSurface {
  return cardSurface("domain-guess", [
    text("question", `Is @${guess} your email domain?`, "h6"),
    { id: "actions", component: "Row", children: ["yes", "no"] },
  ], {}, [
    { id: "yes", component: "Button", label: "Yes, that's it", action: { event: { name: "confirm_domain" } } },
    { id: "no", component: "Button", label: "No", variant: "outlined", action: { event: { name: "wrong_domain" } } },
  ]);
}

/** The email domain as a question, one required field, and Continue. */
export function domainEntryCard(c: Company): A2uiSurface {
  return cardSurface("domain-entry", [
    text("question", `What's ${c.possessive} email domain?`, "h6"),
    {
      id: "domain",
      component: "TextField",
      label: "Email domain",
      value: { path: "/domain" },
      placeholder: "example.com",
      required: true,
      validationRegexp: DOMAIN_PATTERN,
      validationMessage: "Enter a domain like example.com.",
    },
    {
      id: "continue",
      component: "Button",
      label: "Continue",
      requireFields: true,
      action: { event: { name: "enter_domain", context: { domain: { path: "/domain" } } } },
    },
  ], { domain: "" });
}

const ROWS = 3;

/** Three blank rows of Name, Email and "What they handle", none required, then Done and Skip. */
export function collaboratorCard(): A2uiSurface {
  const rows: A2uiComponent[] = [];
  const fields: A2uiComponent[] = [];
  for (let i = 0; i < ROWS; i++) {
    const at = (field: string) => ({ path: `/rows/${i}/${field}` });
    rows.push({ id: `row-${i}`, component: "Row", children: [`name-${i}`, `email-${i}`, `role-${i}`] });
    fields.push(
      { id: `name-${i}`, component: "TextField", label: "Name", value: at("name") },
      { id: `email-${i}`, component: "TextField", label: "Email", value: at("email"), validationRegexp: EMAIL_PATTERN },
      { id: `role-${i}`, component: "Select", label: "What they handle", value: at("role"), options: COLLABORATOR_ROLES },
    );
  }
  return cardSurface("collaborators", [
    ...rows,
    { id: "actions", component: "Row", children: ["done", "skip"] },
  ], { rows: Array.from({ length: ROWS }, () => ({ name: "", email: "", role: "" })) }, [
    ...fields,
    { id: "done", component: "Button", label: "Done", action: { event: { name: "save_collaborators", context: { rows: { path: "/rows" } } } } },
    { id: "skip", component: "Button", label: "Skip", variant: "outlined", action: { event: { name: "skip_collaborators" } } },
  ]);
}

const titleCase = (s: string) => s.replace(/\b\w/g, (ch) => ch.toUpperCase());

/** The first signal, matching Home's New Signal card: header, priority, title, brief, then the two actions. */
export function signalCard(signal: PlannedSignal, now: Date): A2uiSurface {
  const jurisdiction = signal.tags.find((t) => t.kind === "jurisdiction")?.label;
  const header = ["New Signal", titleCase(signalType(signal)), ...(jurisdiction ? [jurisdiction] : [])].join(" · ");
  const priority = signalPriority(signal.deadlines.map((d) => d.date), now);
  const brief = ATTENTION_ITEMS.find((item) => item.id === signal.id)?.brief ?? signal.summary;
  return cardSurface("signal", [
    text("header", header, "textMd", true),
    { id: "priority", component: "StatusIndicator", label: priority.label, color: priority.color },
    text("title", signal.title, "h6"),
    text("brief", brief),
    { id: "actions", component: "Row", children: ["create", "later"] },
  ], {}, [
    { id: "create", component: "Button", label: "Create workstream", action: { event: { name: "create_workstream" } } },
    { id: "later", component: "Button", label: "Not now", variant: "outlined", action: { event: { name: "not_now" } } },
  ]);
}
