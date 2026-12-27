import { describe, expect, it } from 'vitest';
import { splitTrialTitle } from './moduleTitle';

describe('splitTrialTitle', () => {
	it('takes the tag off a trial module and says it is one', () => {
		expect(splitTrialTitle('Κινητό Android [BETA]')).toEqual({
			title: 'Κινητό Android',
			trial: true
		});
	});

	it('leaves every other title as written', () => {
		expect(splitTrialTitle('Ποντίκι & Κλικ')).toEqual({ title: 'Ποντίκι & Κλικ', trial: false });
	});
});
