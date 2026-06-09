import type { PropChange } from '@perfhud/shared';

const EMPTY_CHANGES: PropChange[] = [];

export function detectWaste(
  prevProps: Record<string, unknown> | null,
  nextProps: Record<string, unknown> | null,
): { wasted: boolean; changes: PropChange[] } {
  if (!prevProps || !nextProps) {
    return { wasted: false, changes: EMPTY_CHANGES };
  }

  let changes: PropChange[] | null = null;

  for (const key of Object.keys(prevProps)) {
    if (key === 'children') continue;
    const prev = prevProps[key];
    const next = nextProps[key];
    if (!Object.is(prev, next)) {
      if (!changes) changes = [];
      changes.push({ name: key, prev, next, referentiallyEqual: false });
    }
  }

  for (const key of Object.keys(nextProps)) {
    if (key === 'children') continue;
    if (!(key in prevProps)) {
      if (!changes) changes = [];
      changes.push({ name: key, prev: undefined, next: nextProps[key], referentiallyEqual: false });
    }
  }

  return {
    wasted: changes === null,
    changes: changes ?? EMPTY_CHANGES,
  };
}
