# Swipe Novel · Interactive Fiction Prototype

A polished, offline-first product prototype that turns story discovery into a swipeable deck, then lets readers steer the opening chapter through natural-language preferences.

[Try the live prototype](https://swipe-novel.pages.dev/)

**Project status:** active

**Product maturity:** prototype — the interaction model is production-shaped, while story generation remains a deterministic local simulation.

![Swipe Novel discovery deck and reading workspace](public/swipe-novel-preview.png)

## Why this project

Most fiction apps separate discovery from creation. Swipe Novel tests a tighter loop:

1. scan high-hook plot cards;
2. swipe right to unlock a chapter-one trial;
3. steer agency, pacing, romance, revenge, and toxicity boundaries in chat;
4. see the chapter, story memory, and recommended next beat update together.

The repository ships with a deterministic mock story engine, so the complete interaction is reproducible without an account, backend, API key, or model cost.

## Highlights

- swipe gestures plus explicit keep/skip controls;
- structured plot-card schema behind each visible hook;
- responsive reading workspace with live preference memory;
- natural-language prompt interpreter for story controls;
- regenerate and continue flows for rapid product demos;
- clean `StoryEngine` interface for swapping in a server-side model adapter later;
- React 19, TypeScript, Vite, and custom CSS with no UI framework.

## Run locally

Requirements: Node.js 20+ and pnpm 10.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open the localhost URL printed by Vite, normally <http://localhost:5173>.
The development and preview servers bind to localhost by default.

## Verify and build

```bash
pnpm typecheck
pnpm build
pnpm preview
```

## Deploy to Cloudflare Pages

The checked-in `wrangler.jsonc` publishes the static `dist/` directory and uses no bindings or secrets:

```bash
pnpm build
pnpm dlx wrangler pages deploy dist --project-name swipe-novel --branch main
```

## Architecture

```text
src/
├── components/
│   ├── PlotDeck.tsx           # swipeable discovery cards
│   └── ReadingWorkspace.tsx   # chapter, memory, prompts, next beat
├── data/seedCards.ts          # reproducible demo catalogue
└── lib/story-engine/
    ├── types.ts               # adapter and session contracts
    ├── mockStoryEngine.ts     # deterministic local implementation
    └── promptInterpreter.ts   # free text → structured preferences
```

`StoryEngine` defines `start`, `customize`, `continueStory`, and `regenerate`.
A production integration should implement that interface on an authenticated server; model credentials must never be embedded in the browser bundle or exposed through an unauthenticated LAN proxy.

## Data and recovery

- Demo state exists only in browser memory and disappears on refresh.
- There is no database or irreplaceable application data.
- `node_modules/` and `dist/` are generated and safe to delete.
- A fresh clone plus `pnpm install --frozen-lockfile` restores the project.

## Product scope

This is an interaction prototype, not a hosted writing service. Seed stories and generated-looking passages are fictional demo content. The local engine is intentionally deterministic; connecting a real model requires a separately secured backend, authentication, abuse controls, and a privacy policy.

## License

[MIT](LICENSE)
