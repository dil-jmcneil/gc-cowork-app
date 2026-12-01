import { create } from "zustand";

import type { CollaboratorRole } from "@/signals/signal";

export type Collaborator = { name: string; email: string; role: CollaboratorRole };

export type PrivateAnswers = { regions?: string; industry?: string; regulators: string[]; employees?: string };

type OnboardingState = {
  extraDomains: string[];
  collaborators: Collaborator[];
  answers: PrivateAnswers;
  setExtraDomains(d: string[]): void;
  setCollaborators(c: Collaborator[]): void;
  setAnswers(a: PrivateAnswers): void;
};

/** What onboarding learns about the company. In memory only, so a reload starts over. */
export const useOnboardingStore = create<OnboardingState>((set) => ({
  extraDomains: [],
  collaborators: [],
  answers: { regulators: [] },
  setExtraDomains: (extraDomains) => set({ extraDomains }),
  setCollaborators: (collaborators) => set({ collaborators }),
  setAnswers: (answers) => set({ answers }),
}));
