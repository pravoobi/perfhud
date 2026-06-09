import { test, expect } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { perfHudPlugin } from '@perfhud/vite-plugin';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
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

let server: Awaited<ReturnType<typeof createServer>>;

test.beforeAll(async () => {
  server = await createServer({
    root: appRoot,
    server: {
      port: 5291,
      strictPort: true,
      // hmr:false prevents @vitejs/plugin-react from double-injecting React Refresh preamble
      // when createServer is called programmatically outside the app root.
      hmr: false,
      // COOP+COEP enable cross-origin isolation → performance.now() 5μs precision.
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
    },
    plugins: [react(), perfHudPlugin()],
    logLevel: 'silent',
  });
  await server.listen();
});

test.afterAll(async () => {
  await server.close();
});

test('instrumentation overhead p95 < 0.5ms per commit', async ({ page }) => {
  await page.goto('http://localhost:5291', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('increment') !== null, { timeout: 30_000 });

  // Run everything inside a single evaluate to eliminate Playwright IPC jitter.
  // Clicks use bubbling MouseEvents which React's delegated listener at #root handles.
  const timings: number[] = await page.evaluate(async () => {
    const hook = (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!hook) return [];

    const btn = document.getElementById('increment') as HTMLButtonElement | null;
    if (!btn) return [];

    const orig = hook.onCommitFiberRoot as (...a: unknown[]) => unknown;
    const times: number[] = [];
    let armed = false;

    hook.onCommitFiberRoot = function (...args: unknown[]) {
      const t0 = performance.now();
      if (orig) orig.apply(this, args);
      if (armed) times.push(performance.now() - t0);
    };

    const click = () => btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

    // Warm-up: let JIT stabilise before recording
    for (let i = 0; i < 50; i++) {
      click();
      await frame();
    }

    armed = true;

    for (let i = 0; i < 100; i++) {
      click();
      await frame();
    }

    return times;
  });

  expect(timings.length).toBeGreaterThan(50);

  const sorted = [...timings].sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.50)];
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const p99 = sorted[Math.floor(sorted.length * 0.99)];

  console.log(`\nOverhead — p50: ${p50.toFixed(3)}ms  p95: ${p95.toFixed(3)}ms  p99: ${p99.toFixed(3)}ms`);
  saveResult('instrumentation_overhead_p95_ms', p95, BUDGETS.instrumentationOverheadP95Ms);

  expect(p95).toBeLessThan(BUDGETS.instrumentationOverheadP95Ms);
});
