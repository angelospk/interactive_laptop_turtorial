/**
 * Pure helpers and the on-screen Greek keyboard layout for the free practice
 * playground (`/playground`).
 *
 * Kept free of Svelte runes and i18n, so the keyboard math and state
 * transitions can be unit-tested in plain Vitest (server project).
 */

export type KeyAction = 'shift' | 'caps' | 'tonos' | 'space' | 'backspace' | 'enter';

export interface GreekKeyDef {
	/** Matches `KeyboardEvent.code` where possible, so highlights follow the physical key. */
	id: string;
	label: string;
	sublabel?: string;
	lower?: string;
	upper?: string;
	action?: KeyAction;
}

/**
 * Greek keyboard rows in the Windows Greek layout, with the special keys the
 * live indicator badges talk about. Key order follows the physical keyboard.
 */
export const GREEK_KEY_ROWS: GreekKeyDef[][] = [
	[
		{ id: 'KeyQ', label: ';', lower: ';', upper: ':' },
		{ id: 'KeyW', label: 'ς', lower: 'ς', upper: 'Σ' },
		{ id: 'KeyE', label: 'ε', lower: 'ε', upper: 'Ε' },
		{ id: 'KeyR', label: 'ρ', lower: 'ρ', upper: 'Ρ' },
		{ id: 'KeyT', label: 'τ', lower: 'τ', upper: 'Τ' },
		{ id: 'KeyY', label: 'υ', lower: 'υ', upper: 'Υ' },
		{ id: 'KeyU', label: 'θ', lower: 'θ', upper: 'Θ' },
		{ id: 'KeyI', label: 'ι', lower: 'ι', upper: 'Ι' },
		{ id: 'KeyO', label: 'ο', lower: 'ο', upper: 'Ο' },
		{ id: 'KeyP', label: 'π', lower: 'π', upper: 'Π' }
	],
	[
		{ id: 'KeyA', label: 'α', lower: 'α', upper: 'Α' },
		{ id: 'KeyS', label: 'σ', lower: 'σ', upper: 'Σ' },
		{ id: 'KeyD', label: 'δ', lower: 'δ', upper: 'Δ' },
		{ id: 'KeyF', label: 'φ', lower: 'φ', upper: 'Φ' },
		{ id: 'KeyG', label: 'γ', lower: 'γ', upper: 'Γ' },
		{ id: 'KeyH', label: 'η', lower: 'η', upper: 'Η' },
		{ id: 'KeyJ', label: 'ξ', lower: 'ξ', upper: 'Ξ' },
		{ id: 'KeyK', label: 'κ', lower: 'κ', upper: 'Κ' },
		{ id: 'KeyL', label: 'λ', lower: 'λ', upper: 'Λ' },
		{ id: 'Semicolon', label: ';', sublabel: 'τόνος', action: 'tonos' }
	],
	[
		{ id: 'KeyZ', label: 'ζ', lower: 'ζ', upper: 'Ζ' },
		{ id: 'KeyX', label: 'χ', lower: 'χ', upper: 'Χ' },
		{ id: 'KeyC', label: 'ψ', lower: 'ψ', upper: 'Ψ' },
		{ id: 'KeyV', label: 'ω', lower: 'ω', upper: 'Ω' },
		{ id: 'KeyB', label: 'β', lower: 'β', upper: 'Β' },
		{ id: 'KeyN', label: 'ν', lower: 'ν', upper: 'Ν' },
		{ id: 'KeyM', label: 'μ', lower: 'μ', upper: 'Μ' },
		{ id: 'Comma', label: ',', lower: ',', upper: ',' },
		{ id: 'Period', label: '.', lower: '.', upper: '.' },
		{ id: 'Minus', label: '-', lower: '-', upper: '_' }
	],
	[
		{ id: 'ShiftLeft', label: 'Shift', sublabel: 'κεφαλαία', action: 'shift' },
		{ id: 'CapsLock', label: 'Caps Lock', sublabel: 'κεφαλαία', action: 'caps' },
		{ id: 'Space', label: 'Διάστημα', sublabel: 'Space', action: 'space' },
		{ id: 'Backspace', label: 'Σβήσιμο', sublabel: 'Backspace', action: 'backspace' },
		{ id: 'Enter', label: 'Νέα γραμμή', sublabel: 'Enter ↵', action: 'enter' }
	]
];

const KNOWN_KEY_IDS = new Set([
	...GREEK_KEY_ROWS.flatMap((row) => row.map((key) => key.id)),
	'ShiftRight',
	'NumpadEnter'
]);

/**
 * Maps a keyboard event to the on-screen key id. `code` is the physical key,
 * so the Greek layout stays highlighted even when the computer is typing in
 * another layout. Falls back to `key` for synthetic events.
 */
