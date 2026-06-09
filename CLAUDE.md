# PerfHUD — Component-Level Performance Overlay

## Project context

PerfHUD is a zero-config developer tool that overlays a live performance heads-up display onto a React app during development. It surfaces *component-level* attribution — which specific component caused a wasted rerender, which hook fired the most, which network call blocked an interaction — in the format developers can act on without leaving their app.

The gap it fills: Chrome DevTools (as of Jan 2025) shows browser-level Web Vitals (LCP, INP, CLS) live in the Performance panel, but does not tie those metrics to React components. React DevTools Profiler can attribute work to components but requires manually starting and stopping a recording session. Neither tool runs continuously as an ambient overlay during normal development. PerfHUD sits in that gap.

Out of scope: production RUM, server-side metrics, framework-agnostic instrumentation. v1 targets React + Vite. Next.js support follows; Webpack support is a non-goal for v1.

## Architecture

The system has four layers that talk over a single in-memory event bus. Each layer has one job.

### 1. Instrumentation layer (`packages/instrument`)

Hooks into the React reconciler via the **DevTools global hook** (`__REACT_DEVTOOLS_GLOBAL_HOOK__`). This is the same mechanism React DevTools uses, and it gives access to fiber commits without monkey-patching React itself. From each commit we extract: component name, fiber type, commit duration, prior props, current props, and whether the commit produced a DOM change.

A `WasteDetector` compares prior and current props by reference and by shallow value. A commit where every prop is referentially equal and no state changed is flagged as wasted. We do not deep-equal — that creates more overhead than the rerender it's measuring.

Web Vitals (LCP, INP, CLS, TTFB, FCP) come from the official `web-vitals` library. The instrumentation layer normalises both React commits and Web Vitals events into a single `PerfEvent` shape before pushing to the bus.

Network instrumentation wraps `fetch` and `XMLHttpRequest` with passthrough proxies that record start time, end time, URL, and whether the call overlapped with a long task on the main thread.

### 2. Transport layer (`packages/transport`)

A simple ring buffer (default 2000 events) lives in the page. The HUD reads from it via a `BroadcastChannel` so the overlay can render in an isolated iframe without polluting the host app's React tree. Using an iframe means PerfHUD's own renders never show up as wasted rerenders in the host app.

A Vite plugin (`packages/vite-plugin`) injects the instrumentation script in dev mode only — it's gated by `command === 'serve'`. No code ships to production. The plugin also serves the HUD iframe HTML from a dev-only middleware route at `/__perfhud`.

### 3. HUD overlay (`packages/hud`)

A small Preact app (not React, to avoid version conflicts with the host) renders the overlay. Preact's ~3KB footprint matters here since this loads on every dev page.

The overlay has four panels, toggled by tabs:

- **Vitals**: live LCP / INP / CLS bars, colour-coded against Google's thresholds, with the offending element highlighted on hover.
- **Components**: a flame chart of the last commit, sorted by self-time. Wasted commits are tagged with a red dot; clicking one shows the prop diff that *would* have prevented the commit.
- **Network**: a waterfall of fetches in the current session, with main-thread blocking overlap shaded.
- **Bundle**: a treemap of the current route's loaded chunks, pulled from the Vite dev server's module graph. Sizes are *transferred* bytes, not source bytes.

The overlay docks to a screen edge (bottom by default) and can be minimised to a single pill showing current INP. Keyboard shortcut `Ctrl+Shift+P` toggles it.

### 4. Persistence layer (`packages/storage`)

Sessions are stored in IndexedDB keyed by route + timestamp so the developer can compare "before my change" and "after my change" without re-recording. A small `perfhud diff <sessionA> <sessionB>` CLI prints the deltas. This is the only CLI surface area in v1.

## Package layout

```
perfhud/
├── packages/
│   ├── instrument/      # React fiber hook, Web Vitals, network wrappers
│   ├── transport/       # Ring buffer, BroadcastChannel bridge
│   ├── hud/             # Preact overlay app
│   ├── vite-plugin/     # Vite integration, dev-only injection
│   ├── storage/         # IndexedDB session store + diff CLI
│   └── shared/          # PerfEvent types, threshold constants
├── examples/
│   ├── vite-react/      # Smoke-test app
│   └── nextjs/          # Next.js example (post-v1)
└── docs/
```

Monorepo managed with pnpm workspaces. TypeScript strict mode everywhere. Build output is ESM-only — no CJS — since dev tooling lives in modern Node.

## Key technical decisions

**Why the DevTools global hook over a Babel plugin?** A Babel plugin would require compile-time setup and break on apps that use SWC or esbuild. The global hook works with any React app regardless of build chain.

**Why Preact for the overlay?** The overlay must not appear in the host app's React tree or its own commits would show up as wasted renders. An iframe + Preact gives full isolation at minimal bundle cost.

