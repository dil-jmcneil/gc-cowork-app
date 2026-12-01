# Onboarding and the Coursera / EU AI Act demo: design

Date: 2026-12-01 · Branch: `onboarding` · Status: draft for review

## Why

Cowork is going to real customers. Today a developer seeds each org by hand ("this org is Coursera"). The team wants a first-run experience in chat that tells a new GC what Cowork does, works out which company they're at, and puts a relevant signal in front of them right away.

Two kinds of customer matter:

- **Public companies.** GRC Brain already holds public information about them, so Cowork only needs the GC to confirm it has the right company.
- **Private companies.** Cowork knows little more than the name, so it asks a few quick questions to work out what applies.

The prototype has to demo both, end to end, in front of an audience.

**Success** means onboarding ends with the GC looking at a signal that's clearly relevant to their company, with a one-click way to start working on it (create a workstream).

## Goals

1. A full-page onboarding chat with no side nav, so nothing pulls the GC away mid-flow.
2. Two paths, picked from the demo menu: a public company (Coursera) and a private company (Vox Media).
3. Both paths end on the same signal, the EU AI Act rule on marking AI-generated content, shown as an A2UI card in the chat.
4. Move the main demo from Acme to Coursera, with the EU AI Act as the new signal and the Delaware ATG ruling as the workstream already under way.

## Non-goals

- No real company matching, GRC Brain lookups or rule-sweep logic. Every answer leads to the same scripted signal.
- No real email sending or allowlisting. The domain step only records and plays back the domain.
- Only the happy path needs depth. Every off-path branch (Not quite, Skip) has to do something sensible, but no more.
- Home after onboarding isn't a realistic empty account. It opens on the fully populated demo, and we accept the stretch that comes with it (for example, Vox has an ATG workstream even though it's private).

## Anti-goals

- No AI sparkle styling, no pink or purple Ai* icons, and no labels saying content is AI-generated (per AGENTS.md).
- Don't break the existing demo flows on the way. The 231 tests stay green, and each step lands as its own commit.
- Don't fork the story into separate Coursera and Vox copies. There's one story, with the company name filled in.

## Constraints

- Atlas components and tokens, the SPACE scale, and the copy rules in AGENTS.md: Title Case card headers, sentence case for buttons and body, the smart-brevity skill for every Cowork line, text 12–18px.
- A2UI cards use the existing renderer (`src/chat/a2ui.ts`, `src/components/chat/A2uiSurface.tsx`). Extend the catalog only where a card needs it (chips, a small form).
- Use `tsc -b` for the type check. Don't use prettier: it isn't in the project. File names stay under 40 characters.

## Part 1: The main demo becomes Coursera and the EU AI Act

### Company as a variable

- One source of truth for the active company: name, short name, legal name, email domain, HQ, sector, products, public or private, and ticker if any. A small store fits, because the demo menu changes it at runtime.
- Every "Acme" in story data, copy and file bodies (about 60 strings across `src/signals`, `src/workstreams`, `src/home` and `App.tsx`'s `orgName`) reads from it.
- The default company is Coursera.

| Field | Coursera | Vox Media |
|---|---|---|
| Legal name | Coursera, Inc. | Vox Media, LLC *(verify)* |
| Public | Yes, NYSE: COUR | No |
| HQ | 2440 W El Camino Real, Mountain View, CA *(verify)* | New York, NY *(verify)* |
| Sector | Education technology | Digital media and publishing |
| Products | Coursera Plus, Coursera for Business, online degrees | The Verge, Vox, New York Magazine, Eater *(verify)* |
| Email domain | coursera.org | voxmedia.com |

Verify every row against a public source before it ships. People's email addresses (`src/workstreams/people.ts`) switch to the active domain.

### Signal roles swap

- **The EU AI Act is the new signal.** It shows in the New Signal card on Home, and its CTA starts the workstream builder, as ATG's does today.
- **ATG is the workstream already under way.** It's seeded the way `EU_AI_ACT_WORKSTREAM` is today. Its tasks are mid-flight, with at least one task awaiting review, so Your Focus stays populated. Coursera is a Delaware corporation. Re-date its bylaw: Coursera was founded in 2012, so the "2008 bylaw" becomes the bylaws it adopted at its 2021 IPO.
- Past signals stay, with the company name filled in.

### The EU AI Act story at ATG's depth

The EU plan currently has 3 tasks and 4 rules borrowed from ATG, with no scripted progression and no documents. Bring it level with ATG:

- **Relevance:** Coursera uses AI to create content learners see (AI course translation and dubbing, its learning assistant). Vox publishes text that informs the public. Both fall under the Act's transparency rules for AI-generated content. Write the summary and "why it matters" from the company's own facts, so each company gets a sentence that fits it.
- **Plan:** keep the arc that's already there: who is the provider, then marking, then detection. Add tasks only where the story needs them.
- **Rules:** tailored ones, in the style of ATG's list (for example, what happens if the vendor is the provider, if marking can't ship by the Dec 2 date, or if a product team pushes back).
- **Scripted progression:** owner replies and status changes as the GC confirms tasks, following the `atgStory.ts` pattern (`isAtgWorkstream` / `progressAtgWorkstream` / `afterAtgTaskConfirmed`).
- **Documents:** one or two, like ATG's memo and agenda, for example a short provider-analysis memo and a marking-approach note.

