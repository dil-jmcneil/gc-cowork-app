import { COMPANY } from "@/company/company";
import { LOGGED_IN_USER } from "@/user";

/**
 * Mock contents for the EU AI Act story's files, so the file viewer has
 * something to show. Illustrative only, not legal advice. Format: paragraphs
 * separated by blank lines; "## " starts a heading, "- " a bullet.
 */

const { role, article, use } = COMPANY.ai;
const isProvider = role === "provider";

export const EU_ROLE_FILE = "AI Act role analysis.pdf";

export const EU_ROLE_BODY = `Privileged and confidential · Prepared for ${LOGGED_IN_USER.firstName}, General Counsel, ${COMPANY.legalName}

## Bottom line

${COMPANY.name} is a ${role} under the EU AI Act. The duty sits in ${article}.

## Why

- ${use}
- ${
  isProvider
    ? `${COMPANY.name} built the product and ships it under its own name, even though it licenses the underlying model.`
    : `${COMPANY.name} uses AI tools it didn't build, and publishes what they write.`
}
- ${
  isProvider
    ? "A provider must mark AI-generated output in a machine-readable way, so software can detect it."
    : "A deployer must tell readers when AI wrote text it publishes, unless a person reviews it and takes editorial responsibility."
}

## Open point

${
  isProvider
    ? "If a vendor ships part of the product, ask whether the vendor marks its own output."
    : "Decide which desks have an editor who reviews AI-assisted text and signs off on it."
}`;

export const EU_MARKING_FILE = "AI marking approach.docx";

export const EU_MARKING_BODY = `Draft · ${COMPANY.legalName}

## Goal

${
  isProvider
    ? `Mark everything ${COMPANY.name}'s AI generates for EU users, so software can detect it (${article}).`
    : `Label every AI-assisted text ${COMPANY.name} publishes for EU readers, unless an editor reviewed it and took responsibility (${article}).`
}

## Approach

${
  isProvider
    ? `- Embed a machine-readable mark in translated and dubbed course content.
- Mark each answer from the AI learning assistant.
- Keep the mark in exports and downloads.`
    : `- Add a visible AI disclosure to AI-assisted articles.
- Record which articles an editor reviewed, so they skip the label.
- Keep the label on syndicated and archived copies.`
}

## Test

Run a detection check on sample content before the deadline, and share the results with ${LOGGED_IN_USER.firstName}.`;
