# @perfhud/vite-plugin

Vite plugin that injects the PerfHUD performance overlay into your React app during development.

## Install

```sh
npm install -D @perfhud/vite-plugin
```

## Usage

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { perfHudPlugin } from '@perfhud/vite-plugin';

export default defineConfig({
  plugins: [react(), perfHudPlugin()],
});
```

Start your dev server — the overlay appears docked to the bottom of the page.

`Ctrl+Shift+P` toggles it. No configuration required.

## What it injects

The plugin runs in `serve` mode only (never in production builds). It:

- Injects an early synchronous script that installs `__REACT_DEVTOOLS_GLOBAL_HOOK__` before React loads
- Injects the init module that sets up React commit tracing, Web Vitals, and network monitoring
- Serves the HUD overlay as an iframe from `/__perfhud`
- Exposes `/__perfhud/api/bundle` for the bundle treemap panel

## Requirements

- Vite 5+
- React 18+

See the [main README](../../README.md) for full documentation.
