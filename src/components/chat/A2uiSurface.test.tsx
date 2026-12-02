import { AtlasThemeProvider } from "@diligentcorp/atlas-react-bundle";
import { act } from "react";
import { createRoot } from "react-dom/client";

import type { A2uiSurface as Surface } from "@/chat/a2ui";

import { A2uiSurface } from "./A2uiSurface";
import { ChatActionsContext } from "./chatActions";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const surface: Surface = {
  surfaceId: "s",
  root: "root",
  components: [
    { id: "root", component: "Column", children: ["regs", "size", "pick", "badge", "go"] },
    { id: "regs", component: "CheckBoxGroup", value: { path: "/regs" }, options: [{ label: "SEC", value: "sec" }, { label: "GDPR", value: "gdpr" }] },
    { id: "size", component: "RadioGroup", value: { path: "/size" }, options: [{ label: "Small", value: "s" }, { label: "Large", value: "l" }], required: true },
    { id: "pick", component: "Dropdown", label: "What they handle", value: { path: "/h" }, options: [{ label: "Contracts", value: "contracts" }, { label: "Privacy", value: "privacy" }] },
    { id: "badge", component: "StatusIndicator", label: "Act this week", color: "error" },
    { id: "go", component: "Button", label: "Continue", requireFields: true, action: { event: { name: "go" } } },
  ],
  dataModel: { regs: ["sec"], size: "", h: "" },
};

function mount(s: Surface) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => {
    root.render(
      <AtlasThemeProvider tokenMode="atlas-light">
        <ChatActionsContext.Provider value={{ send: () => {}, submitSurface: () => {} }}>
          <A2uiSurface surface={s} messageId="m" />
        </ChatActionsContext.Provider>
      </AtlasThemeProvider>,
    );
  });
  return host;
}

const input = (host: HTMLElement, name: string) =>
  [...host.querySelectorAll<HTMLLabelElement>("label")].find((l) => l.textContent === name)!.querySelector("input")!;

test("a CheckBoxGroup shows checkboxes that toggle, by value", () => {
  const host = mount(surface);
  expect(input(host, "SEC").type).toBe("checkbox");
  expect(input(host, "SEC").checked).toBe(true);
  expect(input(host, "GDPR").checked).toBe(false);
  act(() => input(host, "GDPR").click());
  expect(input(host, "GDPR").checked).toBe(true);
  act(() => input(host, "SEC").click());
  expect(input(host, "SEC").checked).toBe(false);
});

test("a RadioGroup shows radios and picks one", () => {
  const host = mount(surface);
  expect(input(host, "Small").type).toBe("radio");
  act(() => input(host, "Small").click());
  act(() => input(host, "Large").click());
  expect(input(host, "Small").checked).toBe(false);
  expect(input(host, "Large").checked).toBe(true);
});

test("a required RadioGroup keeps Continue disabled until something is picked", () => {
  const host = mount(surface);
  const button = () => [...host.querySelectorAll("button")].find((b) => b.textContent === "Continue")!;
  expect(button().disabled).toBe(true);
  act(() => input(host, "Small").click());
  expect(button().disabled).toBe(false);
});

test("a Dropdown shows its option labels and the status indicator its label", () => {
  const host = mount(surface);
  expect(host.textContent).toContain("Act this week");
  const combo = host.querySelector<HTMLElement>('[role="combobox"]')!;
  act(() => {
    combo.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  });
  const options = [...document.querySelectorAll('[role="option"]')].map((o) => o.textContent);
  expect(options).toEqual(["Contracts", "Privacy"]);
});

test("a submitted surface renders the checkboxes read-only", () => {
  const host = mount({ ...surface, submitted: true });
  expect(input(host, "GDPR").disabled).toBe(true);
  expect(input(host, "SEC").checked).toBe(true);
});
