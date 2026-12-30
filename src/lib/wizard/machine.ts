import { COMMON_CLIPS, taskMatches, type GuideEvent } from '$lib/guides/types';
import { WIZARD_CLIPS, type WizardStep } from './types';

/** Plain data, like guides/machine.ts: a transition that does not apply returns the same object. */
export interface WizardState {
	steps: readonly WizardStep[];
	index: number;
	phase: 'step' | 'retry' | 'success' | 'closed';
	clip: string | null;
}

const atStep = (steps: readonly WizardStep[], index: number): WizardState => ({
	steps,
	index,
	phase: 'step',
	clip: WIZARD_CLIPS[steps[index].action]
});

export function startWizard(steps: readonly WizardStep[]): WizardState {
	return steps.length ? atStep(steps, 0) : { steps, index: 0, phase: 'closed', clip: null };
}

/** Something happened in the lesson. */
export function report(s: WizardState, event: GuideEvent): WizardState {
	if (s.phase === 'success') {
		// The last line stays on screen until the learner carries on or closes it.
		if (s.index === s.steps.length - 1) return closeWizard(s);
		// A quick learner does the next thing while «Μπράβο» still plays.
		const ahead = report(atStep(s.steps, s.index + 1), event);
		return ahead.phase === 'success' || ahead.index > s.index + 1 ? ahead : s;
	}
	if (s.phase !== 'step' && s.phase !== 'retry') return s;
	const step = s.steps[s.index];
	if (taskMatches(step.task, event)) {
		const last = s.index === s.steps.length - 1;
		if (step.quiet && !last) return atStep(s.steps, s.index + 1);
		const clip = last ? WIZARD_CLIPS.finish : COMMON_CLIPS.done[s.index % COMMON_CLIPS.done.length];
		return { ...s, phase: 'success', clip };
	}
	if (s.phase === 'step' && step.retryOn?.some((t) => taskMatches(t, event)))
		return { ...s, phase: 'retry', clip: WIZARD_CLIPS.retry };
	return s;
}

/** The current line was heard or read. The last line waits for the learner. */
export function lineEnded(s: WizardState): WizardState {
	if (s.phase === 'retry') return atStep(s.steps, s.index);
	if (s.phase !== 'success' || s.index === s.steps.length - 1) return s;
	return atStep(s.steps, s.index + 1);
}

export function closeWizard(s: WizardState): WizardState {
	return s.phase === 'closed' ? s : { ...s, phase: 'closed', clip: null };
}
