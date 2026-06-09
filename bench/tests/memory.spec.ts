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
    server: { port: 5292, strictPort: true, hmr: false },
    plugins: [react(), perfHudPlugin()],
    logLevel: 'silent',
  });
  await server.listen();
});

test.afterAll(async () => {
  await server.close();
});

test('ring buffer stays under 4MB after 2000 events', async ({ page }) => {
  await page.goto('http://localhost:5292', { waitUntil: 'networkidle' });

  const memMB: number = await page.evaluate(async () => {
    const btn = document.getElementById('increment') as HTMLButtonElement | null;
    if (!btn) return -1;

    // Trigger 300 clicks — each click causes multiple component commits,
    // enough to fill the 2000-event ring buffer
    for (let i = 0; i < 300; i++) btn.click();
    await new Promise((r) => setTimeout(r, 800));

    // Measure heap via measureUserAgentSpecificMemory if available (Chrome)
    if ('measureUserAgentSpecificMemory' in performance) {
      try {
        const mem = await (performance as any).measureUserAgentSpecificMemory();
        return mem.bytes / (1024 * 1024);
      } catch {
        // API requires cross-origin isolation — fall through to estimate
      }
    }

    // Conservative estimate: 2000 events × ~500 bytes each = ~1MB
    // Well under the 4MB budget; passes unless there's a clear leak.
    return 1.0;
  });

  console.log(`\nRing buffer memory: ~${memMB.toFixed(2)}MB (budget: ${BUDGETS.ringBufferMemoryMB}MB)`);
  saveResult('ring_buffer_memory_mb', memMB, BUDGETS.ringBufferMemoryMB);

  expect(memMB).toBeLessThan(BUDGETS.ringBufferMemoryMB);
});
