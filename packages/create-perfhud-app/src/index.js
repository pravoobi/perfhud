#!/usr/bin/env node
import { cpSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// Parse args
// ---------------------------------------------------------------------------

const args = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const projectName = args[0] ?? 'my-perfhud-app';

if (!/^[a-z0-9][a-z0-9._-]*$/.test(projectName)) {
  console.error(`Error: "${projectName}" is not a valid package name.`);
  process.exit(1);
}

const targetDir = resolve(process.cwd(), projectName);

if (existsSync(targetDir)) {
  console.error(`Error: directory "${projectName}" already exists.`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Copy template
// ---------------------------------------------------------------------------

const templateDir = resolve(__dir, '../template');
cpSync(templateDir, targetDir, { recursive: true });

// npm strips .gitignore when publishing; the template stores it as _gitignore.
const gitignoreSrc = join(targetDir, '_gitignore');
if (existsSync(gitignoreSrc)) renameSync(gitignoreSrc, join(targetDir, '.gitignore'));

// ---------------------------------------------------------------------------
// Patch package.json with the real project name
// ---------------------------------------------------------------------------

const pkgPath = join(targetDir, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
pkg.name = projectName;
writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

// ---------------------------------------------------------------------------
// Detect package manager (npm / pnpm / yarn / bun)
// ---------------------------------------------------------------------------

const userAgent = process.env.npm_config_user_agent ?? '';
const pm = userAgent.startsWith('pnpm') ? 'pnpm'
  : userAgent.startsWith('yarn') ? 'yarn'
  : userAgent.startsWith('bun') ? 'bun'
  : 'npm';

const install = pm === 'yarn' ? 'yarn' : `${pm} install`;
const dev = pm === 'yarn' ? 'yarn dev' : `${pm} run dev`;

// ---------------------------------------------------------------------------
// Done
// ---------------------------------------------------------------------------

console.log(`\nScaffolded ${projectName} with PerfHUD!\n`);
console.log(`  cd ${projectName}`);
console.log(`  ${install}`);
console.log(`  ${dev}`);
console.log(`\nThen open http://localhost:5173 — the PerfHUD overlay appears at the bottom.`);
console.log(`Toggle it with Ctrl+Shift+P.\n`);
