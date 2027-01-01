import { describe, expect, it } from 'vitest';
import { listEnabledLessonMeta } from '$lib/content/catalog';
import type { ModuleDevice } from '$lib/config/moduleOrganization';
import { findLessons } from './lessonFinder';

const lessons = listEnabledLessonMeta();
const matches = (text: string, device: ModuleDevice | null = null) =>
	findLessons(lessons, (l) => l.lessonKey, text, device).map((m) => m.lesson.id);

describe('lesson search across the live catalogue', () => {
	it('handles Greek accents, questions and spelling variants', () => {
		const email = matches('ηλεκτρονικο ταχυδρομειο');
		expect(email).toContain('module6-lesson3');
		expect(matches('πώς να απαντήσω σε e-mail', 'iphone')[0]).toBe('iphone-mail-reply');
		expect(matches('Gmail', 'android')[0]).toBe('android-mail-reply');
		expect(matches('ΡΥΘΜΙΣΕΙΣ Wi‑Fi', 'android')[0]).toBe('android-connect-wifi');
	});
	it.each(['android', 'iphone'] as const)(
		'finds the photo task from an everyday question on %s',
		(platform) => {
			expect(matches('Πώς να στείλω φωτογραφία στο Βάιμπερ;', platform)[0]).toBe(
				platform + '-viber-photo'
			);
			expect(matches('Πώς στέλνω μήνυμα στην ομάδα στο Viber;', platform)[0]).toBe(
				platform + '-viber-group'
			);
		}
	);
	it('distinguishes AI from mail and recognises the names of all four assistants', () => {
		expect(matches('AI')).not.toContain('module6-lesson3');
		expect(matches('Βοηθοί AI')).toContain('module13-gemini-plan');
		expect(matches('Chat GPT')[0]).toBe('module13-chatgpt-email');
		expect(matches('Τζέμινι')[0]).toBe('module13-gemini-plan');
		expect(matches('Siri')).toContain('iphone-assistant-ask');
		expect(matches('Google Assistant')).toContain('android-assistant-reminder');
	});
	it('returns no results for an empty query or filler words alone', () => {
		expect(matches('   ')).toEqual([]);
		expect(matches('Πώς να')).toEqual([]);
	});
});
