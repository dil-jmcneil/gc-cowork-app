# Onboarding and Coursera / EU AI Act Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the demo from Acme to a switchable company (Coursera by default, Vox Media for the private path). Make the EU AI Act the new signal, told as deeply as ATG. Add a full-page onboarding chat, entered from the demo menu, that ends on that signal.

**Architecture:**
- The active company is read **once, at module load**, from `localStorage`. Story data stays as plain module constants but is written as template strings over `COMPANY`.
- The demo menu switches company by writing `localStorage` and doing a full page load (`location.assign`). That reload also resets every in-memory store (workstreams, attention, chats), which is exactly what the spec's "reset to populated defaults" needs, with no reset plumbing.
- Onboarding is a pure step machine (`src/onboarding/onboardingScript.ts`) that turns A2UI surface events into canned replies. A full-page route outside the app shell renders it with the existing `PrototypeChatThread`.

**Tech Stack:** React 19, TypeScript, Vite, MUI with the Atlas React bundle, zustand, react-router, vitest with jsdom.

**Spec:** `docs/superpowers/specs/2026-12-01-onboarding-design.md`

## Global Constraints

- Atlas components and tokens. The SPACE scale: pair 4, item 8, group 12, block 16, section 24 (`@/lib/layout`).
- Copy: Title Case for card headers; sentence case for buttons and body; smart-brevity skill for every Cowork line; text 12–18px.
- No AI sparkle styling, no pink or purple Ai* icons, no "AI-generated" labels on Cowork's own content.
- Type check with `npx tsc -b`. Test with `npx vitest run`. **Never run prettier** (it's not in the project).
- File names under 40 characters.
- The 231 existing tests stay green at the end of every task. When a test asserts old story text ("Acme", ATG as the new signal), update the assertion to the new story; never delete coverage.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Commit after each task. Don't push.
- Real company names only, with no logos or trademarks: use a generated monogram tile.

## Review Focus

1. **Bad or stale `localStorage` company value** (`"acme"`, `""`, garbage). The app must load as Coursera, not crash. Owned by Task 1.
2. **Mail-merge leaks.** With Vox active, no string in the signals, attention items, seeded workstreams, people or files may contain "Acme" or "Coursera". With Coursera active, none may contain "Acme". Owned by Task 2.
3. **The onboarding page mounting twice** (React StrictMode) or a reload on `/onboarding`. Either way there must be exactly one "Getting started" chat, with the welcome shown once. Owned by Task 9.
4. **Skipping everything on the private path,** including the question offer, every question, the domains and the collaborators. The flow must still reach the signal card, and the play-back must say Cowork matched on less information. Owned by Task 8.
5. **Collaborator rows half filled in** (a name with no email, a bad email, a blank role). Those rows are ignored, never assigned. A collaborator at an extra domain from step 3 is an inside owner. Owned by Tasks 6 and 8.

---

### Task 1: Active company module

**Files:**
- Create: `src/company/company.ts`, `src/company/company.test.ts`, `public/company-coursera.svg`, `public/company-vox.svg`
- Modify: `src/App.tsx:77-78` (`orgName`, `logo`)

**Interfaces:**
- Produces:
  - `type CompanyId = "coursera" | "vox"`
  - `type Company = { id: CompanyId; name: string; possessive: string; legalName: string; isPublic: boolean; ticker?: string; hq: string; sector: string; products: string[]; domain: string; logo: string; ai: { role: "provider" | "deployer"; article: string; use: string } }`
  - `COMPANIES: Record<CompanyId, Company>`
  - `COMPANY_STORAGE_KEY = "gc-cowork-company"`
  - `readCompanyId(storage?: Pick<Storage, "getItem">): CompanyId`
  - `COMPANY: Company` (the module-load constant)
  - `switchCompany(id: CompanyId, path?: string): void` writes the key, then calls `window.location.assign(path ?? "/")`
  - `companyEmail(local: string): string`, which returns `${local}@${COMPANY.domain}`

- [ ] **Step 1: Verify the company facts.** Use WebSearch (standard mode) to check each row marked *(verify)* in the spec's company table: Coursera's HQ address, ticker and products; Vox Media's legal entity name, HQ city and brands. Use what you find. Also write `ai.use`, one plain sentence per company, from public facts. Coursera: AI course translation and dubbing, plus its AI learning assistant; role `"provider"`, article `"Article 50(2)"`. Vox: AI-assisted text published to inform the public; role `"deployer"`, article `"Article 50(4)"`.
- [ ] **Step 2: Write the failing tests** in `src/company/company.test.ts`:
  ```ts
  test("defaults to Coursera when nothing is stored", () => expect(readCompanyId(fakeStorage({}))).toBe("coursera"));
  test("reads a stored company", () => expect(readCompanyId(fakeStorage({ [COMPANY_STORAGE_KEY]: "vox" }))).toBe("vox"));
  test.each(["acme", "", "VOX ", "{}"])("falls back to Coursera for %j", (v) =>
    expect(readCompanyId(fakeStorage({ [COMPANY_STORAGE_KEY]: v }))).toBe("coursera"));
  test("Coursera is public and Vox is private", () => {
    expect(COMPANIES.coursera).toMatchObject({ isPublic: true, ticker: "NYSE: COUR", domain: "coursera.org" });
    expect(COMPANIES.vox).toMatchObject({ isPublic: false, domain: "voxmedia.com" });
    expect(COMPANIES.vox.ticker).toBeUndefined();
  });
  test("possessive reads naturally", () => expect(COMPANIES.coursera.possessive).toBe("Coursera's"));
  test("switchCompany stores the id and reloads to the path", () => { /* spy on location.assign; expect key "vox" and assign("/onboarding") */ });
  ```
- [ ] **Step 3: Run the tests.** Run `npx vitest run src/company`. Expected: FAIL (module not found).
- [ ] **Step 4: Implement `src/company/company.ts`.** `readCompanyId` wraps storage access in try/catch and accepts only exact keys of `COMPANIES`. Each logo is a 32×32 SVG tile: the company initial on an Atlas-neutral fill. In `App.tsx`, use `COMPANY.legalName` for `orgName` and `COMPANY.logo` for `logo`.
- [ ] **Step 5: Run the tests and the type check.** Run `npx vitest run && npx tsc -b`. Expected: all tests pass and the type check is clean.
- [ ] **Step 6: Commit** with the message "Active company module: Coursera by default, Vox Media for the private path".

### Task 2: Mail-merge the story data

**Files:**
- Modify: every non-test file that `grep -rn "Acme\|acme" src` lists: `src/signals/signals.ts`, `src/signals/euAiAct.ts`, `src/signals/signal.ts` (comments only), `src/home/attentionItems.ts`, `src/home/attentionRows.ts`, `src/chat/scenarios/signalsScenario.ts`, `src/workstreams/{people,atgStory,atgFiles,euAiActWorkstream,workstreamChat}.ts`, `src/components/home/NewSignalCard.tsx`, `src/pages/WorkstreamPage.tsx`, and the tests that assert those strings
- Create: `src/company/mailMerge.test.ts`

**Interfaces:**
- Consumes: `COMPANY` and `companyEmail` from Task 1
- Produces:
  - `people.ts`: `COMPANY_DOMAIN` is removed. It's replaced by `companyDomains(): string[]`, which returns `[COMPANY.domain]` for now; Task 6 extends it. `DIRECTORY` emails use `companyEmail(...)`.

- [ ] **Step 1: Write the failing leak test** in `src/company/mailMerge.test.ts`. It runs once per company: set `localStorage[COMPANY_STORAGE_KEY]`, call `vi.resetModules()`, then dynamically import `@/signals/signals`, `@/home/attentionItems`, `@/workstreams/workstreamStore` (for `SEED_WORKSTREAMS`), `@/workstreams/people` and `@/workstreams/atgFiles`. `JSON.stringify` the exports.
  ```ts
  test.each([["coursera", ["Acme"]], ["vox", ["Acme", "Coursera"]]])("%s story data has no %j", async (id, banned) => {
    const text = await storyText(id);
    for (const word of banned) expect(text).not.toMatch(new RegExp(word, "i"));
    expect(text).toContain(COMPANIES[id].name);
  });
  test("directory emails use the company domain", async () => {
    // with "vox": every DIRECTORY id ends with "@voxmedia.com"
  });
  ```
- [ ] **Step 2: Run the test.** Run `npx vitest run src/company/mailMerge.test.ts`. Expected: FAIL, with "Acme" found.
- [ ] **Step 3: Replace every company reference.**
  - "Acme's" becomes `${COMPANY.possessive}`, "Acme" becomes `${COMPANY.name}`, and "Acme Co., Inc." becomes `${COMPANY.legalName}`.
  - Literal `@acme.com` emails go through `companyEmail()`.
  - `ownerFromEntry`'s inside check tests `companyDomains().some(d => email.endsWith("@" + d))`. Its `detail` reads `${COMPANY.name} · email` or `Outside ${COMPANY.name} · email`.
  - **Re-date ATG** for a company founded in 2012: "hasn't changed since 2008" becomes "hasn't changed since its 2021 IPO", and "Acme's 2008 nomination bylaw" becomes "`${COMPANY.possessive}` 2021 nomination bylaw".
  - Update test assertions that quote the old strings so they build the expected text from `COMPANY`.
- [ ] **Step 4: Run the tests and the type check.** Run `npx vitest run && npx tsc -b`. Expected: all tests pass, including the leak test for both companies.
- [ ] **Step 5: Commit** with the message "Mail-merge the company name through story data".

### Task 3: The EU AI Act signal: relative dates, company relevance, a fuller plan

**Files:**
- Modify: `src/signals/euAiAct.ts`, `src/signals/signal.ts` (`TaskTemplate.role`)
- Create: `src/company/demoClock.ts`, `src/signals/euAiAct.test.ts`

**Interfaces:**
- Consumes: `Company` from Task 1
- Produces:
  - `demoClock.ts`: `demoToday(now?: Date): Date` returns UTC midnight of `now`. `daysFrom(day: Date, n: number): string` returns an ISO `yyyy-mm-dd` string.
  - `signal.ts`: `type CollaboratorRole = "Privacy" | "Product" | "Engineering" | "Board and governance" | "Finance" | "Other"`, plus an optional `TaskTemplate.role?: CollaboratorRole`.
  - `euAiAct.ts`: `euAiActSignal(company: Company, today: Date): PlannedSignal` and `EU_AI_ACT = euAiActSignal(COMPANY, demoToday())`.
  - EU task ids are `role`, `marking` and `detect`. The old `provider` id is renamed to `role`, so draft task ids are `${EU_AI_ACT.id}-role` and so on, and Task 5 matches on those.
  - Fixed offsets from `today`: `issuedDate` is −1, the marking deadline is +14, task `role` is due +4, `marking` +11, `detect` +14.

- [ ] **Step 1: Write the failing tests** in `src/signals/euAiAct.test.ts`, pinned to `TODAY = new Date("2026-12-01T09:00:00Z")`:
  ```ts
  test("the deadline is 14 days out, so the card reads Act within 2 weeks", () => {
    const s = euAiActSignal(COMPANIES.coursera, TODAY);
    expect(s.deadlines[0].date).toBe("2026-12-15");
    expect(signalPriority(s.deadlines.map((d) => d.date), TODAY).label).toBe("Act within 2 weeks");
  });
  test("every task is due between today and the deadline", () => { /* each due in ["2026-12-01","2026-12-15"] */ });
  test("tasks run role → marking → detect, with roles", () => {
    expect(plan.tasks.map((t) => [t.id, t.waitingOn, t.role])).toEqual([
      ["role", undefined, "Product"], ["marking", "role", "Engineering"], ["detect", "marking", "Privacy"]]);
  });
  test("the first task asks for the company's role under the Act", () =>
    expect(euAiActSignal(COMPANIES.vox, TODAY).plan.tasks[0].description).toBe("Work out Vox Media's role under the AI Act: provider, deployer or both"));
  test("relevance cites the company's own article", () => {
    expect(JSON.stringify(euAiActSignal(COMPANIES.coursera, TODAY))).toContain("Article 50(2)");
    expect(JSON.stringify(euAiActSignal(COMPANIES.vox, TODAY))).toContain("Article 50(4)");
  });
  test("dates in copy are formatted, never hard-coded", () =>
    expect(JSON.stringify(euAiActSignal(COMPANIES.coursera, TODAY))).not.toMatch(/Dec 2\b|2026-12-02/));
  test("has tailored rules, not only the shared four", () => expect(plan.rules.length).toBeGreaterThanOrEqual(6));
  ```
- [ ] **Step 2: Run the tests.** Run `npx vitest run src/signals/euAiAct.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `euAiActSignal`.**
  - The summary, `reasonsRelevant`, brief and approach are written from `company.ai.use` and `company.ai.article`. Write every date in copy with `formatShortDate`.
  - Later tasks are worded to cover both roles ("Mark or label {Company}'s AI-generated content").
  - Set `status: "New"`.
  - Rules: move the four shared rules (`follow-up`, `more-time`, `wrong-owner`, `stuck`) out of `ATG_RULING`'s list into a new `src/signals/sharedRules.ts` (`SHARED_RULES: PlanRule[]`). ATG, the EU signal and `pastWorkstreams.ts` all import from there. Importing `ATG_RULING` from `euAiAct.ts` would create an import cycle with `signals.ts`. Add at least these tailored ones, in ATG's rule shape:
    - `vendor-provider`: a vendor built the tool, so Cowork asks the vendor for its marking plan.
    - `cant-ship`: marking can't ship by the deadline, so Cowork tells Peter at once with the gap.
    - `team-pushback`: a product team disputes scope, so Cowork brings Peter in.
    - `detect-fails`: detection fails, so the marking task reopens.
  - Write all copy with the smart-brevity skill.
- [ ] **Step 4: Run the tests and the type check.** Run `npx vitest run && npx tsc -b`. Expected: all tests pass. Fix existing tests that pinned EU dates or text so they use `euAiActSignal(..., TODAY)`.
- [ ] **Step 5: Commit** with the message "EU AI Act signal: dates relative to today, company-specific relevance, tailored rules".

### Task 4: Swap roles: EU is the new signal, ATG is under way

**Files:**
- Create: `src/workstreams/atgWorkstream.ts`
- Delete: `src/workstreams/euAiActWorkstream.ts` (move Chris's provider reply text to Task 5's story)
- Modify: `src/workstreams/workstreamStore.ts:28` (`SEED_WORKSTREAMS`), `src/home/attentionItems.ts` (order and copy), `src/signals/signals.ts:445` (`SIGNALS` order and the EU import), `src/workstreams/pastWorkstreams.test.ts`, and other tests that name `EU_AI_ACT_WORKSTREAM`
- Test: `src/workstreams/workstreamStore.test.ts`, `src/home/attentionRows.test.ts`

**Interfaces:**
- Consumes: `draftWorkstreamFromSignal`, `progressAtgWorkstream`, `assignmentEmail`
- Produces:
  - `ATG_WORKSTREAM: Workstream`, with id `"atg-v-lane-workstream"`. It's built as `progressAtgWorkstream` over a draft of `ATG_RULING` with suggested owners, assignment emails at `STARTED_AT`, and `plan.status: "accepted"`.
  - `SEED_WORKSTREAMS = [ATG_WORKSTREAM, ...PAST_WORKSTREAMS]`

- [ ] **Step 1: Write the failing tests.**
  ```ts
  test("the EU AI Act is the only new signal on load", () =>
    expect(newSignals(ATTENTION_ITEMS, SEED_WORKSTREAMS, TODAY).map((s) => s.id)).toEqual([EU_AI_ACT.id]));
  test("ATG loads as a started workstream with a task waiting on Peter", () => {
    const atg = SEED_WORKSTREAMS.find((w) => w.sourceSignalId === ATG_RULING.id)!;
    expect(atg.plan.status).toBe("accepted");
    expect(atg.plan.tasks.some((t) => t.awaitingReview)).toBe(true);
  });
  test("Your Focus still has rows", () => expect(focusRows(ATTENTION_ITEMS, SEED_WORKSTREAMS, TODAY).length).toBeGreaterThan(0));
  test("the EU card is the newest signal", () => expect(signalTableRows(...)[0].id).toBe(EU_AI_ACT.id));
  ```
- [ ] **Step 2: Run the tests.** Run `npx vitest run src/workstreams src/home`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Build `ATG_WORKSTREAM` as described.
  - Make the EU attention item first, with `receivedAt: "Today 6:40 am"` and its `brief`/`whySurfaced` from `COMPANY`.
  - Give the ATG item an earlier `receivedAt` ("Oct 27").
  - If ATG's seeded tasks show as overdue on today's date, that's acceptable. Don't re-date ATG.
- [ ] **Step 4: Run the tests and the type check.** Run `npx vitest run && npx tsc -b`. Expected: all tests pass.
- [ ] **Step 5: Check in the browser.** Run `preview_start "gc-cowork-app"` and log in (`localStorage gc-cowork-authenticated=true`). Home should show the EU New Signal card with "Act within 2 weeks", and Your Focus should show the ATG tasks. If the page is blank with "tokens undefined", stop the server, `rm -rf node_modules/.vite` and restart.
- [ ] **Step 6: Commit** with the message "EU AI Act is the new signal; ATG loads as the workstream under way".

### Task 5: EU AI Act scripted story and documents

**Files:**
- Create: `src/workstreams/euStory.ts`, `src/workstreams/euFiles.ts`, `src/workstreams/euStory.test.ts`
- Modify: `src/workstreams/workstreamStore.ts` (`createWorkstream`, `confirmTaskDone`)

**Interfaces:**
- Consumes: `EU_AI_ACT`, `threadMessages` helpers, `fileAdded`
- Produces:
  - `isEuWorkstream(w: Pick<Workstream, "sourceSignalId">): boolean`
  - `progressEuWorkstream(w: Workstream, now: Date): Workstream`. On start, the `role` task's owner replies (at `now`) with the company-specific provider or deployer answer, and the task is set `awaitingReview: true` with a `reviewPrompt`. The other tasks get "starts once…" status summaries.
  - `afterEuTaskConfirmed(w: Workstream, taskId: string, sentAt: string): Workstream`
    - Confirming `role` moves `marking` to In progress, with the owner's reply and the file `EU_MARKING_FILE`.
    - Confirming `marking` gives `detect` the owner's "test passed" reply and sets `awaitingReview`.
  - `euFiles.ts`: `EU_ROLE_FILE = "AI Act role analysis.pdf"` with its `EU_ROLE_BODY`, and `EU_MARKING_FILE = "AI marking approach.docx"` with its `EU_MARKING_BODY`. Both are written from `COMPANY`.

- [ ] **Step 1: Write the failing tests** in `euStory.test.ts`:
  - Starting the EU workstream leaves `role` awaiting review, with a reply from the owner of the `role` task. That's whoever was assigned, not hard-coded Chris.
  - Confirming `role` puts `marking` In progress, with `EU_MARKING_FILE` in its history.
  - Confirming `marking` leaves `detect` awaiting review.
  - No history entry's `sentAt` is later than `now`.
  - The ATG story is untouched: `progressAtgWorkstream` output is identical before and after.
- [ ] **Step 2: Run the tests.** Run `npx vitest run src/workstreams/euStory.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement the story.** Wire it into the store next to the ATG branch:
  - `createWorkstream`: `isEuWorkstream(base) ? progressEuWorkstream(base, new Date()) : ...`
  - `confirmTaskDone`: chain `afterEuTaskConfirmed` the same way `afterAtgTaskConfirmed` is chained.
  - Replies quote `ownerShortName(task.delegate)`.
  - Use the smart-brevity skill for status summaries.
- [ ] **Step 4: Run the tests and the type check.** Run `npx vitest run && npx tsc -b`. Expected: all tests pass.
- [ ] **Step 5: Commit** with the message "EU AI Act story: scripted replies, review steps and documents".

### Task 6: Collaborators as suggested owners, extra domains inside the company

**Files:**
- Create: `src/onboarding/onboardingStore.ts`, `src/workstreams/suggestedOwners.ts`, `src/workstreams/suggestedOwners.test.ts`
- Modify: `src/workstreams/people.ts` (`companyDomains`), `src/signals/signals.ts` (ATG task `role`s), `src/pages/WorkstreamPage.tsx:287-290` (`demoOwners`)

**Interfaces:**
- Consumes: `CollaboratorRole`, `TaskTemplate.role`, `ownerFromEntry`, `findPerson`
- Produces:
  - `type Collaborator = { name: string; email: string; role: CollaboratorRole }`
  - `useOnboardingStore`, a zustand store, in memory only:
    - `{ extraDomains: string[]; collaborators: Collaborator[]; answers: PrivateAnswers; setExtraDomains(d: string[]): void; setCollaborators(c: Collaborator[]): void; setAnswers(a: PrivateAnswers): void }`
    - `type PrivateAnswers = { regions?: string; industry?: string; regulators: string[]; employees?: string }`
  - `companyDomains()` returns `[COMPANY.domain, ...useOnboardingStore.getState().extraDomains]`
  - `validCollaborators(rows: Partial<Collaborator>[]): Collaborator[]` keeps only rows with a trimmed name, an email matching `EMAIL_PATTERN` and a role
  - `suggestedOwners(signal: PlannedSignal, collaborators: Collaborator[]): Record<string, TaskOwner>`, keyed by draft task id (`${signal.id}-${template.id}`). It uses the first collaborator whose role matches the template's `role`, through `ownerFromEntry`, otherwise `findPerson(template.ownerEmail)`.
  - ATG roles: `counsel` is Other, and `prepare`, `adopt` and `watch` are Board and governance.

- [ ] **Step 1: Write the failing tests:**
  ```ts
  test("a matching collaborator is suggested for the task", ...)       // Product collaborator → EU role task
  test("unmatched tasks fall back to the demo cast", ...)                 // detect → findPerson(template.ownerEmail)
  test("the first collaborator with a role wins", ...)
  test.each([{ name: "Ana" }, { name: "Ana", email: "nope", role: "Product" }, { name: " ", email: "a@b.co", role: "Product" }])(
    "drops an incomplete row %j", (row) => expect(validCollaborators([row])).toEqual([]));
  test("an extra domain counts as inside the company", () => {
    useOnboardingStore.getState().setExtraDomains(["vox.com"]);
    expect(ownerFromEntry({ name: "Ana Ruiz", email: "ana@vox.com" }).kind).toBe("directory");
  });
  ```
- [ ] **Step 2: Run the tests.** Run `npx vitest run src/workstreams/suggestedOwners.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** In `WorkstreamPage`, `demoOwners` becomes `suggestedOwners(signal, useOnboardingStore(s => s.collaborators))`. The draft still opens unassigned; only the form's prefill changes.
- [ ] **Step 4: Run the tests and the type check.** Run `npx vitest run && npx tsc -b`. Expected: all tests pass.
- [ ] **Step 5: Commit** with the message "Collaborators pre-fill the owner form by role; extra domains are inside the company".

### Task 7: A2UI catalog additions

**Files:**
- Modify: `src/chat/a2ui.ts` (the `A2uiComponent` union, `missingRequired`), `src/components/chat/A2uiSurface.tsx`
- Test: `src/chat/a2ui.test.ts`, plus a render test `src/components/chat/A2uiSurface.test.tsx`

**Interfaces:**
- Produces three new components:
  - `{ id; component: "ChoiceChips"; value: A2uiBinding; options: string[] }` is multi-select. The bound value is a `string[]`. Clicking a chip toggles it, and it renders as Atlas/MUI `Chip`s with a selected state.
  - `{ id; component: "Select"; label: string; value: A2uiBinding; options: string[]; required?: boolean }` renders as a MUI `TextField select`.
  - `{ id; component: "StatusIndicator"; label: string; color: "error" | "warning" | "success" | "subtle" | "information" }` renders as `presets.StatusIndicatorPresets.components.StatusIndicator`.
  - Every `Button` action context may carry literal strings, which `resolveContext` already supports. Single-choice questions are rows of outlined Buttons, so they need no new component.

- [ ] **Step 1: Write the failing tests:**
  - Toggling a chip twice clears it: `setPath` on a `string[]`.
  - A required `Select` with no value is listed in `missingRequired`.
  - The render test checks that ChoiceChips shows `aria-pressed` on selected chips, that Select shows its options, and that StatusIndicator shows its label.
- [ ] **Step 2: Run the tests.** Run `npx vitest run src/chat src/components/chat`. Expected: FAIL.
- [ ] **Step 3: Implement** the three cases in `A2uiSurface.tsx`'s switch. A submitted surface renders them read-only.
- [ ] **Step 4: Run the tests and the type check.** Run `npx vitest run && npx tsc -b`. Expected: all tests pass.
- [ ] **Step 5: Commit** with the message "A2UI: choice chips, select and status indicator".

### Task 8: Onboarding script

**Files:**
- Create: `src/onboarding/onboardingScript.ts`, `src/onboarding/onboardingCards.ts` (surface builders), `src/onboarding/onboardingScript.test.ts`

**Interfaces:**
- Consumes: `COMPANY`, `EU_AI_ACT`, `signalPriority`, `useOnboardingStore`, `validCollaborators`, and the A2UI components from Task 7
- Produces:
  - `ONBOARDING_EVENTS`, a const set of event names: `confirm_company`, `not_quite`, `pick_match`, `answer_questions`, `skip_questions`, `answer` (context `{ question: "1".."4", value }`), `skip_question`, `confirm_regulators`, `confirm_domains`, `save_collaborators`, `skip_collaborators`, `create_workstream`, `not_now`
  - `welcomeParts(company: Company): CannedReply[]`, the three welcome messages. The last carries the step-2 card, for either path.
  - `onboardingStep(event: A2uiActionEvent, now: Date): { userText: string; reply?: CannedReply; navigate?: string }`. It's a pure step machine that reads and writes `useOnboardingStore`.
  - Card builders: `companyCard(c)`, `questionOffer(c)`, `questionCard(n: 1|2|3|4, c, answers)`, `domainCard(c)`, `collaboratorCard()` (three blank rows of Name, Email and a Select for "What they handle"), `signalCard(signal, now)`

**Pinned behavior:**
- **Public path:** `confirm_company` leads to the domain card. `not_quite` gives "What's the right name?" plus three close-match buttons ("Coursera, Inc.", "Coursera Global Ltd", "Coursera Ventures"), and `pick_match` then leads to the domain card.
- **Private path:** `answer_questions` leads to question 1. Each `answer` or `skip_question` leads to the next question. After question 4, a one-line play-back of the answers is followed by the domain card. `skip_questions` goes straight to the domain card.
- **Questions 1, 2 and 4:** single choice. Each option is an outlined Button firing `answer`.
  - Question 1: US only / US and EU / US, EU and UK / Global
  - Question 2: Media and publishing / Software / Financial services / Education / Other
  - Question 4: Under 250 / 250–1,000 / 1,000+
- **Question 3's chips:** these come from the answers to questions 1 and 2.
  - Media and publishing with the EU in question 1: FTC, FCC, European Commission, Ofcom, State attorneys general, Not sure.
  - Otherwise: FTC, SEC, State attorneys general, plus European Commission whenever question 1 includes the EU or Global, plus Not sure.
- **Play-back when nothing was answered:** "No problem. I'll match on less information, so some signals may be broader than you need."
- **`confirm_domains`** stores the extra domains (trimmed, lower-case, with "@" removed), then leads to the collaborator card.
- **Collaborators:** `save_collaborators` stores `validCollaborators(rows)` and `skip_collaborators` stores none. Either way, the scan text follows ("Checking {Company} against this year's rulings and regulations…" / "Found 1 that needs your attention."), then `signalCard`.
- **`signalCard`:** header Text "New Signal · Regulatory Change · European Union", then `StatusIndicator` with `signalPriority(...)` label and color, then the title, then the brief, then the **Create workstream** and **Not now** buttons.
- **Hand-off:** `create_workstream` returns `navigate: draftWorkstreamHref(EU_AI_ACT.id)`, and `not_now` returns `navigate: "/"`.

- [ ] **Step 1: Write the failing tests**, one walk per path:
  - Public happy path, event by event: assert each reply carries the expected next card's `surfaceId` prefix (`company-`, `domains-`, `collaborators-`, `signal-`), and that `create_workstream` navigates to the draft.
  - Private happy path through all four questions. Question 3's options include "European Commission", and the play-back names the answers.
  - Private path with every question skipped: the play-back is the "less information" line and the flow still reaches `signal-`.
  - `not_quite`, then `pick_match`, reaches `domains-`.
  - Domains `[" @Vox.com "]` are stored as `["vox.com"]`.
  - `save_collaborators` with one valid row and one half-filled row stores one collaborator.
  - `not_now` navigates to `/`.
  - With Vox active (`vi.resetModules` plus storage), every reply text contains "Vox Media" where the company is named and never "Coursera".
- [ ] **Step 2: Run the tests.** Run `npx vitest run src/onboarding`. Expected: FAIL.
- [ ] **Step 3: Implement** the script and the cards. Write the copy with the smart-brevity skill. The welcome follows the spec's three lines.
- [ ] **Step 4: Run the tests and the type check.** Run `npx vitest run && npx tsc -b`. Expected: all tests pass.
- [ ] **Step 5: Commit** with the message "Onboarding script: public and private paths to the first signal".

### Task 9: Onboarding page, route and demo menu

**Files:**
- Create: `src/pages/OnboardingPage.tsx`, `src/pages/OnboardingPage.test.tsx`
- Modify: `src/App.tsx` (an `onboarding` route **outside** `<Shell />` but inside `LoginGate`), `src/components/demo/DemoSettingsDialog.tsx` (the Onboarding section), `AGENTS.md` (document onboarding, the company module and the new main story)

**Interfaces:**
- Consumes: `welcomeParts`, `onboardingStep`, `switchCompany`, `useChatStore`, `useChatMessagesStore`, `PrototypeChatThread`
- Produces:
  - `ONBOARDING_CHAT_TITLE = "Getting started"`
  - The page is full height, with no `AppLayout` or side nav, and a `DemoSettingsFab`.
  - On mount, it reuses an existing chat titled `ONBOARDING_CHAT_TITLE` or creates one. It seeds the welcome messages only when that chat has none. This guard is what makes StrictMode's double mount safe.
  - `onSurfaceAction` calls `onboardingStep`. When the result has `navigate`, it posts the reply, then calls `navigate()`.
  - `onUserMessage` replies "Use the card above to keep going." and doesn't advance.
  - Demo menu: an **Onboarding** section with two buttons, **Public company (Coursera)** and **Private company (Vox Media)**, which call `switchCompany("coursera" | "vox", "/onboarding")`.

- [ ] **Step 1: Write the failing tests** in `OnboardingPage.test.tsx` (render inside a MemoryRouter at `/onboarding` with the theme provider the other page tests use):
  - Rendering in `<StrictMode>` creates exactly one chat titled "Getting started", and the welcome appears once.
  - No navigation landmark is rendered: `queryByRole("navigation")` is null.
  - The demo menu's Public button calls `switchCompany("coursera", "/onboarding")`: mock `@/company/company`.
- [ ] **Step 2: Run the tests.** Run `npx vitest run src/pages/OnboardingPage.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the page, the route, the demo menu section and the AGENTS.md notes.
- [ ] **Step 4: Run the tests and the type check.** Run `npx vitest run && npx tsc -b`. Expected: all tests pass and the type check is clean.
- [ ] **Step 5: Check in the browser,** both paths, end to end:
  - Demo menu, then Public company (Coursera): confirm, domain, two collaborators (Product and Engineering), the signal card, then Create workstream. Then Add owners to tasks: the form is pre-filled with the two collaborators, and the demo cast fills detection.
  - Demo menu, then Private company (Vox Media): skip every question, Not now. Home is populated with "Vox Media" everywhere, the EU signal card is showing, and History lists "Getting started".
  - Reload on `/onboarding`: onboarding restarts once, with no duplicate welcome.
  - Screenshot each end state.
- [ ] **Step 6: Commit** with the message "Onboarding page and demo menu entry".