export function resolveKeyId(key: string, code?: string): string | null {
	if (code === 'ShiftLeft' || code === 'ShiftRight') return 'ShiftLeft';
	if (code === 'NumpadEnter') return 'Enter';
	if (code && KNOWN_KEY_IDS.has(code)) return code;

	if (key === 'Shift') return 'ShiftLeft';
	if (key === ' ' || key === 'Spacebar') return 'Space';
	if (key === ';' || key === '΄') return 'Semicolon';
	if (key === 'Caps Lock' || key === 'CapsLock') return 'CapsLock';
	if (key === 'Backspace') return 'Backspace';
	if (key === 'Enter') return 'Enter';

	if (key.length === 1) {
		for (const row of GREEK_KEY_ROWS) {
			for (const def of row) {
				if (def.lower === key || def.lower === key.toLowerCase()) return def.id;
			}
		}
		for (const row of GREEK_KEY_ROWS) {
			for (const def of row) {
				if (def.upper === key) return def.id;
			}
		}
	}

	return null;
}

/** Scroll percentage (0–100) for a list box; 0 when there is nothing to scroll. */
export function scrollProgress(
	scrollTop: number,
	scrollHeight: number,
	clientHeight: number
): number {
	const max = scrollHeight - clientHeight;
	if (!Number.isFinite(scrollTop) || !Number.isFinite(max) || max <= 0) return 0;
	const ratio = (scrollTop / max) * 100;
	return Math.min(100, Math.max(0, Math.round(ratio)));
}

export function countCharacters(text: string): number {
	return Array.from(text).length;
}

export function countWords(text: string): number {
	const trimmed = text.trim();
	return trimmed ? trimmed.split(/\s+/).length : 0;
}

export interface TextEdit {
	value: string;
	cursor: number;
}

function clampRange(text: string, start: number, end: number): { from: number; to: number } {
	const from = Math.max(0, Math.min(start, text.length));
	const to = Math.max(from, Math.min(end, text.length));
	return { from, to };
}

/** Inserts text at the selection and returns the new value and caret position. */
export function insertAtCursor(text: string, insert: string, start: number, end: number): TextEdit {
	const { from, to } = clampRange(text, start, end);
	return {
		value: text.slice(0, from) + insert + text.slice(to),
		cursor: from + insert.length
	};
}

/** Deletes the selection, or one code point before the caret when nothing is selected. */
export function backspaceAtCursor(text: string, start: number, end: number): TextEdit {
	const { from, to } = clampRange(text, start, end);
	if (to > from) {
		return { value: text.slice(0, from) + text.slice(to), cursor: from };
	}
	if (from === 0) return { value: text, cursor: 0 };
	const chars = Array.from(text.slice(0, from));
	chars.pop();
	const before = chars.join('');
	return { value: before + text.slice(from), cursor: before.length };
}

const TONOS_MAP: Record<string, string> = {
	α: 'ά',
	ε: 'έ',
	η: 'ή',
	ι: 'ί',
	ο: 'ό',
	υ: 'ύ',
	ω: 'ώ',
	Α: 'Ά',
	Ε: 'Έ',
	Η: 'Ή',
	Ι: 'Ί',
	Ο: 'Ό',
	Υ: 'Ύ',
	Ω: 'Ώ'
};

const TONOS_TEST = /[άέήίόύώΆΈΉΊΌΎΏΐΰ]/;

export function isGreekVowel(char: string): boolean {
	return Object.hasOwn(TONOS_MAP, char);
}

export function accentWithTonos(char: string): string {
	return TONOS_MAP[char] ?? char;
}

export function hasGreekTonos(text: string): boolean {
	return TONOS_TEST.test(text);
}

export interface TypedKeyOptions {
	shift: boolean;
	capsLock: boolean;
	tonosPending: boolean;
}

export interface TypedKeyResult {
	insert: string;
	tonosPending: boolean;
}

/**
 * What clicking a character key on screen inserts: Shift/Caps Lock decide the
 * case, and a pending tonos key combines with the next Greek vowel.
 */
export function resolveTypedKey(key: GreekKeyDef, options: TypedKeyOptions): TypedKeyResult {
	if (key.lower === undefined) return { insert: '', tonosPending: options.tonosPending };
	const upper = options.shift !== options.capsLock;
	const base = upper ? (key.upper ?? key.lower) : key.lower;

	if (options.tonosPending) {
		if (isGreekVowel(base)) return { insert: accentWithTonos(base), tonosPending: false };
		return { insert: '΄' + base, tonosPending: false };
	}

	return { insert: base, tonosPending: false };
}

export const PRACTICE_PROMPTS = ['Καλημέρα!', 'Αθήνα, Ελλάδα', 'Το όνομά μου είναι...'] as const;

/** Case-, accent-, spacing- and punctuation-insensitive text for prompt matching. */
export function normalizeForMatch(text: string): string {
	return text
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.replace(/[.,!;·…"'«»()-]/g, ' ')
		.toLowerCase()
		.replace(/\s+/g, ' ')
		.trim();
}

/** True when the typed text contains the prompt phrase (case and accents ignored). */
export function matchesPrompt(text: string, prompt: string): boolean {
	const needle = normalizeForMatch(prompt);
	return needle.length > 0 && normalizeForMatch(text).includes(needle);
}
