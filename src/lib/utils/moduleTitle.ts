/**
 * Titles of modules still being tried out end in "[BETA]". The tag means nothing
 * to somebody learning to use a mouse, so the page says it in words instead.
 */
export function splitTrialTitle(title: string): { title: string; trial: boolean } {
	const clean = title.replace(/\s*\[BETA\]\s*$/, '');
	return { title: clean, trial: clean !== title };
}
