import { describe, expect, it } from 'vitest';
import { buildMobileTrackLessons } from './mobile-track';

const byKey = (variant: 'android' | 'ios', key: string) => {
	const lesson = buildMobileTrackLessons(variant).find((l) => l.lessonKey === key);
	if (!lesson) throw new Error(`missing ${variant}/${key}`);
	return lesson as unknown as { config: Record<string, unknown> };
};

describe('iPhone hints name iPhone gestures', () => {
	it('force-close teaches the swipe-up App Switcher, not Android recents button', () => {
		const text = JSON.stringify(byKey('ios', 'force-close').config);
		expect(text).not.toContain('Πρόσφατες εφαρμογές');
		expect(text).toMatch(/πάνω|App Switcher/);
	});

	it('quick-torch opens the iOS Control Center from the top-right corner', () => {
		const text = JSON.stringify(byKey('ios', 'quick-torch').config);
		expect(text).not.toContain('γραμμή με την ώρα');
		expect(text).toMatch(/Κέντρο Ελέγχου|πάνω δεξιά/);
	});

	it('Android still names its own quick settings/recents controls', () => {
		expect(JSON.stringify(byKey('android', 'force-close').config)).toContain('Πρόσφατες εφαρμογές');
		expect(JSON.stringify(byKey('android', 'quick-torch').config)).toContain('γραμμή με την ώρα');
	});
});

describe('QR link', () => {
	it('uses the working gov.gr category URL, not the dead /ipiresies path', () => {
		for (const variant of ['android', 'ios'] as const) {
			const url = String(byKey(variant, 'scan-qr').config.qrUrl);
			expect(url).toContain('gov.gr');
			expect(url).not.toContain('polites-kai-kathimerinotita');
		}
	});
});
