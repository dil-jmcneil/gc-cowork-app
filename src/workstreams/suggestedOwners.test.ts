import { afterEach, expect, test } from "vitest";

import { useOnboardingStore, type Collaborator } from "@/onboarding/onboardingStore";
import { SIGNALS } from "@/signals/signals";
import { hasPlan } from "@/signals/signal";

import { ownerFromEntry } from "./people";
import { suggestedOwners, validCollaborators } from "./suggestedOwners";

const eu = SIGNALS.find((s) => s.id === "eu-ai-act-marking")!;
if (!hasPlan(eu)) throw new Error("EU signal needs a plan");

const product: Collaborator = { name: "Ana Ruiz", email: "ana@vox.com", role: "Product" };

afterEach(() => useOnboardingStore.setState({ domain: undefined, collaborators: [], answers: { regulators: [] } }));

test("a matching collaborator is suggested for the task", () => {
  const owners = suggestedOwners(eu, [product]);
  const template = eu.plan.tasks.find((t) => t.role === "Product")!;
  expect(owners[`${eu.id}-${template.id}`]).toEqual(ownerFromEntry(product));
});

test("unmatched tasks fall back to the demo cast", () => {
  const owners = suggestedOwners(eu, [product]);
  const template = eu.plan.tasks.find((t) => t.role === "Privacy")!;
  expect(owners[`${eu.id}-${template.id}`].id).toBe(template.ownerEmail);
});

test("the first collaborator with a role wins", () => {
  const second = { ...product, name: "Bo Li", email: "bo@vox.com" };
  const template = eu.plan.tasks.find((t) => t.role === "Product")!;
  expect(suggestedOwners(eu, [product, second])[`${eu.id}-${template.id}`].label).toBe("Ana Ruiz");
});

test.each([{ name: "Ana" }, { name: "Ana", email: "nope", role: "Product" }, { name: " ", email: "a@b.co", role: "Product" }] as Partial<Collaborator>[])(
  "drops an incomplete row %j",
  (row) => expect(validCollaborators([row])).toEqual([]),
);

test("a complete row is kept", () => {
  expect(validCollaborators([{ ...product, name: " Ana Ruiz " }])).toHaveLength(1);
});

test("the domain confirmed in onboarding counts as inside the company", () => {
  useOnboardingStore.getState().setDomain("vox.com");
  expect(ownerFromEntry({ name: "Ana Ruiz", email: "ana@vox.com" }).kind).toBe("directory");
});
