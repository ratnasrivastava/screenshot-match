import { describe, expect, it } from 'vitest';
import { isWeakPasswordError } from '@/lib/auth-errors';

describe('signup password rejection classification', () => {
  it('recognizes the weak-password rejection returned by auth', () => {
    expect(isWeakPasswordError({ code: 'weak_password', message: 'Password rejected' })).toBe(true);
  });
  it('recognizes the reported rejection when the error code is absent', () => {
    expect(isWeakPasswordError({ message: 'Password is known to be weak and easy to guess, please choose a different one.' })).toBe(true);
  });
  it('does not misclassify invalid login credentials or length errors', () => {
    expect(isWeakPasswordError({ code: 'invalid_credentials', message: 'Invalid login credentials' })).toBe(false);
    expect(isWeakPasswordError({ message: 'Password should be at least 6 characters.' })).toBe(false);
  });
});