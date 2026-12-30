import { describe, expect, it, vi } from 'vitest';

const current = vi.hoisted(() => ({ locale: 'el' as 'el' | 'en' }));
vi.mock('$lib/paraglide/runtime', () => ({ getLocale: () => current.locale }));

import { localize } from './ui';

describe('localize', () => {
	it('renders Greek in the Greek edition', () => {
		current.locale = 'el';
		expect(localize('Αποθήκευση', 'Save')).toBe('Αποθήκευση');
	});

	it('renders English in the English edition when supplied', () => {
		current.locale = 'en';
		expect(localize('Αποθήκευση', 'Save')).toBe('Save');
	});

	it('falls back to Greek in English when the optional translation is omitted', () => {
		current.locale = 'en';
		expect(localize('Αποθήκευση')).toBe('Αποθήκευση');
	});
});
