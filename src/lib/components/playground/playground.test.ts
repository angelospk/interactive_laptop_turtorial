import { describe, expect, it } from 'vitest';
import {
	GREEK_KEY_ROWS,
	PRACTICE_PROMPTS,
	accentWithTonos,
	backspaceAtCursor,
	countCharacters,
	countWords,
	hasGreekTonos,
	insertAtCursor,
	isGreekVowel,
	matchesPrompt,
	normalizeForMatch,
	resolveKeyId,
	resolveTypedKey,
	scrollProgress,
	type GreekKeyDef
} from './helpers';

function keyById(id: string): GreekKeyDef {
	const key = GREEK_KEY_ROWS.flat().find((candidate) => candidate.id === id);
	if (!key) throw new Error(`Unknown key: ${id}`);
	return key;
}

describe('Greek keyboard layout', () => {
	it('contains the Greek letters and every special key the badges describe', () => {
		const keys = GREEK_KEY_ROWS.flat();
		const actions = keys.map((key) => key.action).filter(Boolean);
		expect(actions).toEqual(
			expect.arrayContaining(['shift', 'caps', 'tonos', 'space', 'backspace', 'enter'])
		);
		// On the Greek layout the Q key is the Greek question mark (same glyph as `;`).
		expect(keyById('KeyQ').label).toBe(';');
		for (const id of [
			'KeyW',
			'KeyE',
			'KeyR',
			'KeyT',
			'KeyY',
			'KeyU',
			'KeyI',
			'KeyO',
			'KeyP',
			'KeyA',
			'KeyS',
			'KeyD',
			'KeyF',
			'KeyG',
			'KeyH',
			'KeyJ',
			'KeyK',
			'KeyL',
			'KeyZ',
			'KeyX',
			'KeyC',
			'KeyV',
			'KeyB',
			'KeyN',
			'KeyM'
		]) {
			expect(keyById(id).label, id).toMatch(/\p{Script=Greek}/u);
		}
	});

	it('maps a physical key code to the on-screen key id', () => {
		expect(resolveKeyId('q', 'KeyQ')).toBe('KeyQ');
		expect(resolveKeyId('α', 'KeyA')).toBe('KeyA');
		expect(resolveKeyId(';', 'Semicolon')).toBe('Semicolon');
		expect(resolveKeyId('Shift', 'ShiftRight')).toBe('ShiftLeft');
		expect(resolveKeyId('Enter', 'NumpadEnter')).toBe('Enter');
		expect(resolveKeyId(' ', 'Space')).toBe('Space');
	});

	it('falls back to the key value for synthetic or code-less events', () => {
		expect(resolveKeyId('α')).toBe('KeyA');
		expect(resolveKeyId('Α')).toBe('KeyA');
		expect(resolveKeyId('ς')).toBe('KeyW');
		expect(resolveKeyId('Σ')).not.toBeNull();
		expect(resolveKeyId(';')).toBe('Semicolon');
		expect(resolveKeyId('Shift')).toBe('ShiftLeft');
		expect(resolveKeyId('Caps Lock')).toBe('CapsLock');
		expect(resolveKeyId('Backspace')).toBe('Backspace');
		expect(resolveKeyId('Enter')).toBe('Enter');
		expect(resolveKeyId('Tab')).toBeNull();
	});
});

describe('resolveTypedKey', () => {
	it('types lowercase, Shift capitals and Caps Lock capitals', () => {
		const alpha = keyById('KeyA');
		expect(resolveTypedKey(alpha, { shift: false, capsLock: false, tonosPending: false })).toEqual({
			insert: 'α',
			tonosPending: false
		});
		expect(resolveTypedKey(alpha, { shift: true, capsLock: false, tonosPending: false })).toEqual({
			insert: 'Α',
			tonosPending: false
		});
		expect(resolveTypedKey(alpha, { shift: false, capsLock: true, tonosPending: false })).toEqual({
			insert: 'Α',
			tonosPending: false
		});
		// Shift cancels Caps Lock, as on a real keyboard.
		expect(resolveTypedKey(alpha, { shift: true, capsLock: true, tonosPending: false })).toEqual({
			insert: 'α',
			tonosPending: false
		});
	});

	it('combines a pending tonos with the next Greek vowel in either case', () => {
		expect(
			resolveTypedKey(keyById('KeyA'), { shift: false, capsLock: false, tonosPending: true })
		).toEqual({ insert: 'ά', tonosPending: false });
		expect(
			resolveTypedKey(keyById('KeyI'), { shift: true, capsLock: false, tonosPending: true })
		).toEqual({ insert: 'Ί', tonosPending: false });
		expect(
			resolveTypedKey(keyById('KeyO'), { shift: false, capsLock: true, tonosPending: true })
		).toEqual({ insert: 'Ό', tonosPending: false });
		expect(
			resolveTypedKey(keyById('KeyY'), { shift: false, capsLock: false, tonosPending: true })
		).toEqual({ insert: 'ύ', tonosPending: false });
	});

	it('emits a standalone tonos before a consonant and clears the pending state', () => {
		expect(
			resolveTypedKey(keyById('KeyB'), { shift: false, capsLock: false, tonosPending: true })
		).toEqual({ insert: '΄β', tonosPending: false });
	});

	it('ignores action keys without characters', () => {
		expect(
			resolveTypedKey(keyById('Space'), { shift: false, capsLock: false, tonosPending: true })
		).toEqual({ insert: '', tonosPending: true });
	});
});

