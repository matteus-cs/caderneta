import { describe, test, expect } from 'vitest';
import { validatePhone } from './phone';

describe('validatePhone', () => {
  test('allows empty or null phones', () => {
    expect(validatePhone(null)).toBeNull();
    expect(validatePhone(undefined)).toBeNull();
    expect(validatePhone('')).toBeNull();
    expect(validatePhone('   ')).toBeNull();
  });

  test('validates and cleans valid Brazilian phone numbers', () => {
    expect(validatePhone('(11) 98888-7777')).toBe('11988887777');
    expect(validatePhone('11988887777')).toBe('11988887777');
    expect(validatePhone('+55 (11) 98888-7777')).toBe('11988887777');
    expect(validatePhone('11 3333 4444')).toBe('1133334444');
  });

  test('throws on invalid phone lengths', () => {
    expect(() => validatePhone('12345')).toThrow();
    expect(() => validatePhone('123456789012345')).toThrow();
    expect(() => validatePhone('4411988887777')).toThrow();
  });
});
