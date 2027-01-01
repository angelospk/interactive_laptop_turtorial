import type { GuideDefinition } from './types';

export type TargetAttribute = 'data-guide' | 'data-wizard-target';

/**
 * The step's target element that is on screen. An app may render a target
 * twice, one copy per screen size; the hidden copy has no box.
 */
export function findTarget(
	root: ParentNode,
	target: string,
	attribute: TargetAttribute = 'data-guide'
): HTMLElement | null {
	for (const el of root.querySelectorAll<HTMLElement>(`[${attribute}="${target}"]`)) {
		if (el.closest('[inert], [hidden], [aria-hidden="true"]')) continue;
		const r = el.getBoundingClientRect();
		if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility === 'visible') return el;
	}
	return null;
}

// Reveal only the new step inside the demo. scrollIntoView() on the whole
// document can hide the caption or move the learner's page while they read.
export function revealGuideTarget(el: HTMLElement, root: HTMLElement) {
	for (let panel = el.parentElement; panel && panel !== root; panel = panel.parentElement) {
		if (panel.scrollHeight <= panel.clientHeight && panel.scrollWidth <= panel.clientWidth)
			continue;
		const style = getComputedStyle(panel);
		const item = el.getBoundingClientRect();
		const viewport = panel.getBoundingClientRect();
		const offset = (start: number, size: number, room: number) => {
			if (start < 0 || size >= room) return start;
			return Math.max(0, start + size - room);
		};
		if (['auto', 'scroll'].includes(style.overflowY)) {
			panel.scrollTop += offset(
				item.top - viewport.top - panel.clientTop,
				item.height,
				panel.clientHeight
			);
		}
		if (['auto', 'scroll'].includes(style.overflowX)) {
			panel.scrollLeft += offset(
				item.left - viewport.left - panel.clientLeft,
				item.width,
				panel.clientWidth
			);
		}
	}
}

/**
 * The demo starts from `simConfig`. When the guide had to put it back (the
 * learner closed the app the steps point at), it starts from `resumeConfig`,
 * so the app is open again.
 */
export const simConfigFor = (guide: GuideDefinition, epoch: number) =>
	(epoch > 0 && guide.resumeConfig) || guide.simConfig;

/** Resolves true once `target` is on screen, or false after `ms`. */
export async function waitForTarget(root: ParentNode, target: string, ms: number) {
	const until = Date.now() + ms;
	while (!findTarget(root, target)) {
		if (Date.now() >= until) return false;
		await new Promise((r) => setTimeout(r, 100));
	}
	return true;
}
