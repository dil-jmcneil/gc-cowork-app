import { getPath, missingRequired, resolveContext, setPath, toggleOption, type A2uiSurface } from "./a2ui";

const surface: A2uiSurface = {
  surfaceId: "s",
  root: "root",
  components: [
    { id: "root", component: "Column", children: ["name", "email", "submit"] },
    { id: "name", component: "TextField", label: "Name", value: { path: "/people/0/name" }, required: true },
    {
      id: "email",
      component: "TextField",
      label: "Email",
      value: { path: "/people/0/email" },
      required: true,
      validationRegexp: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$",
    },
    {
      id: "submit",
      component: "Button",
      label: "Save",
      action: { event: { name: "save", context: { people: { path: "/people" } } } },
    },
  ],
  dataModel: { people: [{ name: "", email: "" }] },
};

test("paths read and write the data model without mutating it", () => {
  const next = setPath(surface.dataModel, "/people/0/name", "Dana");
  expect(getPath(next, "/people/0/name")).toBe("Dana");
  expect(getPath(surface.dataModel, "/people/0/name")).toBe("");
});

test("a required field that's blank or fails its pattern is missing", () => {
  expect(missingRequired(surface, surface.dataModel)).toEqual(["name", "email"]);
  let data = setPath(surface.dataModel, "/people/0/name", "Dana");
  data = setPath(data, "/people/0/email", "dana@");
  expect(missingRequired(surface, data)).toEqual(["email"]);
  data = setPath(data, "/people/0/email", "dana@whitfieldcrane.com");
  expect(missingRequired(surface, data)).toEqual([]);
});

test("an action's context resolves its path bindings", () => {
  const data = setPath(surface.dataModel, "/people/0/name", "Dana");
  expect(resolveContext({ people: { path: "/people" }, kind: "owners" }, data)).toEqual({
    people: [{ name: "Dana", email: "" }],
    kind: "owners",
  });
});

describe("catalog additions", () => {
  test("toggling a chip twice clears it", () => {
    const once = toggleOption([], "SEC");
    expect(once).toEqual(["SEC"]);
    const data = setPath({ regs: [] as string[] }, "/regs", once);
    expect(getPath(data, "/regs")).toEqual(["SEC"]);
    expect(toggleOption(once, "SEC")).toEqual([]);
    expect(toggleOption(["SEC"], "GDPR")).toEqual(["SEC", "GDPR"]);
  });

  test("a required Dropdown with no value is missing", () => {
    const withSelect: A2uiSurface = {
      surfaceId: "s",
      root: "root",
      components: [
        { id: "root", component: "Column", children: ["pick"] },
        { id: "pick", component: "Dropdown", label: "Handles", value: { path: "/h" }, options: [{ label: "A", value: "a" }, { label: "B", value: "b" }], required: true },
      ],
      dataModel: { h: "" },
    };
    expect(missingRequired(withSelect, withSelect.dataModel)).toEqual(["pick"]);
    expect(missingRequired(withSelect, { h: "a" })).toEqual([]);
  });
});
