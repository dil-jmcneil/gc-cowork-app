import { AtlasThemeProvider } from "@diligentcorp/atlas-react-bundle";
import { StrictMode } from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, expect, test, vi } from "vitest";

import { useChatStore } from "@/chat/chatStore";
import { switchCompany } from "@/company/company";

import OnboardingPage, { ONBOARDING_CHAT_TITLE } from "./OnboardingPage";

vi.mock("@/company/company", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/company/company")>()),
  switchCompany: vi.fn(),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// jsdom has no ResizeObserver; the chat composer measures with one.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);
if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

let root: Root | undefined;
let host: HTMLElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = host = undefined;
});

function mount() {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => {
    root!.render(
      <StrictMode>
        <AtlasThemeProvider tokenMode="atlas-light">
          <MemoryRouter initialEntries={["/onboarding"]}>
            <OnboardingPage />
          </MemoryRouter>
        </AtlasThemeProvider>
      </StrictMode>,
    );
  });
  return host;
}

test("StrictMode creates one Getting started chat and one welcome", () => {
  const el = mount();
  expect(useChatStore.getState().chats.filter((c) => c.title === ONBOARDING_CHAT_TITLE)).toHaveLength(1);
  expect(el.textContent!.split("Welcome to Diligent Cowork").length - 1).toBe(1);
});

test("messages have no copy action or footer divider", () => {
  const el = mount();
  expect(el.textContent).toContain("Welcome to Diligent Cowork");
  expect(el.querySelector('[aria-label="Copy message"]')).toBeNull();
});

test("has no navigation landmark", () => {
  mount();
  expect(document.querySelector("nav, [role='navigation']")).toBeNull();
});

test("the demo menu's Public button switches to Coursera onboarding", () => {
  mount();
  act(() => document.querySelector<HTMLElement>('[aria-label="Demo settings"]')!.click());
  const button = [...document.querySelectorAll("button")].find((b) => b.textContent === "Public company (Coursera)")!;
  act(() => button.click());
  expect(switchCompany).toHaveBeenCalledWith("coursera", "/onboarding");
});
