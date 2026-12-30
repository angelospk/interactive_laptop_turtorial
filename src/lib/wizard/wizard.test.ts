import { describe, expect, it } from 'vitest';
import { COMMON_CLIPS } from '$lib/guides/types';
import { allClips } from '$lib/guides/scripts';
import { WIZARD_CLIPS, type WizardStep } from './types';
import { closeWizard, lineEnded, report, startWizard, type WizardState } from './machine';
import { placeBubble, type Box, type Placement } from './placeBubble';

const steps: WizardStep[] = [
	{ id: 'a', target: 'ta', action: 'press', task: { type: 'hit', where: { n: 1 } } },
	{ id: 'b', target: 'tb', action: 'doublePress', task: { type: 'hit', where: { n: 2 } } }
];

describe('wizard machine', () => {
	it('starts on the first step, or closed when there are no steps', () => {
		expect(startWizard([])).toEqual({ steps: [], index: 0, phase: 'closed', clip: null });
		expect(startWizard(steps)).toEqual({
			steps,
			index: 0,
			phase: 'step',
			clip: WIZARD_CLIPS.press
		});
	});

	it('turns a matching action into success with the shared «well done» line', () => {
		const start = startWizard(steps);
		const next = report(start, { type: 'hit', n: 2 });
		expect(next).toBe(start); // wrong `where` does not apply
		const success: WizardState = report(start, { type: 'hit', n: 1 });
		expect(success).toMatchObject({ index: 0, phase: 'success', clip: COMMON_CLIPS.done[0] });
	});

	it('goes straight on from a quiet step without «Μπράβο»', () => {
		const quietSteps: WizardStep[] = [
			{
				id: 'pick',
				target: 'piece',
				action: 'drag',
				quiet: true,
				task: { type: 'drag-start', where: { pieceId: 'p1' } }
			},
			{
				id: 'drop',
				target: 'zone',
				action: 'drop',
				task: { type: 'dropped', where: { pieceId: 'p1', ok: true } }
			}
		];
		const next = report(startWizard(quietSteps), { type: 'drag-start', pieceId: 'p1' });
		expect(next).toEqual({
			steps: quietSteps,
			index: 1,
			phase: 'step',
			clip: WIZARD_CLIPS.drop
		});
	});

	it('finishes even on a single quiet step', () => {
		const quietLast: WizardStep[] = [
			{ id: 'one', target: 't', action: 'press', quiet: true, task: { type: 'hit' } }
		];
		expect(report(startWizard(quietLast), { type: 'hit' })).toMatchObject({
			phase: 'success',
			clip: WIZARD_CLIPS.finish
		});
	});

	it('shows the calm retry line, then returns to the same step when it ends', () => {
		const retrySteps: WizardStep[] = [
			{
				id: 'drop',
				target: 'zone',
				action: 'drop',
				task: { type: 'dropped', where: { ok: true } },
				retryOn: [{ type: 'dropped', where: { ok: false } }]
			}
		];
		const start = startWizard(retrySteps);
		const retry = report(start, { type: 'dropped', ok: false });
		expect(retry).toMatchObject({ index: 0, phase: 'retry', clip: WIZARD_CLIPS.retry });
		expect(lineEnded(retry)).toEqual(start);
	});

	it('can still succeed while the retry line is playing', () => {
		const retrySteps: WizardStep[] = [
			{
				id: 'drop',
				target: 'zone',
				action: 'drop',
				task: { type: 'dropped', where: { ok: true } },
				retryOn: [{ type: 'dropped', where: { ok: false } }]
			}
		];
		const retry = report(startWizard(retrySteps), { type: 'dropped', ok: false });
		expect(report(retry, { type: 'dropped', ok: true })).toMatchObject({
			phase: 'success',
			clip: WIZARD_CLIPS.finish
		});
	});

	it('moves on when a «well done» line ends, but the last line stays', () => {
		const success = report(startWizard(steps), { type: 'hit', n: 1 });
		const second = lineEnded(success);
		expect(second).toEqual({
			steps,
			index: 1,
			phase: 'step',
			clip: WIZARD_CLIPS.doublePress
		});
		const done = report(second, { type: 'hit', n: 2 });
		expect(done).toMatchObject({ phase: 'success', clip: WIZARD_CLIPS.finish });
		expect(lineEnded(done)).toBe(done);
		expect(lineEnded(second)).toBe(second);
	});

	it('lets a quick learner do the next action while «Μπράβο» still plays', () => {
		const success = report(startWizard(steps), { type: 'hit', n: 1 });
		const ignored = report(success, { type: 'something-else' });
		expect(ignored).toBe(success);
		const ahead = report(success, { type: 'hit', n: 2 });
		expect(ahead).toMatchObject({ index: 1, phase: 'success', clip: WIZARD_CLIPS.finish });
	});

	it('lets a quiet next step run ahead during «Μπράβο»', () => {
		const aheadSteps: WizardStep[] = [
			{ id: 'a', target: 'ta', action: 'press', task: { type: 'hit', where: { n: 1 } } },
			{
				id: 'b',
				target: 'tb',
				action: 'drag',
				quiet: true,
				task: { type: 'hit', where: { n: 2 } }
			},
			{ id: 'c', target: 'tc', action: 'drop', task: { type: 'hit', where: { n: 3 } } }
		];
		const success = report(startWizard(aheadSteps), { type: 'hit', n: 1 });
		const ahead = report(success, { type: 'hit', n: 2 });
		expect(ahead).toMatchObject({ index: 2, phase: 'step', clip: WIZARD_CLIPS.drop });
	});

	it('closes from the last line on the next action, or with Κλείσιμο, and stays closed', () => {
		const done = report(startWizard(steps), { type: 'hit', n: 1 });
		const second = lineEnded(done);
		const finish = report(second, { type: 'hit', n: 2 });
		const closed = report(finish, { type: 'anything' });
		expect(closed.phase).toBe('closed');
		expect(closed.clip).toBeNull();
		expect(closeWizard(closed)).toBe(closed);
		expect(report(closed, { type: 'hit', n: 1 })).toBe(closed);
		expect(lineEnded(closed)).toBe(closed);
		expect(closeWizard(finish).phase).toBe('closed');
	});
});

