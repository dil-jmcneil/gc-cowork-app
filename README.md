# GC Cowork

A prototype surface for a company's general counsel, built on the Atlas design system and the same stack as the generic supervisor chat surface ([d1-integrated](https://github.com/dil-jmcneil/d1-integrated)).

The first step covers:

- the Atlas shell, with a left nav for Home, New chat, and chat history
- a home page with the chat hero, three quick actions, and an attention pane
- a mocked chat that streams replies with reasoning and tool calls
- a scripted "Show recent signals" reply that renders compact signal cards, tagged by type (court ruling, regulatory change, and so on), each showing its workstream or a Create workstream button
- Workstreams: a Create workstream screen that drafts the workstream and its plan from a signal, a workstream page, and a Workstreams section in the left nav. Plans are a short spine of milestones, each with what starts it, what finishes it, and who approves it. A Demo settings toggle shows the rules Cowork follows inside each milestone.
- Tasks: a quick-view overlay (status summary, badges, owner, key details) and a full task view with a History of messages, Cowork's actions, and files, plus a chat panel
- A compliance calendar on the home page and as a full page, showing workstream tasks and external deadlines

The new signal is the EU AI Act marking rule. Starting its workstream is a demo shortcut: the role owner has already replied, and each step you confirm brings in the next owner. The Delaware ATG v. Lane ruling on advance notice bylaws is already under way as a seeded workstream. The demo runs as Coursera (public) or Vox Media (private); Demo settings switches the company and opens onboarding, a full-page chat at `/onboarding` that ends with the EU signal.

All chat responses are mocked client-side. There's no backend.

See `docs/superpowers/specs/2026-10-30-gc-home-foundation-design.md` for the design and `AGENTS.md` for the Atlas rules that apply to this repo.

## Run it

```bash
npm install
```

The install fetches `@diligentcorp/atlas-react-bundle` from atlas.diligent.com, so you need network access to it. A postinstall script patches the bundle's mock navigator so the app title reads "GC Cowork".

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

## Sign-in gate

The whole app sits behind a simple username/password form (`src/auth/LoginGate.tsx`), so you can deploy this prototype publicly without it showing up to random visitors or search engines. Credentials come from `VITE_AUTH_USERNAME` / `VITE_AUTH_PASSWORD` (see `.env`; defaults to `diligent` / `gcpersona`).

**This is not real security.** Vite inlines these env vars into the client bundle at build time, so the password is visible to anyone who inspects the deployed JavaScript. It only keeps the demo from being casually stumbled on. For a real deployment, set different values via your hosting provider's environment settings rather than committing production credentials, and don't use this as the only thing standing between the app and sensitive data.

Once signed in, the browser remembers it (`localStorage`) until you clear site data — the same lightweight pattern used for the theme toggle below.

## Theme toggle

The lightbulb button in the bottom-right corner opens demo settings, where you can switch between the **Default** and **Refreshed** looks. The choice is saved in localStorage under `gc-cowork-theme-variant`.
