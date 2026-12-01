import { AtlasThemeProvider } from "@diligentcorp/atlas-react-bundle";
import { act } from "react";
import { createRoot } from "react-dom/client";

import type { A2uiSurface as Surface } from "@/chat/a2ui";

import { A2uiSurface } from "./A2uiSurface";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const surface: Surface = {
  surfaceId: "s",
  root: "root",
  components: [
    { id: "root", component: "Column", children: ["chips", "pick", "badge"] },
    { id: "chips", component: "ChoiceChips", value: { path: "/regs" }, options: ["SEC", "GDPR"] },
    { id: "pick", component: "Select", label: "What they handle", value: { path: "/h" }, options: ["Contracts", "Privacy"] },
    { id: "badge", component: "StatusIndicator", label: "Act this week", color: "error" },
  ],
  dataModel: { regs: ["SEC"], h: "" },
};

function mount(s: Surface) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => {
    root.render(
      <AtlasThemeProvider tokenMode="atlas-light">
        <A2uiSurface surface={s} messageId="m" />
      </AtlasThemeProvider>,
    );
  });
  return host;
}

test("chips show pressed state and toggle on click", () => {
  const host = mount(surface);
  const chip = (name: string) =>
    [...host.querySelectorAll<HTMLElement>("[aria-pressed]")].find((el) => el.textContent === name)!;
  expect(chip("SEC").getAttribute("aria-pressed")).toBe("true");
  expect(chip("GDPR").getAttribute("aria-pressed")).toBe("false");
  act(() => chip("GDPR").click());
  expect(chip("GDPR").getAttribute("aria-pressed")).toBe("true");
  act(() => chip("SEC").click());
  expect(chip("SEC").getAttribute("aria-pressed")).toBe("false");
});

test("select shows its options and the status indicator its label", () => {
  const host = mount(surface);
  expect(host.textContent).toContain("Act this week");
  const combo = host.querySelector<HTMLElement>('[role="combobox"]')!;
  act(() => {
    combo.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  });
  const options = [...document.querySelectorAll('[role="option"]')].map((o) => o.textContent);
  expect(options).toEqual(["Contracts", "Privacy"]);
});

test("a submitted surface renders chips read-only", () => {
  const host = mount({ ...surface, submitted: true });
  const chips = [...host.querySelectorAll<HTMLElement>("[aria-pressed]")];
  expect(chips.length).toBe(2);
  act(() => chips[1].click());
  expect(chips[1].getAttribute("aria-pressed")).toBe("false");
});
