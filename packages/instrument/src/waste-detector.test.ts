import { describe, it, expect } from 'vitest';
import { detectWaste } from './waste-detector.js';

describe('detectWaste', () => {
  it('returns wasted=true when all props are referentially equal', () => {
    const props = { a: 1, b: 'hello' };
    const { wasted, changes } = detectWaste(props, props);
    expect(wasted).toBe(true);
    expect(changes).toHaveLength(0);
  });

  it('returns wasted=false when a prop changed', () => {
    const prev = { count: 1 };
    const next = { count: 2 };
    const { wasted, changes } = detectWaste(prev, next);
    expect(wasted).toBe(false);
    expect(changes[0].name).toBe('count');
    expect(changes[0].prev).toBe(1);
    expect(changes[0].next).toBe(2);
  });

  it('ignores children prop', () => {
    const prev = { children: '<div />' };
    const next = { children: '<span />' };
    const { wasted } = detectWaste(prev as never, next as never);
    expect(wasted).toBe(true);
  });

  it('returns wasted=false and empty changes when prevProps is null', () => {
    const { wasted, changes } = detectWaste(null, { a: 1 });
    expect(wasted).toBe(false);
    expect(changes).toHaveLength(0);
  });
});
