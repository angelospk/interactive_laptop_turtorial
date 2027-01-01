import { tick } from 'svelte';
import { WIZARD_CLIPS, type WizardAction } from './types';

/** Simulators describe the next available control. The coach never performs the action. */
const simulations = new Set([
	'desktop-simulation',
	'browser',
	'file-explorer',
	'window-management',
	'mac-simulation',
	'mobile-sim',
	'gov-simulation',
	'health-simulation',
	'mail-practice',
	'ai-practice'
]);

export function hasSimulationCoach(type: string): boolean {
	return simulations.has(type);
}

export type CoachTarget = { element: HTMLElement; text: string; clip: string };

export function nextControl(root: HTMLElement): CoachTarget | null {
	// Dialogs are portalled next to the stage (or into document.body).
	const portal = root.ownerDocument.querySelector<HTMLElement>(
		'[data-slot="dialog-content"][data-state="open"]'
	);
	for (const element of (portal ?? root).querySelectorAll<HTMLElement>('[data-coach]')) {
		const text = element.dataset.coach?.trim();
		if (
			!text ||
			element.closest('[inert], [hidden], [aria-hidden=true], [aria-disabled=true]') ||
			element.matches(':disabled') ||
			!element.getClientRects().length ||
			getComputedStyle(element).visibility !== 'visible'
		)
			continue;
		const action = element.dataset.coachAction as WizardAction | undefined;
		const clip =
			element.dataset.coachClip ||
			(action && Object.hasOwn(WIZARD_CLIPS, action) ? WIZARD_CLIPS[action] : WIZARD_CLIPS.press);
		return { element, text, clip };
	}
	return null;
}

/** Refresh only while guidance is open. Group changes from a single action into one paint. */
export function watchControl(root: HTMLElement, changed: (next: CoachTarget | null) => void) {
	let current: CoachTarget | null = null;
	let frame = 0;
	function measure() {
		frame = 0;
		const next = nextControl(root);
		if (
			next?.element === current?.element &&
			next?.text === current?.text &&
			next?.clip === current?.clip
		)
			return;
		current?.element.removeAttribute('data-coach-current');
		current = next;
		changed(next);
		if (next) {
			next.element.setAttribute('data-coach-current', '');
			// A second line of guidance reduces the available height. Reveal once after
			// that layout has settled, without fighting later scrolls by the learner.
			void tick().then(() => {
				if (current !== next || !next.element.isConnected) return;
				next.element.scrollIntoView({
					block: next.element.closest('.phone.flat') ? 'center' : 'nearest',
					inline: 'nearest',
					behavior: 'instant'
				});
			});
		}
	}
	function schedule() {
		if (!frame) frame = requestAnimationFrame(measure);
	}
	const observer = new MutationObserver(schedule);
	observer.observe(root.ownerDocument.body, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: [
			'data-state',
			'data-coach',
			'data-coach-clip',
			'data-coach-action',
			'hidden',
			'disabled',
			'aria-disabled',
			'aria-hidden',
			'inert',
			'class',
			'style'
		]
	});
	window.addEventListener('resize', schedule);
	measure();
	return () => {
		observer.disconnect();
		window.removeEventListener('resize', schedule);
		cancelAnimationFrame(frame);
		current?.element.removeAttribute('data-coach-current');
		current = null;
	};
}
