# Dogfooding Guide

Three sessions are required before v1 ships: one small app, one medium app, one large app.
Each session should produce at least one actionable finding (a real wasted render, a real
slow network call, or a real bundle chunk worth splitting).

---

## Setup for any open-source app

```sh
# 1. Clone the app
git clone https://github.com/<org>/<repo>
cd <repo>

# 2. Install deps
npm install   # or pnpm / yarn

# 3. Add PerfHUD (link from this repo while unpublished)
npm install -D /path/to/perfomance-hud/packages/vite-plugin

# 4. Wire in vite.config.ts (one line)
```

```ts
import { perfHudPlugin } from '@perfhud/vite-plugin';
// add perfHudPlugin() to the plugins array
```

```sh
# 5. Start dev server
npm run dev
```

---

## What to look for per tab

### Vitals
- Does LCP stay green (< 2.5 s) on page load?
- Does INP stay green (< 200 ms) during interaction?
- If CLS is non-zero, hover the value to see the offending element.

### Components
- Click something in the UI and look for red dots (wasted rerenders).
- Click a red commit — note the prop that changed. Is the change meaningful?
- Sort by self-time. Does any component dominate unexpectedly?

### Network
- Are any fetches blocking the main thread? (orange overlap)
- Are sequential fetches that could be parallel?
- Is the same URL fetched multiple times in one interaction?

### Bundle
- Is any chunk unexpectedly large (> 100 kB)?
- Are large dependencies (moment, lodash) present that could be replaced?

### Sessions
- Save a session before a change, make the change, save after, diff.
- Do the component commit counts go down? Does INP improve?

---

## Suggested candidate apps (open-source, React + Vite)

| Size | App | Repo |
|---|---|---|
| Small | **Excalidraw** | `excalidraw/excalidraw` — drawing tool, lots of pointer events |
| Medium | **Bulletproof React** example | `alan2207/bulletproof-react` — full-featured admin app |
| Large | **Mantine** docs site | `mantinedev/mantine` — large component library docs |

Any Vite + React app works as long as you can edit `vite.config.ts`.

---

## Session checklist

For each app, record:

- [ ] App name and URL
- [ ] First Vitals reading on page load
- [ ] At least one wasted rerender found (component name + offending prop)
- [ ] At least one network observation
- [ ] Any crash or rendering glitch introduced by PerfHUD
- [ ] INP before and after the fix (if a fix was applied)

File findings as issues in this repo tagging `dogfooding`.

---

## Known limitations for v1

- Only works with Vite + React 18. Apps using Webpack or Next.js (with its own build system) need the post-v1 adapter work.
- The bundle treemap shows transferred bytes, not source bytes — minified sizes only.
- Session diffs are text-based; no visual diff of the component tree yet.