describe('Greek tonos helpers', () => {
	it('accentuates every Greek vowel in lower and upper case', () => {
		expect(accentWithTonos('α')).toBe('ά');
		expect(accentWithTonos('ε')).toBe('έ');
		expect(accentWithTonos('η')).toBe('ή');
		expect(accentWithTonos('ι')).toBe('ί');
		expect(accentWithTonos('ο')).toBe('ό');
		expect(accentWithTonos('υ')).toBe('ύ');
		expect(accentWithTonos('ω')).toBe('ώ');
		expect(accentWithTonos('Α')).toBe('Ά');
		expect(accentWithTonos('Ω')).toBe('Ώ');
		expect(accentWithTonos('β')).toBe('β');
	});

	it('recognises Greek vowels and detects tonos in text', () => {
		expect(isGreekVowel('α')).toBe(true);
		expect(isGreekVowel('Ω')).toBe(true);
		expect(isGreekVowel('β')).toBe(false);
		expect(isGreekVowel('a')).toBe(false);
		expect(hasGreekTonos('Καλημέρα')).toBe(true);
		expect(hasGreekTonos('Αθήνα')).toBe(true);
		expect(hasGreekTonos('Καλημερα')).toBe(false);
	});
});

describe('typing counters and edits', () => {
	it('counts characters by code point and words by whitespace', () => {
		expect(countCharacters('')).toBe(0);
		expect(countCharacters('αβγ')).toBe(3);
		expect(countCharacters('Γεια σου')).toBe(8);
		expect(countCharacters('🙂')).toBe(1);
		expect(countWords('')).toBe(0);
		expect(countWords('   \n\t  ')).toBe(0);
		expect(countWords('Καλημέρα κόσμε')).toBe(2);
		expect(countWords('  μία   δύο\nτρεις  ')).toBe(3);
	});

	it('inserts at the caret, replaces a selection, and clamps out-of-range positions', () => {
		expect(insertAtCursor('αβ', 'γ', 2, 2)).toEqual({ value: 'αβγ', cursor: 3 });
		expect(insertAtCursor('αβ', 'γ', 1, 1)).toEqual({ value: 'αγβ', cursor: 2 });
		expect(insertAtCursor('αβγ', 'δ', 1, 2)).toEqual({ value: 'αδγ', cursor: 2 });
		expect(insertAtCursor('αβ', '!', 99, 99)).toEqual({ value: 'αβ!', cursor: 3 });
		expect(insertAtCursor('αβ', '!', -5, -1)).toEqual({ value: '!αβ', cursor: 1 });
	});

	it('deletes the selection or one code point before the caret with Backspace', () => {
		expect(backspaceAtCursor('αβγ', 3, 3)).toEqual({ value: 'αβ', cursor: 2 });
		expect(backspaceAtCursor('αβγ', 1, 3)).toEqual({ value: 'α', cursor: 1 });
		expect(backspaceAtCursor('αβγ', 0, 0)).toEqual({ value: 'αβγ', cursor: 0 });
		expect(backspaceAtCursor('ά', 1, 1)).toEqual({ value: '', cursor: 0 });
		expect(backspaceAtCursor('🙂x', 2, 2)).toEqual({ value: 'x', cursor: 0 });
	});
});

describe('scrollProgress', () => {
	it('reports 0–100 and stays at 0 when there is nothing to scroll', () => {
		expect(scrollProgress(0, 100, 100)).toBe(0);
		expect(scrollProgress(0, 400, 200)).toBe(0);
		expect(scrollProgress(100, 400, 200)).toBe(50);
		expect(scrollProgress(200, 400, 200)).toBe(100);
		expect(scrollProgress(999, 400, 200)).toBe(100);
		expect(scrollProgress(-50, 400, 200)).toBe(0);
		expect(scrollProgress(Number.NaN, 400, 200)).toBe(0);
	});
});

describe('practice prompts', () => {
	it('offers the three friendly Greek prompts', () => {
		expect([...PRACTICE_PROMPTS]).toEqual(['Καλημέρα!', 'Αθήνα, Ελλάδα', 'Το όνομά μου είναι...']);
	});

	it('matches typed text ignoring case, accents and punctuation', () => {
		expect(normalizeForMatch('  Αθήνα,   Ελλάδα! ')).toBe('αθηνα ελλαδα');
		expect(matchesPrompt('Καλημέρα!', 'Καλημέρα!')).toBe(true);
		expect(matchesPrompt('καλημερα', 'Καλημέρα!')).toBe(true);
		expect(matchesPrompt('Καλημέρα, τι κάνετε;', 'Καλημέρα!')).toBe(true);
		expect(matchesPrompt('Αθήνα Ελλάδα', 'Αθήνα, Ελλάδα')).toBe(true);
		expect(matchesPrompt('ΑΘΗΝΑ, ΕΛΛΑΔΑ', 'Αθήνα, Ελλάδα')).toBe(true);
		expect(matchesPrompt('Το όνομά μου είναι Μαρία', 'Το όνομά μου είναι...')).toBe(true);
		expect(matchesPrompt('Το ονομα μου ειναι', 'Το όνομά μου είναι...')).toBe(true);
		expect(matchesPrompt('', 'Καλημέρα!')).toBe(false);
		expect(matchesPrompt('Γεια σου', 'Καλημέρα!')).toBe(false);
		expect(matchesPrompt('Καλημέρα!', '')).toBe(false);
	});
});
