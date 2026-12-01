import { COMPANY, companyEmail, type Company } from "@/company/company";
import { daysFrom, demoToday } from "@/company/demoClock";
import { formatShortDate } from "@/workstreams/taskStatus";

import { SHARED_RULES } from "./sharedRules";
import type { PlannedSignal } from "./signal";

/**
 * The EU AI Act marking rule, from the discovery draft for Coursera
 * (gc-cowork-discovery/email-writing/evals/coursera), refit for the company
 * through `company.ai`. Dates run from `today`, so the deadline is always two
 * weeks out when the demo opens. Illustrative, not legal advice.
 */
export function euAiActSignal(company: Company, today: Date): PlannedSignal {
  const { name, possessive } = company;
  const { role, article, use } = company.ai;
  const deadline = daysFrom(today, 14);
  const due = formatShortDate(deadline);

  const duty =
    role === "provider"
      ? `As a provider, ${name} must mark what its AI generates so software can detect it.`
      : `As a deployer, ${name} must tell readers when AI wrote text it publishes, unless a person reviews it and takes editorial responsibility.`;

  return {
    id: "eu-ai-act-marking",
    title: "EU rule on marking AI-generated content",
    summary: `The EU AI Act requires AI-generated content to be marked or labeled by ${due}. ${use} That puts ${name} under ${article}.`,
    source: "European Union",
    citation: `Regulation (EU) 2024/1689, ${article}, as amended by Regulation (EU) 2026/1744`,
    tags: [
      { kind: "type", label: "Regulatory change" },
      { kind: "jurisdiction", label: "European Union" },
      { kind: "topic", label: "AI-generated content" },
    ],
    issuedDate: daysFrom(today, -1),
    status: "New",
    deadlines: [
      {
        label: "AI marking deadline",
        date: deadline,
        description: `AI content must be marked or labeled by ${due}.`,
      },
    ],
    reasonsRelevant: [`${use} That puts ${name} under ${article}.`, duty],
    plan: {
      brief: {
        headline: `${name} has until ${due} to mark or label its AI-generated content.`,
        support: [
          use,
          `Cowork suggests settling ${possessive} role under the Act first, then marking its content and testing the marking.`,
        ],
      },
      approach: `Work out ${possessive} role under the Act, then mark or label its AI-generated content and test the marking before ${due}. Cowork tracks each task with its owner.`,
      tasks: [
        {
          id: "role",
          description: `Work out ${possessive} role under the AI Act: provider, deployer or both`,
          doneWhen: `Peter confirms ${possessive} role under the AI Act, with the reason on record.`,
          ownerEmail: companyEmail("chris.okafor"),
          ccEmails: [companyEmail("pete.lin")],
          role: "Product",
          due: daysFrom(today, 4),
        },
        {
          id: "marking",
          description: `Mark or label ${possessive} AI-generated content`,
          doneWhen: `Everything ${name} generates with AI for EU users carries the marking or label its role requires.`,
          ownerEmail: companyEmail("chris.okafor"),
          ccEmails: [companyEmail("pete.lin")],
          role: "Engineering",
          due: daysFrom(today, 11),
          waitingOn: "role",
        },
        {
          id: "detect",
          description: "Check the marking can be detected",
          doneWhen: "A detection test passes on sample content, and Peter confirms the result.",
          ownerEmail: companyEmail("sam.ortiz"),
          ccEmails: [companyEmail("chris.okafor")],
          role: "Privacy",
          due: daysFrom(today, 14),
          waitingOn: "marking",
        },
      ],
      rules: [
        {
          id: "vendor-provider",
          when:
            role === "provider"
              ? `A vendor built the AI tool ${name} ships, so the marking may be the vendor's job.`
              : `A vendor's tool writes the content ${name} publishes, so the vendor may mark it.`,
          actions: "Ask the vendor for its marking plan and date, and tell you what it says.",
          until: `The vendor confirms its plan in writing, or you decide ${name} marks the content itself.`,
          kind: "exception",
        },
        {
          id: "cant-ship",
          when: `Marking can't ship by ${due}.`,
          actions: "Tell you at once, with the gap and what's still open.",
          until: "You decide: add people, cut scope, or accept the risk.",
          kind: "exception",
        },
        {
          id: "team-pushback",
          when: `A product team says ${article} doesn't cover its feature.`,
          actions: "Bring you in, with the team's reasons and the article's text.",
          until: "You rule on the feature's scope, and the owner updates the plan.",
          kind: "exception",
        },
        {
          id: "detect-fails",
          when: "The detection test fails.",
          actions: "Reopen the marking task, and tell its owner what failed.",
          circuitBreaker: "After two failed retests, stop and ask you.",
          until: "The test passes, and you confirm the result.",
          kind: "exception",
        },
        {
          id: "review-gate",
          when: "An owner says a task is done, and you need to confirm it.",
          actions: "Hold it open and ask you to confirm.",
          until: "You confirm, or reopen it.",
          kind: "exception",
        },
        ...SHARED_RULES,
      ],
    },
  };
}

export const EU_AI_ACT = euAiActSignal(COMPANY, demoToday());
