# Swipe-Novel MVP

Investor-demo-able MVP for an interactive fiction product loop:

1. Swipe high-hook plot cards.
2. Right-swipe to unlock a generated chapter 1 trial.
3. Use chat to steer archetypes, pacing, toxicity boundary, revenge motive, and romance progression.
4. See the trial rewrite and the next-beat recommendation update immediately.

## Stack

- React + TypeScript + Vite
- Custom CSS for the polished UI layer
- Mockable story-engine adapter with structured preference memory

The original preference was Next.js + Tailwind. In this environment, package registry access was unavailable and there was no local Next/Tailwind toolchain to install against, so this MVP uses the strongest offline-runnable path: React + TypeScript with a clean adapter layer that can be swapped to real APIs later.

## Features

- Swipeable plot-card deck with left/right actions and pointer-drag support
- Seeded card batch with structured schema fields beyond the visible title/hook/tags
- Reading workspace with generated chapter text, scene pulse, and next-beat guidance
- Chat-driven story customization flow
- Structured story memory panel showing how user preferences change downstream generation
- Regenerate and continue actions for demoing alternate openings and story progression

## Project Structure

- `src/App.tsx`: main product shell and app state
- `src/components/PlotDeck.tsx`: swipe card stack and left/right actions
- `src/components/ReadingWorkspace.tsx`: reading view, memory panel, and chat UI
- `src/data/seedCards.ts`: seeded plot-card content and internal schema data
- `src/lib/story-engine/`: mockable story adapter, prompt interpretation, and session types
- `src/styles.css`: visual system, layout, and animations

## Run Locally

### In this current offline environment

This repo was wired to a locally available dependency tree so the app can run immediately here.

```bash
cd ~/Developer/Swipe-Novel
pnpm run dev
```

Then open the local Vite URL printed in the terminal, typically `http://localhost:5173`.

### On a normal machine with internet access

```bash
cd ~/Developer/Swipe-Novel
pnpm install
pnpm run dev
```

### Production build

```bash
pnpm run build
pnpm run preview
```

## Architecture Summary

The app is intentionally split so the demo still works without a real LLM backend:

- `StoryEngine` interface defines `start`, `customize`, `continueStory`, and `regenerate`.
- `MockStoryEngine` simulates generation latency and returns believable trial content.
- `interpretPrompt` converts freeform user chat into structured steering values:
  - relationship intensity
  - toxicity boundary
  - female-lead agency
  - revenge level
  - romance pacing
  - emotional reserve

To connect a real model later, replace `MockStoryEngine` with an adapter that calls server routes or model APIs while preserving the same session shape.

## Local LLM Routes

The Vite dev server also exposes two local proxy routes so browser code can call provider APIs without embedding secrets:

- `POST /api/gemini`
- `POST /api/ark`

Default model mapping:

- Gemini: `gemini-3-flash-preview`
- Ark: `kimi-k2-250905`

Keychain lookup:

- Gemini service: `universal/google/gemini_api_key`
- Ark service: `universal/anthropic/api_key`

The route layer resolves secrets at runtime with macOS `security find-generic-password`, and you can override the service names with `GEMINI_KEYCHAIN_SERVICE` and `ARK_KEYCHAIN_SERVICE` if needed.

## LAN Preview And HMR

- `pnpm run dev` is the real-time path: Vite HMR stays active, so you can do agile iteration with instant refresh.
- `pnpm run preview` is the built-output path: it is also exposed on the LAN, so you can check production-like output from another machine on the same network.
- Both servers are bound to `0.0.0.0`, so the app can be opened from other LAN devices with the host machine's IP.

## Demo Script

1. Swipe right on a card like `被未婚夫当替身后，我转身嫁给了他小叔`.
2. Wait for the reading view to generate chapter 1.
3. Click a quick prompt such as `女主更聪明更冷，别太快心软`.
4. Show the memory metrics changing on the right.
5. Hit `继续推进` to demonstrate downstream story continuation.

## Production Next Steps

- Replace the mock story engine with a real LLM-backed API route
- Persist sessions and story memory in a database
- Add card-generation and scoring pipelines instead of fixed seed data
- Introduce account/session management
- Add analytics around swipe rate, unlock rate, and prompt-to-retention behavior
