import { COMPANY } from "@/company/company";

/**
 * Mock contents for the ATG story's files, so the file viewer has something
 * to show. Illustrative only: points for counsel, not legal advice. Format:
 * paragraphs separated by blank lines; "## " starts a heading, "- " a bullet.
 */

export const MEMO_FILE = "Counsel memo and draft §8.pdf";

export const MEMO_BODY = `Privileged and confidential · Attorney work product
To: Peter, General Counsel, ${COMPANY.legalName}
From: Dana Whitfield, Whitfield & Crane LLP
Date: November 2, 2026

## Bottom line

Yes, ATG v. Lane affects ${COMPANY.possessive} bylaws. The board can enforce only what Article II, Section 8 says, and four gaps in it could stop the board from rejecting a deficient notice in the 2027 window. We recommend amending Section 8 before the window opens on January 8.

## The four gaps

- Section 8(c)(i) points to clause (C)(5) for the solicitation statement, but that text is in (C)(3). We correct the cross-reference.
- Only a nominee can be asked for more information. We add a right to ask the nominating stockholder, as the court suggested (slip op. 37).
- Section 8 has no Rule 14a-19 language. We add the universal proxy representations and the 67% solicitation undertaking.
- Agreements with persons other than the nominee are asked about for other business only (slip op. 22). We extend the disclosure to nominations.

## Draft text

Section 8(c)(i). Replace "clause (C)(5)" with "clause (C)(3)".

Section 8(c)(vi) (new). "The Corporation may require the stockholder giving notice, and any Stockholder Associated Person, to furnish such other information as the Board reasonably determines is necessary to evaluate the nomination."

Section 8(c)(vii) (new). "A representation that the stockholder intends to solicit the holders of shares representing at least 67% of the voting power entitled to vote on the election of directors, in compliance with Rule 14a-19 under the Exchange Act."

Section 8(d). Extend the agreements disclosure in Section 9(b)(iv) to "any agreement, arrangement or understanding with any other person in connection with the nomination."

## Next steps

Once you approve the text, Alex Kim can update the nominee questionnaire to match, and the amendment can go to the Governance Committee on December 15.`;

export const COMPARISON_FILE = "Bylaw comparison, Art. II §8.docx";

export const COMPARISON_BODY = `Prepared by Cowork for Dana Whitfield · October 27, 2026

## Points for counsel

- Section 8(c)(i) cross-references clause (C)(5) for the solicitation statement; the text is in (C)(3).
- Only a nominee can be asked for more information (compare slip op. 37).
- No Rule 14a-19 text; Section 8 predates the universal proxy rule.
- Agreements with other persons are asked about for other business, not nominations (slip op. 22).

## Already covered

- Notice window: 90 to 120 days before the anniversary of the prior meeting.
- Nominee consent to be named and to serve.
- Disclosure of share ownership and derivative positions.
- Nominee questionnaire and written representation.
- Board authority to determine whether a notice complies.`;

export const AGENDA_FILE = "Governance Committee agenda, Dec 15.pdf";

export const AGENDA_BODY = `${COMPANY.legalName} · Governance Committee
Regular meeting · December 15, 2026 · 10:00 a.m. ET

## Agenda

- Approval of minutes from the September 22 meeting
- Director independence review
- Item 3: Proposed amendment to Article II, Section 8 (advance notice of nominations), and the updated nominee questionnaire. Presented by Peter, General Counsel.
- Board evaluation process for 2027
- Executive session

A special board meeting is held for December 18 to adopt the amendment if the committee recommends it.`;

export const OUTLINE_FILE = "Nomination notice review outline.docx";

export const OUTLINE_BODY = `Draft · Pete Lin · October 30, 2026

## Purpose

How ${COMPANY.name} reviews a director nomination notice received during the 2027 window, so every deficiency is found and stated in the first letter.

## Steps

- Log the notice with the date and time the Secretary's office received it.
- Check it against every requirement in Article II, Section 8, using the checklist.
- Counsel reviews any deficiency before a letter goes out.
- The first deficiency letter lists every ground. A second letter can't add new ones (slip op. 33).
- Track the cure period and the date any corrected notice arrives.

## Open questions

- Who signs the deficiency letter: the Secretary or the General Counsel?
- How the office takes a notice that arrives on Saturday, February 6.`;
