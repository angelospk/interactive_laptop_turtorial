import { describe, expect, it } from 'vitest';
import { listEnabledLessonMeta } from '$lib/content/catalog';
import { findLessons } from '$lib/components/lessonFinder';
import { computerLessonNumber, needsComputer, phoneInHand, phoneLessons } from './phoneLearning';
import { phoneExample } from './phoneExamples';

const lessons = listEnabledLessonMeta();

describe('using the site on a phone', () => {
	it('uses the screen in hand independently of the course chosen', () => {
		const desktop = { userAgent: 'Mozilla Windows NT 10.0', maxTouchPoints: 0 } as Navigator;
		const android = { userAgent: 'Mozilla Android 14', maxTouchPoints: 5 } as Navigator;
		expect(phoneInHand(desktop, false, 'android')).toBeNull();
		expect(phoneInHand(android, true, 'windows')).toBe('android');
		expect(phoneInHand({ userAgent: 'iPhone' } as Navigator, true, 'windows')).toBe('iphone');
		expect(
			phoneInHand({ userAgent: 'Unknown', maxTouchPoints: 5 } as Navigator, true, 'iphone')
		).toBe('iphone');
	});

	it('keeps touch tasks, reading, safety and AI practice available, with a related alternative for every computer lesson', () => {
		for (const lesson of lessons) {
			if (!needsComputer(lesson)) {
				expect(computerLessonNumber(lesson)).toBeNull();
				expect([
					'mobile-tap',
					'mobile-sim',
					'quiz',
					'reading',
					'scam-spotter',
					'ai-practice',
					'mail-practice',
					'gov-simulation',
					'health-simulation',
					'guide'
				]).toContain(lesson.lessonType);
				continue;
			}
			for (const platform of ['android', 'iphone'] as const) {
				const example = phoneExample(lesson, platform);
				expect(example.right).not.toBe(example.other);
				expect(
					lessons.some(
						(l) => l.moduleId === platform && l.lessonKey === example.related && !needsComputer(l)
					)
				).toBe(true);
			}
		}
		for (const platform of ['android', 'iphone'] as const) {
			const choices = phoneLessons(lessons, platform);
			expect(choices.map((l) => l.lessonKey).slice(0, 4)).toEqual([
				'send-viber',
				'font-size',
				'mail-reply',
				'scam-sms'
			]);
			expect(choices.every((l) => l.moduleId === platform && !needsComputer(l))).toBe(true);
		}
	});

	it.each([
		['accents', 'ά'],
		['special-chars', '@'],
		['forward-email', 'Προώθηση'],
		['email-attachments', 'συνδετήρα'],
		['browser-history', 'Ιστορικό'],
		['bookmarks', 'Σελιδοδείκτες'],
		['download-file', 'Λήψεις'],
		['sum-formula', '30'],
		['average-formula', '15'],
		['min-formula', '10'],
		['max-formula', '20'],
		['connect-wifi', 'Wi-Fi'],
		['bluetooth-connect', 'Bluetooth'],
		['bank-transfer', 'Σταματώ']
	])('teaches the actual topic on a phone: %s', (key, answer) => {
		const lesson = lessons.find((l) => l.lessonKey === key && needsComputer(l));
		expect(lesson).toBeDefined();
		const sample = phoneExample(lesson!, 'android');
		if (key === 'accents') expect(sample.right).toBe(answer);
		else expect(sample.right).toContain(answer);
	});
	it('makes each public lesson number find just that exercise, even in a different order', () => {
		const reversed = [...lessons].reverse();
		for (const lesson of lessons.filter(needsComputer)) {
			const number = computerLessonNumber(lesson);
			expect(number, lesson.id).toMatch(/^\d{3,4}$/);
			const matches = findLessons(reversed, (l) => l.titleKey, ' ' + number + ' ', 'android');
			expect(
				matches.map((m) => m.lesson.id),
				lesson.id
			).toEqual([lesson.id]);
		}
		expect(findLessons(lessons, (l) => l.titleKey, '206', null)[0].lesson.lessonKey).toBe(
			'language-switch'
		);
		expect(findLessons(lessons, (l) => l.titleKey, '9999', null)).toEqual([]);
	});
});