**Why IndexedDB over a server?** Zero-config is the headline promise. Asking developers to run a sidecar process violates that. IndexedDB sessions persist across refreshes and survive HMR.

**Why no production mode?** RUM is a saturated space (DebugBear, Sentry, Datadog). Competing there means competing on data infrastructure, not DX. Dev-only keeps the surface small and the value clear.

## Performance budget for PerfHUD itself

The tool's own overhead must stay under these limits or it's measuring its own noise:

- Instrumentation overhead per commit: under 0.5ms p95
- Memory for ring buffer: under 4MB
- Overlay frame time: under 8ms (so it never causes its own jank)
- Cold-start dev server startup added: under 50ms

CI runs a benchmark on every PR against a fixed reference app. Regressions over 10% block merge.

## Development tasks

The build order is bottom-up. Each task ends with a passing test before the next begins.

1. **Shared types** (`packages/shared`). Define `PerfEvent`, `ComponentCommit`, `WebVitalEvent`, `NetworkEvent`, `Session`. Export threshold constants from web.dev's published Core Web Vitals guidance. No runtime code.

2. **Instrumentation — Web Vitals first** (`packages/instrument/vitals.ts`). Easiest entry point. Subscribe to the `web-vitals` library, normalise to `PerfEvent`, push to a stub bus. Verify in a sandbox HTML page.

3. **Instrumentation — React commits** (`packages/instrument/react.ts`). Attach to `__REACT_DEVTOOLS_GLOBAL_HOOK__.onCommitFiberRoot`. Walk the fiber tree to extract component name and self-time. Implement `WasteDetector` with shallow prop comparison. Unit-test against synthetic fiber trees.

4. **Instrumentation — network** (`packages/instrument/network.ts`). Wrap `fetch` and `XHR`. Cross-reference timings with `PerformanceObserver` long-task entries to compute blocking overlap.

5. **Transport** (`packages/transport`). Ring buffer with fixed capacity, eviction by age. BroadcastChannel publisher and subscriber. Test that messages survive iframe boundaries.

6. **Vite plugin** (`packages/vite-plugin`). Inject instrumentation script via `transformIndexHtml`. Serve the HUD iframe at `/__perfhud` via `configureServer` middleware. Gate everything on `command === 'serve'`.

7. **HUD overlay — Vitals panel** (`packages/hud/panels/Vitals.tsx`). Simplest panel; validates the end-to-end pipeline. Subscribe to bus, render three bars with threshold colouring.

8. **HUD overlay — Components panel**. Flame chart from commit data. Click handler shows prop diff using a minimal diff renderer (no `react-diff-viewer` — too heavy).

9. **HUD overlay — Network panel**. SVG waterfall. Hover shows full URL and overlap detail.

10. **HUD overlay — Bundle panel**. Query Vite's module graph via a dev-only HTTP endpoint exposed by the plugin. Render a squarified treemap.

11. **Persistence layer** (`packages/storage`). IndexedDB wrapper using `idb`. Session record-and-replay. CLI for diffing two sessions.

12. **Self-benchmark harness**. A fixed reference app under `bench/` with scripted interactions. Runs in CI on every PR and fails on regression beyond budget.

## Testing strategy

- Unit tests with Vitest for pure logic (waste detection, ring buffer eviction, threshold mapping).
- Integration tests with Playwright that load the smoke-test app, perform a known interaction, and assert that specific events appear on the bus.
- The self-benchmark doubles as a regression test for the tool's own overhead.

## Style and conventions

- TypeScript strict mode, no `any` outside of fiber-internals shims (which need a single typed shim file with documented escape hatches).
- No default exports.
- File names kebab-case, exports camelCase, types PascalCase.
- Comments explain *why*, not *what*. The code already says what.
- Don't pull in lodash, moment, or any other broad utility. Tree-shakability is part of the pitch.

## What not to build in v1

These come up in design discussions and should be deferred:

- Vue, Svelte, or Solid support. React only until React is solid.
- Source-map-based component naming for minified production builds (production is out of scope).
- A hosted dashboard. The whole point is local-first.
- AI suggestions ("Claude says this rerender is unnecessary"). Tempting, but it makes the tool feel magical rather than truthful. Show data, let the developer decide.
- Time-travel debugging. Out of scope; the React DevTools team owns that.

## Definition of done for v1

- `npm create perfhud-app` scaffolds a Vite + React app with the plugin pre-configured and the HUD visible on first load.
- Installing `@perfhud/vite-plugin` in an existing Vite + React app and adding one line to `vite.config.ts` enables the full overlay.
- Documented quickstart fits on a single page.
- Self-benchmark passes on the reference app within budget.
- Three real-world dogfooding sessions on open-source React apps (one small, one medium, one large) produce actionable findings without crashes.
