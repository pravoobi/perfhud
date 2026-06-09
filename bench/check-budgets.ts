import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { BUDGETS, REGRESSION_THRESHOLD } from './budgets.js';

interface BenchResult {
  metric: string;
  value: number;
  budget: number;
  passed: boolean;
}

const resultsPath = resolve(process.cwd(), 'bench-results.json');

if (!existsSync(resultsPath)) {
  console.error('bench-results.json not found — run: pnpm test');
  process.exit(1);
}

const results: BenchResult[] = JSON.parse(readFileSync(resultsPath, 'utf8'));
let anyFailed = false;

console.log('\nPerfHUD Self-Benchmark Results');
console.log('='.repeat(60));

for (const r of results) {
  const limit = r.budget * REGRESSION_THRESHOLD;
  const ok = r.value <= limit;
  const icon = r.value <= r.budget ? '✓' : ok ? '⚠' : '✗';
  const note = r.value > r.budget && ok ? '  (over budget, within 10% grace)' : '';
  console.log(`${icon}  ${r.metric.padEnd(42)} ${String(r.value.toFixed(3)).padStart(8)} / ${r.budget}${note}`);
  if (!ok) anyFailed = true;
}

console.log('');
if (anyFailed) {
  console.error('FAIL — regression >10% above budget. Blocking merge.');
  process.exit(1);
} else {
  console.log('PASS — all metrics within allowed range.');
}
