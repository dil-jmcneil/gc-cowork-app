import { create } from "zustand";

import type { CollaboratorRole } from "@/signals/signal";

export type Collaborator = { name: string; email: string; role: CollaboratorRole };

export type PrivateAnswers = { regions?: string; industry?: string; regulators: string[]; employees?: string };

type OnboardingState = {
  /** The email domain the GC confirmed or entered. */
  domain?: string;
  collaborators: Collaborator[];
  answers: PrivateAnswers;
  setDomain(d: string): void;
  setCollaborators(c: Collaborator[]): void;
  setAnswers(a: PrivateAnswers): void;
};

/** What onboarding learns about the company. In memory only, so a reload starts over. */
export const useOnboardingStore = create<OnboardingState>((set) => ({
  domain: undefined,
  collaborators: [],
  answers: { regulators: [] },
  setDomain: (domain) => set({ domain }),
  setCollaborators: (collaborators) => set({ collaborators }),
  setAnswers: (answers) => set({ answers }),
}));
