import { describe, expect, it } from 'vitest';
import { checkGoalMatch } from './goalHandlers';

describe('download attachment goal', () => {
	it('does not reward downloading an unsafe attachment', () => {
		expect(checkGoalMatch('download-attachment', 'download-attachment', { safe: false }, {})).toBe(
			false
		);
		expect(checkGoalMatch('download-attachment', 'download-attachment', { safe: true }, {})).toBe(
			true
		);
	});
});
