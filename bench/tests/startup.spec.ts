import { test, expect } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { perfHudPlugin } from '@perfhud/vite-plugin';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { performance } from 'node:perf_hooks';
import { BUDGETS } from '../budgets.js';

const __dir = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(__dir, '../reference-app');
const resultsFile = resolve(__dir, '../bench-results.json');

function saveResult(metric: string, value: number, budget: number) {
  const existing: unknown[] = existsSync(resultsFile)
    ? JSON.parse(readFileSync(resultsFile, 'utf8'))
    : [];
  const filtered = (existing as { metric: string }[]).filter((r) => r.metric !== metric);
  writeFileSync(resultsFile, JSON.stringify([...filtered, { metric, value, budget, passed: value <= budget }], null, 2));
}

async function measureStartup(withPlugin: boolean, port: number): Promise<number> {
  const t0 = performance.now();
  const server = await createServer({
    root: appRoot,
    server: { port, strictPort: true },
    plugins: withPlugin ? [react(), perfHudPlugin()] : [react()],
    logLevel: 'silent',
    optimizeDeps: { force: false },
  });
  await server.listen();
  const elapsed = performance.now() - t0;
  await server.close();
  return elapsed;
}

function trimmedMean(arr: number[]): number {
  // Drop the single highest value to guard against one-off system-load spikes
  const s = [...arr].sort((a, b) => a - b);
  const trimmed = s.slice(0, s.length - 1);
  return trimmed.reduce((a, b) => a + b, 0) / trimmed.length;
}

// This test does not need a browser page — it runs purely in Node via Vite's API.
// Retry once: startup time is sensitive to system load; a single noisy run is a poor signal.
test('dev server startup overhead added by perfhud < 50ms', { retries: 1 }, async () => {
  const RUNS = 5;
  const baselineTimes: number[] = [];
  const hudTimes: number[] = [];

  // Interleave baseline and HUD runs so any system-load spike affects both equally.
  for (let i = 0; i < RUNS; i++) {
    baselineTimes.push(await measureStartup(false, 5293 + i * 2));
    hudTimes.push(await measureStartup(true, 5294 + i * 2));
  }

  const baselineMs = trimmedMean(baselineTimes);
  const hudMs = trimmedMean(hudTimes);
  const overhead = Math.max(0, hudMs - baselineMs);

  console.log(
    `\nStartup — baseline: ${baselineMs.toFixed(0)}ms  with HUD: ${hudMs.toFixed(0)}ms  overhead: ${overhead.toFixed(0)}ms (budget: ${BUDGETS.startupOverheadMs}ms)`,
  );

  saveResult('startup_overhead_ms', overhead, BUDGETS.startupOverheadMs);
  expect(overhead).toBeLessThan(BUDGETS.startupOverheadMs);
});
