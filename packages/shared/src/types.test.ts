import { describe, it, expect } from 'vitest';
import { getRating } from './thresholds.js';

describe('getRating', () => {
  it('returns good for LCP under 2500ms', () => {
    expect(getRating('LCP', 2000)).toBe('good');
  });
  it('returns needs-improvement for LCP between 2500 and 4000ms', () => {
    expect(getRating('LCP', 3000)).toBe('needs-improvement');
  });
  it('returns poor for LCP over 4000ms', () => {
    expect(getRating('LCP', 5000)).toBe('poor');
  });
  it('handles CLS decimal values', () => {
    expect(getRating('CLS', 0.05)).toBe('good');
    expect(getRating('CLS', 0.15)).toBe('needs-improvement');
    expect(getRating('CLS', 0.3)).toBe('poor');
  });
});
