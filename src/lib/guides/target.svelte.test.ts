import { describe, it, expect, afterEach } from 'vitest';
import { findTarget, revealGuideTarget, simConfigFor, waitForTarget } from './target';
import type { GuideDefinition } from './types';

// A target can render twice, one copy per screen size (a sidebar button on a
// wide screen, a floating one on a phone). The guide must use the one on screen.

describe('findTarget', () => {
	afterEach(() => (document.body.innerHTML = ''));

	it('reveals the requested item in its own scroller and ignores inert backgrounds', () => {
		document.body.innerHTML = `
			<div id="root">
				<button inert data-guide="reply">Inactive</button>
				<div id="panel" style="height:100px; overflow:auto">
					<div style="height:400px"></div>
					<button data-guide="reply">Reply</button>
				</div>
			</div>`;
		const root = document.getElementById('root')!;
		const panel = document.getElementById('panel')!;
		const target = findTarget(root, 'reply')!;
		expect(target.textContent).toBe('Reply');
		revealGuideTarget(target, root);
		expect(panel.scrollTop).toBeGreaterThan(300);
		expect(target.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			panel.getBoundingClientRect().bottom + 1
		);
	});

	it('skips a hidden copy and returns the visible one', () => {
		document.body.innerHTML = `
			<div id="root">
				<button data-guide="compose" id="hidden" style="display:none">A</button>
				<button data-guide="compose" id="shown">B</button>
			</div>`;
		const root = document.getElementById('root')!;
		expect(findTarget(root, 'compose')?.id).toBe('shown');
	});

	it('returns null when every copy is hidden or missing', () => {
		document.body.innerHTML = `<div id="root"><b data-guide="x" style="display:none">x</b></div>`;
		const root = document.getElementById('root')!;
		expect(findTarget(root, 'x')).toBeNull();
		expect(findTarget(root, 'y')).toBeNull();
	});

	it('finds targets by data-wizard-target when asked', () => {
		document.body.innerHTML = `
			<div id="root">
				<button data-wizard-target="click-target" id="wizard">W</button>
			</div>`;
		const root = document.getElementById('root')!;
		expect(findTarget(root, 'click-target')).toBeNull();
		expect(findTarget(root, 'click-target', 'data-wizard-target')?.id).toBe('wizard');
	});

	it('keeps the two attributes separate', () => {
		document.body.innerHTML = `
			<div id="root">
				<button data-guide="a" id="guide">G</button>
				<button data-wizard-target="a" id="wizard">W</button>
			</div>`;
		const root = document.getElementById('root')!;
		expect(findTarget(root, 'a', 'data-guide')?.id).toBe('guide');
		expect(findTarget(root, 'a', 'data-wizard-target')?.id).toBe('wizard');
	});
});

// A target can show up a moment after its step opens (a call's mute button
// appears once the call connects): the guide waits before it resets the demo.
describe('waitForTarget', () => {
	afterEach(() => (document.body.innerHTML = ''));

	it('finds a target that appears a moment later', async () => {
		document.body.innerHTML = `<div id="root"></div>`;
		const root = document.getElementById('root')!;
		setTimeout(() => (root.innerHTML = `<button data-guide="mute">M</button>`), 300);
		await expect(waitForTarget(root, 'mute', 2000)).resolves.toBe(true);
	});

	it('gives up after the wait', async () => {
		document.body.innerHTML = `<div id="root"></div>`;
		const root = document.getElementById('root')!;
		await expect(waitForTarget(root, 'mute', 300)).resolves.toBe(false);
	});
});

describe('simConfigFor', () => {
	const guide = {
		simConfig: { initialApps: [] },
		resumeConfig: { initialApps: ['email'] }
	} as unknown as GuideDefinition;

	it('starts from simConfig and, after a reset, from resumeConfig', () => {
		expect(simConfigFor(guide, 0)).toEqual({ initialApps: [] });
		expect(simConfigFor(guide, 1)).toEqual({ initialApps: ['email'] });
	});

	it('falls back to simConfig when the guide has no resumeConfig', () => {
		const plain = { simConfig: { a: 1 } } as unknown as GuideDefinition;
		expect(simConfigFor(plain, 3)).toEqual({ a: 1 });
	});
});
