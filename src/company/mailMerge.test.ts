import { afterEach, expect, test, vi } from "vitest";
import { COMPANIES, COMPANY_STORAGE_KEY, type CompanyId } from "@/company/company";

async function loadStory(id: CompanyId) {
  window.localStorage.setItem(COMPANY_STORAGE_KEY, id);
  vi.resetModules();
  const [signals, attention, store, people, files] = await Promise.all([
    import("@/signals/signals"),
    import("@/home/attentionItems"),
    import("@/workstreams/workstreamStore"),
    import("@/workstreams/people"),
    import("@/workstreams/atgFiles"),
  ]);
  return { signals, attention, store, people, files };
}

async function storyText(id: CompanyId): Promise<string> {
  const { signals, attention, store, people, files } = await loadStory(id);
  return JSON.stringify([
    signals.SIGNALS,
    attention.ATTENTION_ITEMS,
    store.SEED_WORKSTREAMS,
    people.DIRECTORY,
    people.OUTSIDE_CONTACTS,
    { ...files },
  ]);
}

afterEach(() => {
  window.localStorage.clear();
});

test.each<[CompanyId, string[]]>([
  ["coursera", ["Acme"]],
  ["vox", ["Acme", "Coursera"]],
])("%s story data has no %j", async (id, banned) => {
  const text = await storyText(id);
  for (const word of banned) expect(text).not.toMatch(new RegExp(word, "i"));
  expect(text).toContain(COMPANIES[id].name);
});

test("directory emails use the company domain", async () => {
  const { people } = await loadStory("vox");
  expect(people.DIRECTORY.length).toBeGreaterThan(0);
  for (const p of people.DIRECTORY) expect(p.id.endsWith("@voxmedia.com")).toBe(true);
});
