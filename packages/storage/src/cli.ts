#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { diffSessions, formatDiff } from './diff.js';
import type { Session } from '@perfhud/shared';

const [,, command, ...args] = process.argv;

function readSession(filePath: string): Session {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8')) as Session;
  } catch {
    console.error(`Cannot read session file: ${filePath}`);
    process.exit(1);
  }
}

if (command === 'diff') {
  const [pathA, pathB] = args;
  if (!pathA || !pathB) {
    console.error('Usage: perfhud diff <session-a.json> <session-b.json>');
    process.exit(1);
  }
  console.log(formatDiff(diffSessions(readSession(pathA), readSession(pathB))));
} else {
  console.error('Unknown command. Available commands:\n  perfhud diff <session-a.json> <session-b.json>');
  process.exit(1);
}
