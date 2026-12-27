import { describe, expect, it } from 'vitest';
import { getPasswordStrength } from './browserBanking';

describe('browser banking helpers', () => {
	it('requires length, a number, and a symbol for a strong password', () => {
		expect(getPasswordStrength('abc')).toBe('weak');
		expect(getPasswordStrength('abcdefgh1')).toBe('weak');
		expect(getPasswordStrength('Abcd123!')).toBe('strong');
	});
});
