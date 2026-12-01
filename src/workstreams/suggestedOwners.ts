import type { Collaborator } from "@/onboarding/onboardingStore";
import type { PlannedSignal } from "@/signals/signal";

import { EMAIL_PATTERN } from "./ownerForm";
import { findPerson, ownerFromEntry, type TaskOwner } from "./people";

const EMAIL = new RegExp(EMAIL_PATTERN);

/** Rows with a name, a valid email and a role; anything else is dropped. */
export function validCollaborators(rows: Partial<Collaborator>[]): Collaborator[] {
  return rows.flatMap((r) => {
    const name = r.name?.trim();
    const email = r.email?.trim();
    return name && email && EMAIL.test(email) && r.role ? [{ name, email, role: r.role }] : [];
  });
}

/**
 * Who the owner form pre-fills for each draft task: the first collaborator with
 * the task's role, otherwise the demo cast. Suggestions only; nothing is assigned.
 */
export function suggestedOwners(signal: PlannedSignal, collaborators: Collaborator[]): Record<string, TaskOwner> {
  return Object.fromEntries(
    signal.plan.tasks.map((template) => {
      const match = template.role ? collaborators.find((c) => c.role === template.role) : undefined;
      return [`${signal.id}-${template.id}`, match ? ownerFromEntry(match) : findPerson(template.ownerEmail)];
    }),
  );
}
