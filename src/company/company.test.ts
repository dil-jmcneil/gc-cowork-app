import { afterEach, expect, test, vi } from "vitest";
import {
  COMPANIES,
  COMPANY_STORAGE_KEY,
  companyEmail,
  COMPANY,
  readCompanyId,
  switchCompany,
} from "@/company/company";

function fakeStorage(data: Record<string, string>) {
  return { getItem: (k: string) => (k in data ? data[k] : null) };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

test("defaults to Coursera when nothing is stored", () =>
  expect(readCompanyId(fakeStorage({}))).toBe("coursera"));
test("reads a stored company", () =>
  expect(readCompanyId(fakeStorage({ [COMPANY_STORAGE_KEY]: "vox" }))).toBe("vox"));
test.each(["acme", "", "VOX ", "{}"])("falls back to Coursera for %j", (v) =>
  expect(readCompanyId(fakeStorage({ [COMPANY_STORAGE_KEY]: v }))).toBe("coursera"));
test("falls back to Coursera when storage throws", () =>
  expect(
    readCompanyId({
      getItem: () => {
        throw new Error("blocked");
      },
    }),
  ).toBe("coursera"));
test("falls back to Coursera when reading window.localStorage throws", () => {
  const spy = vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("denied", "SecurityError");
  });
  expect(readCompanyId()).toBe("coursera");
  spy.mockRestore();
});
test("Coursera is public and Vox is private", () => {
  expect(COMPANIES.coursera).toMatchObject({ isPublic: true, ticker: "NYSE: COUR", domain: "coursera.org" });
  expect(COMPANIES.vox).toMatchObject({ isPublic: false, domain: "voxmedia.com" });
  expect(COMPANIES.vox.ticker).toBeUndefined();
});
test("possessive reads naturally", () => {
  expect(COMPANIES.coursera.possessive).toBe("Coursera's");
  expect(COMPANIES.vox.possessive).toBe("Vox Media's");
});
test("the module-load company is Coursera by default", () => expect(COMPANY.id).toBe("coursera"));
test("companyEmail uses the active domain", () =>
  expect(companyEmail("dana")).toBe("dana@coursera.org"));
test("switchCompany stores the id and reloads to the path", () => {
  const assign = vi.fn();
  vi.stubGlobal("location", { ...window.location, assign });
  switchCompany("vox", "/onboarding");
  expect(window.localStorage.getItem(COMPANY_STORAGE_KEY)).toBe("vox");
  expect(assign).toHaveBeenCalledWith("/onboarding");
});
test("switchCompany reloads to the root by default", () => {
  const assign = vi.fn();
  vi.stubGlobal("location", { ...window.location, assign });
  switchCompany("coursera");
  expect(assign).toHaveBeenCalledWith("/");
});
