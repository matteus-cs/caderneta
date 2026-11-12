import { describe, it, expect } from 'vitest';
import { calculateStreak } from './dates';

describe('calculateStreak', () => {
  it('returns 0 for empty list', () => {
    expect(calculateStreak([])).toBe(0);
  });

  it('returns 1 for a single date', () => {
    expect(calculateStreak(['2026-10-28'], '2026-10-28')).toBe(1);
  });

  it('returns streak for consecutive dates', () => {
    expect(calculateStreak(['2026-10-26', '2026-10-27', '2026-10-28'], '2026-10-28')).toBe(3);
  });

  it('returns streak for recent consecutive dates regardless of input order', () => {
    expect(calculateStreak(['2026-10-28', '2026-10-26', '2026-10-27'], '2026-10-28')).toBe(3);
  });

  it('resets streak on gap', () => {
    // Current date is 2026-10-28, gap at 2026-10-27
    expect(calculateStreak(['2026-10-25', '2026-10-26', '2026-10-28'], '2026-10-28')).toBe(1);
  });

  it('allows streak starting yesterday if today is missing', () => {
    // If today is 2026-10-28, but last activity was 2026-10-27
    expect(calculateStreak(['2026-10-26', '2026-10-27'], '2026-10-28')).toBe(2);
  });
});