describe('shared wizard voice lines', () => {
	it('defines every WIZARD_CLIPS id in the guide scripts', () => {
		const clips = allClips();
		for (const id of Object.values(WIZARD_CLIPS)) {
			expect(clips.has(id), id).toBe(true);
			expect(clips.get(id)?.caption.length, id).toBeGreaterThan(0);
		}
	});
});

describe('placeBubble', () => {
	const container = { width: 800, height: 600 };
	const bubble = { width: 200, height: 100 };

	it('places the bubble under the target when there is room, centred on it', () => {
		const target: Box = { top: 100, left: 300, width: 100, height: 50 };
		const placement: Placement = placeBubble(target, container, bubble);
		expect(placement.side).toBe('below');
		expect(placement.top).toBe(100 + 50 + 16);
		expect(placement.left).toBe(250);
		expect(placement.arrowLeft).toBe(100);
	});

	it('places the bubble above the target when below has no room', () => {
		const target: Box = { top: 500, left: 300, width: 100, height: 50 };
		const placement = placeBubble(target, container, bubble);
		expect(placement.side).toBe('above');
		expect(placement.top).toBe(500 - 16 - 100);
		expect(placement.top + bubble.height).toBeLessThanOrEqual(target.top);
	});

	it('never overlaps the target when either side has room', () => {
		const targets: Box[] = [
			{ top: 0, left: 100, width: 80, height: 40 },
			{ top: 540, left: 100, width: 80, height: 40 },
			{ top: 20, left: 0, width: 80, height: 40 },
			{ top: 480, left: 700, width: 80, height: 40 }
		];
		for (const target of targets) {
			const placement = placeBubble(target, container, bubble);
			const noOverlap =
				placement.side === 'below'
					? placement.top >= target.top + target.height
					: placement.top + bubble.height <= target.top;
			expect(noOverlap, JSON.stringify(target)).toBe(true);
		}
	});

	it('clamps the bubble inside the container and the arrow inside the bubble', () => {
		const leftTarget: Box = { top: 100, left: 0, width: 40, height: 40 };
		const left = placeBubble(leftTarget, container, bubble);
		expect(left.left).toBeGreaterThanOrEqual(8);
		expect(left.arrowLeft).toBe(20);

		const rightTarget: Box = { top: 100, left: 750, width: 50, height: 40 };
		const right = placeBubble(rightTarget, container, bubble);
		expect(right.left).toBe(800 - 200 - 8);
		expect(right.arrowLeft).toBe(200 - 20);
	});
});
