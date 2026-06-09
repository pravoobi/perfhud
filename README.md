# PerfHUD

A zero-config performance overlay for React + Vite apps. Shows component-level attribution — which component caused a wasted rerender, which network call blocked an interaction — live in your browser during development.

Dev-only. No code ships to production.

---

## Quickstart

### New project

```sh
npm create perfhud-app@latest my-app
cd my-app
npm install
npm run dev
```

### Existing Vite + React app

```sh
npm install -D @perfhud/vite-plugin
```

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { perfHudPlugin } from '@perfhud/vite-plugin';

export default defineConfig({
  plugins: [react(), perfHudPlugin()],
});
```

Start your dev server. The overlay appears at the bottom of the page.

---

## What you get

The overlay has five tabs:

| Tab | What it shows |
|---|---|
| **vitals** | Live LCP, INP, CLS bars colour-coded against Google's thresholds |
| **components** | Flame chart of the last React commit sorted by self-time; wasted rerenders tagged with a red dot |
| **network** | Waterfall of fetches in the current session; main-thread blocking overlap shaded |
| **bundle** | Treemap of loaded chunks from the Vite module graph |
| **sessions** | Saved sessions you can diff to compare before/after a change |

**Toggle the overlay:** `Ctrl+Shift+P` (or click the × to minimise to a pill).

---

## Session diff

Export any session to JSON with the ↓ button in the sessions tab, then diff two sessions from the CLI:

```sh
npx perfhud diff before.json after.json
```

---

## How it works

The Vite plugin injects a small instrumentation bundle in dev mode only. It hooks into React via `__REACT_DEVTOOLS_GLOBAL_HOOK__` (the same mechanism React DevTools uses), wraps `fetch` and `XHR`, and subscribes to the `web-vitals` library. All events are buffered in a ring buffer and delivered to the overlay via `BroadcastChannel`. The overlay renders in a sandboxed iframe using Preact, so PerfHUD's own renders never appear in the components panel.

Overhead: p95 instrumentation cost per React commit is under 0.5 ms.

---

## Requirements

- React 18+
- Vite 5+
- Node 18+

Next.js support is planned. Webpack is out of scope for v1.
