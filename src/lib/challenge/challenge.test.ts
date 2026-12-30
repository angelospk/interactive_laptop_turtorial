import { describe, expect, it } from 'vitest';
import { listEnabledLessonMeta } from '$lib/content/catalog';
import {
	CHALLENGE_PARAM,
	cleanName,
	decodeChallenge,
	encodeChallenge,
	type ChallengePayload
} from './codec';
import { shareDuration, shareText } from './shareText';

const b64url = (value: string) =>
	btoa(String.fromCharCode(...new TextEncoder().encode(value)))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');

const payload = (overrides: Partial<ChallengePayload> = {}): ChallengePayload => ({
	lessonId: 'module1-lesson2',
	score: 90,
	durationSec: 45,
	from: null,
	...overrides
});

describe('challenge codec', () => {
	it('encodes and decodes a payload with a name', () => {
		const encoded = encodeChallenge(payload({ from: 'Μαρία' }));
		expect(encoded).toBe('1.module1-lesson2.90.45.zpzOsc-Bzq_OsQ');
		expect(decodeChallenge(encoded)).toEqual({
			lessonId: 'module1-lesson2',
			score: 90,
			durationSec: 45,
			from: 'Μαρία'
		});
	});

	it('keeps every enabled lesson id intact through encode and decode', () => {
		const lessons = listEnabledLessonMeta();
		expect(lessons.length).toBeGreaterThan(0);
		for (const lesson of lessons) {
			const decoded = decodeChallenge(
				encodeChallenge(payload({ lessonId: lesson.id, from: 'Γιάννης' }))
			);
			expect(decoded).toMatchObject({
				lessonId: lesson.id,
				score: 90,
				durationSec: 45,
				from: 'Γιάννης'
			});
		}
	});

	it('rejects malformed links, bad version, score 101 and 3601 seconds', () => {
		expect(decodeChallenge(null)).toBeNull();
		expect(decodeChallenge('')).toBeNull();
		expect(decodeChallenge('hello')).toBeNull();
		expect(decodeChallenge('2.module1-lesson2.90.45')).toBeNull();
		expect(decodeChallenge('1.module1-lesson2.101.45')).toBeNull();
		expect(decodeChallenge('1.module1-lesson2.90.3601')).toBeNull();
		expect(decodeChallenge('1.module1-lesson2.-1.45')).toBeNull();
		expect(decodeChallenge('1.module1-lesson2.90.45.')).toMatchObject({ from: null });
	});

	it('accepts the boundaries and clamps encoded values', () => {
		expect(decodeChallenge('1.module1-lesson2.0.0')).toMatchObject({ score: 0, durationSec: 0 });
		expect(decodeChallenge('1.module1-lesson2.100.3600')).toMatchObject({
			score: 100,
			durationSec: 3600
		});
		expect(encodeChallenge(payload({ score: 150, durationSec: -5 }))).toBe(
			'1.module1-lesson2.100.0'
		);
	});

	it('rejects raw links over 250 characters, including 300-character names', () => {
		expect(decodeChallenge('x'.repeat(300))).toBeNull();
		const longName = b64url('α'.repeat(300));
		expect(decodeChallenge(`1.module1-lesson2.90.45.${longName}`)).toBeNull();
	});

	it('drops names that look like markup, links or phone numbers', () => {
		expect(cleanName('<b>Μαρία</b>')).toBeNull();
		expect(cleanName('https://example.com')).toBeNull();
		expect(cleanName('τ. 6900000000')).toBeNull();
		expect(cleanName('6900000000')).toBeNull();
		expect(cleanName('Μαρία-Άννα')).toBe('Μαρία-Άννα');
		expect(cleanName(" Άννα-Μαρία  ' ")).toBe("Άννα-Μαρία '");
		expect(cleanName('α'.repeat(20))).toBe('α'.repeat(20));
		expect(cleanName('α'.repeat(21))).toBeNull();
		expect(cleanName('from: <b>')).toBeNull();
		// A too-long name in an otherwise valid link is dropped, not fatal.
		expect(decodeChallenge(`1.module1-lesson2.90.45.${b64url('α'.repeat(21))}`)?.from).toBeNull();

		expect(encodeChallenge(payload({ from: '<b>Μαρία</b>' }))).toBe('1.module1-lesson2.90.45');
		expect(decodeChallenge(`1.module1-lesson2.90.45.${b64url('<b>Μαρία</b>')}`)).toEqual({
			lessonId: 'module1-lesson2',
			score: 90,
			durationSec: 45,
			from: null
		});
	});

	it('drops a damaged base64 name but keeps the invitation', () => {
		expect(decodeChallenge('1.module1-lesson2.90.45.a')).toEqual({
			lessonId: 'module1-lesson2',
			score: 90,
			durationSec: 45,
			from: null
		});
		expect(decodeChallenge('1.module1-lesson2.90.45.%%%')).toBeNull();
	});
});

describe('share text', () => {
	it('names the duration only when it is known and within ten minutes', () => {
		expect(shareDuration(0)).toBeNull();
		expect(shareDuration(-1)).toBeNull();
		expect(shareDuration(601)).toBeNull();
		expect(shareDuration(1)).toBe('1 δευτερόλεπτο');
		expect(shareDuration(45)).toBe('45 δευτερόλεπτα');
		expect(shareDuration(60)).toBe('1 λεπτό');
		expect(shareDuration(180)).toBe('3 λεπτά');
		expect(shareDuration(600)).toBe('10 λεπτά');
	});

	it('builds the invitation message with or without the time', () => {
		expect(shareText('Απλό κλικ', 45)).toBe(
			'Έκανα το μάθημα «Απλό κλικ» σε 45 δευτερόλεπτα — δοκίμασέ το κι εσύ!'
		);
		expect(shareText('Απλό κλικ', 0)).toBe('Έκανα το μάθημα «Απλό κλικ» — δοκίμασέ το κι εσύ!');
		expect(shareText('Απλό κλικ', 601)).toBe('Έκανα το μάθημα «Απλό κλικ» — δοκίμασέ το κι εσύ!');
	});

	it('uses the query parameter name the challenge page reads', () => {
		expect(CHALLENGE_PARAM).toBe('challenge');
	});
});
