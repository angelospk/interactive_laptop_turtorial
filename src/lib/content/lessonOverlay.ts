/** English text for one lesson: config path → string, e.g. `cards[0].redFlags[1]`. */
export type LessonOverlay = Record<string, string>;

const GREEK = /[\u0370-\u03ff]/;

/** Whether any text inside the value is Greek. */
export function hasGreek(value: unknown): boolean {
	return GREEK.test(JSON.stringify(value) ?? '');
}

/** `cards[0].redFlags[1]` → `['cards', 0, 'redFlags', 1]`. */
export function parsePath(path: string): (string | number)[] {
	return [...path.matchAll(/\[(\d+)\]|([^.[\]]+)/g)].map(([, index, key]) =>
		index === undefined ? key : Number(index)
	);
}

/** The value at a path, or undefined when the path does not exist. */
export function valueAt(root: unknown, path: string): unknown {
	return parsePath(path).reduce<unknown>(
		(node, key) =>
			node !== null && typeof node === 'object' && Object.hasOwn(node, key)
				? (node as Record<string | number, unknown>)[key]
				: undefined,
		root
	);
}

/**
 * A copy of the config with the overlay's strings in place. A path that does
 * not lead to a string is skipped (englishContent.test.ts reports it), so an
 * outdated overlay can never change a lesson's structure.
 */
export function applyOverlay<T>(config: T, overlay: LessonOverlay): T {
	const copy = structuredClone(config);
	for (const [path, text] of Object.entries(overlay)) {
		if (typeof valueAt(copy, path) !== 'string') continue;
		const keys = parsePath(path);
		const last = keys.pop()!;
		const parent = keys.reduce<unknown>(
			(node, key) => (node as Record<string | number, unknown>)[key],
			copy
		);
		(parent as Record<string | number, unknown>)[last] = text;
	}
	return copy;
}