**Left to the builder:** the exact tasks, rules, replies and document text, all written with the smart-brevity skill.

## Part 2: Onboarding

### Getting in

- The demo menu (`DemoSettingsDialog`) gets an **Onboarding** section with two actions: **Public company (Coursera)** and **Private company (Vox Media)**.
- Choosing one does three things: sets the active company, resets the demo state (workstreams, the attention store, chats) to the fully populated defaults, and opens the onboarding chat.
- Choosing either again restarts onboarding from the beginning.
- The FAB stays visible during onboarding so the presenter can switch paths.

### Layout

A full-page chat: no side nav and no Home behind it. It uses the same message, A2UI and composer components as the rest of the app. The composer is available, but the flow moves forward by card actions. *(Builder's call: whether typed replies do anything beyond a polite nudge back to the card.)*

### The flow

Every Cowork line follows smart brevity. The wording below is direction, not final copy.

**1. Welcome (both paths).** Three short messages:

- Cowork watches for new laws, rulings and regulations that affect your company, and turns each one into a plan you can assign and track.
- You can also bring it your own work, like a project or a review, and it'll plan and run that the same way.
- First, let's make sure I know your company.

**2a. Public: confirm the company.** An A2UI card titled **Is this your company?**:

- Fields: name with ticker, HQ address, sector and products.
- Buttons: **Yes, that's us** and **Not quite**.
- **Not quite:** Cowork asks for the right name and shows two or three close matches as buttons. Picking any of them carries on with Coursera's data. This branch is shallow on purpose.

**2b. Private: the questions.**

- Cowork says {Company} is private, so there's little public information about it, and that four quick questions will help it find what applies.
- Buttons: **Answer 4 questions** and **Skip for now**.
- Then one A2UI card per question, each with "Question N of 4" and its own **Skip**:
  1. **Where do you do business?** US only / US and EU / US, EU and UK / Global (single choice)
  2. **What industry are you in?** Media and publishing / Software / Financial services / Education / Other (single choice)
  3. **Which regulators does {Company} deal with? Pick any.** Multi-select chips suggested from answers 1 and 2. For Media and publishing with the EU: FTC, FCC, European Commission, Ofcom, State attorneys general, plus **Not sure**.
  4. **How many employees?** Under 250 / 250–1,000 / 1,000+ (single choice)
- After the last answer, Cowork plays the answers back in one line.
- If everything is skipped, Cowork says it will match on less information, then carries on.
- The answers are kept as the company profile for the session. Editing them later is out of scope.

**3. Email domain (both paths).**

- Cowork: "I'll email people at @{domain}. Anyone else?"
- A card with the domain as a removable chip, an **Add a domain** field, and **Confirm**.
- Extra domains are only stored and played back.

**4. Collaborators (both paths, optional).**

- Cowork asks whether the GC wants to add a few people they work with often, so it can suggest them as owners.
- An A2UI form with rows of **Name**, **Email** and **What they handle**. "What they handle" is a short pick list: Privacy, Product, Engineering, Board and governance, Finance, Other.
- Buttons: **Add another**, **Done**, **Skip**.
- Anyone entered is added to the people list for the session.

**5. Scan (both paths).** One or two progress lines, for example "Checking {Company} against this year's rulings and regulations…" then "Found 1 that needs your attention." Keep it brief, a second or two.

**6. First signal (both paths).**

- An A2UI card for the EU AI Act signal, matching the Home New Signal card: header, act-by badge, title and one-sentence summary.
- Buttons: **Create workstream** and **Not now**.

**7. Hand-off.**

- **Create workstream:** opens the workstream builder for the EU AI Act signal, the same destination as the Home card's CTA. The collaborators entered in step 4 are the suggested owners. Each task's needed role is matched to a collaborator's "What they handle", and the demo cast fills any slot nobody was entered for. The scripted replies use whichever person owns that task.
- **Not now:** goes to Home, fully populated, with the side nav back and the EU signal in the New Signal card. The onboarding chat is saved in History.

### Data and state

- **Active company and onboarding answers** (path, profile, domains, collaborators) live in the session store. Persisting them across reloads is the builder's call, but restarting from the demo menu must reset them.
- **The onboarding chat** is saved as a chat record, so it shows in History (the `chatStore` the side nav already lists). Its title is something like "Getting started".

## Decided in conversation

- Full-page chat with no side nav, entered from the demo menu.
- Public path is Coursera. Private path is Vox Media.
- The public path confirms the company with name, HQ, sector and products.
- The private path asks four skippable multiple-choice questions. Q3 asks which regulators they deal with, not what they do.
- Both paths end on the EU AI Act, in chat, as an A2UI card. **Not now** goes to Home, and the chat is saved in History.
- Home after onboarding is the fully populated demo.
- The email-domain step is included. The collaborators step is optional, and entered collaborators become the suggested owners.
- The main demo moves to Coursera: EU AI Act as the new signal, ATG as the workstream already under way.
- **The EU AI Act's dates are set relative to today.** The app runs on the real clock, and the fixed Dec 2, 2026 date would go stale. The signal's issued date, its application date and its plan's task due dates are all offsets from the day the demo loads. The application date is about 14 days out, so the card reads "Act within 2 weeks", and every task is due between today and that date. The copy states dates as formatted values ("from Dec 15"), never hard-coded. Tests pin the clock. ATG and the past signals keep their fixed dates unless they also go stale; re-dating them is the builder's call.

## My calls (check these)

- **Not quite** shows close matches and then carries on with Coursera's data.
- Collaborators are matched to tasks by "What they handle". The demo cast fills the gaps.
- Q2 adds Education to my earlier list, because Coursera would otherwise have no fitting answer if someone ran the private path for it.
- The demo menu resets everything to the populated defaults before onboarding starts, including clearing earlier onboarding chats from History.
- **One EU plan for both companies.** The first task becomes "Work out {Company}'s role under the Act: provider, deployer or both". That opener is legally sound for Coursera (provider marking under Article 50(2)) and for Vox (deployer disclosure of AI-written public-interest text under Article 50(4)). The relevance sentence cites whichever article fits the company, and the later tasks are worded to cover both ("mark or label AI-generated content").
- **"Suggested owners" means pre-filled, not pre-assigned.** The draft still opens with tasks unassigned, and the existing "Add owners to tasks" form opens pre-filled with the collaborators in place of the demo cast. To support the matching, each plan task (EU and ATG) gets a role category, and collaborators are matched on it.
- **Extra domains count as inside the company.** People at any domain confirmed in step 3 are internal owners, not outside ones.
- **A normal page load opens the populated Coursera demo.** Onboarding only starts from the demo menu. The active company persists across reloads, as chats already do, so History never shows a Vox chat next to Coursera data.

## Left to the builder

- Exact copy (with the smart-brevity skill), EU tasks, rules, replies and documents.
- How the company variable is threaded through story data (a function of the company, template strings, or similar).
- The A2UI catalog additions for chips and the collaborator form.
- Ordering the work into commits. Part 1 should land before Part 2, because onboarding hands off into the new main story.
