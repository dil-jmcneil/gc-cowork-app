import { COMPANY, companyEmail } from "@/company/company";
import { useOnboardingStore } from "@/onboarding/onboardingStore";

export type OwnerKind = "directory" | "email" | "slack" | "teams";

/** A task owner: someone from the company directory, or an external contact we only have a handle for. */
export type TaskOwner = {
  id: string;
  label: string;
  /** Secondary line: role and email for directory people, channel for external contacts. */
  detail: string;
  kind: OwnerKind;
};

function person(label: string, role: string, email: string): TaskOwner {
  return { id: email, label, detail: `${role} · ${email}`, kind: "directory" };
}

/** Mock company directory. */
export const DIRECTORY: TaskOwner[] = [
  person("Maya Chen", "CISO", companyEmail("maya.chen")),
  person("Jordan Lee", "Privacy counsel", companyEmail("jordan.lee")),
  person("Sam Ortiz", "Compliance lead", companyEmail("sam.ortiz")),
  person("Priya Natarajan", "Head of HR", companyEmail("priya.natarajan")),
  person("Alex Kim", "Corporate secretary", companyEmail("alex.kim")),
  person("Chris Okafor", "VP, Product", companyEmail("chris.okafor")),
  person("Pete Lin", "Associate General Counsel", companyEmail("pete.lin")),
  person("Raj Patel", "Controller", companyEmail("raj.patel")),
  person("Morgan Diaz", "Investor relations", companyEmail("morgan.diaz")),
];

/** People outside the company that Cowork already knows. They get email, and never sign in. */
export const OUTSIDE_CONTACTS: TaskOwner[] = [
  {
    id: "email:dana.whitfield@whitfieldcrane.com",
    label: "Dana Whitfield",
    detail: "Outside counsel, Whitfield & Crane LLP · dana.whitfield@whitfieldcrane.com",
    kind: "email",
  },
];

/** True for an owner outside the company, whose replies Peter confirms before anything changes. */
export function isOutsideOwner(owner: TaskOwner): boolean {
  return owner.kind !== "directory";
}

/** A directory person or known outside contact by email; throws for an unknown email so bad seed data fails loudly. */
export function findPerson(email: string): TaskOwner {
  const found = [...DIRECTORY, ...OUTSIDE_CONTACTS].find((p) => p.id === email || p.id === `email:${email}`);
  if (!found) throw new Error(`No directory person with email ${email}`);
  return found;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HANDLE = /^@[\w.-]+$/;

/**
 * Typeahead options for an owner field: directory matches, plus an external
 * option when the input is an email address or an @handle (Slack or Teams).
 */
export function suggestOwners(
  input: string,
  directory: TaskOwner[] = [...DIRECTORY, ...OUTSIDE_CONTACTS],
): TaskOwner[] {
  const query = input.trim().toLowerCase();
  if (!query) return directory;

  const matches = directory.filter(
    (o) => o.label.toLowerCase().includes(query) || o.detail.toLowerCase().includes(query),
  );

  const raw = input.trim();
  if (
    EMAIL.test(raw) &&
    !directory.some((o) => o.id.toLowerCase() === query || o.id.toLowerCase() === `email:${query}`)
  ) {
    matches.push({
      id: `email:${query}`,
      label: raw,
      detail: "External email",
      kind: "email",
    });
  } else if (HANDLE.test(raw)) {
    matches.push(
      { id: `slack:${query}`, label: raw, detail: "Slack", kind: "slack" },
      {
        id: `teams:${query}`,
        label: raw,
        detail: "Microsoft Teams",
        kind: "teams",
      },
    );
  }
  return matches;
}

/** First name for named people; the handle or email for contacts we only have an address for. */
export function ownerShortName(owner: TaskOwner): string {
  return /[@.]/.test(owner.label) ? owner.label : owner.label.split(" ")[0];
}

/** A draft task nobody owns yet: Cowork doesn't know who should, so the GC adds owners in chat. */
export const UNASSIGNED_OWNER: TaskOwner = { id: "unassigned", label: "Not assigned", detail: "", kind: "directory" };

export function isUnassigned(owner: TaskOwner): boolean {
  return owner.id === UNASSIGNED_OWNER.id;
}

export type OwnerEntry = { name: string; email: string };

/** Email domains that count as inside the company: the story's, and the one confirmed in onboarding. */
export function companyDomains(): string[] {
  const confirmed = useOnboardingStore.getState().domain;
  return confirmed && confirmed !== COMPANY.domain ? [COMPANY.domain, confirmed] : [COMPANY.domain];
}

/**
 * The owner the GC typed in: the directory person when the email matches one,
 * otherwise a new contact, inside the company for one of its domains and outside
 * (email only, the GC confirms their work) for anything else.
 */
export function ownerFromEntry(entry: OwnerEntry): TaskOwner {
  const email = entry.email.trim().toLowerCase();
  const label = entry.name.trim();
  const known = [...DIRECTORY, ...OUTSIDE_CONTACTS].find((p) => p.id === email || p.id === `email:${email}`);
  if (known) return { ...known, label: label || known.label };
  if (companyDomains().some((d) => email.endsWith(`@${d}`))) return { id: email, label, detail: `${COMPANY.name} · ${email}`, kind: "directory" };
  return { id: `email:${email}`, label, detail: `Outside ${COMPANY.name} · ${email}`, kind: "email" };
}
