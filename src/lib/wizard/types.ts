import type { GuideTask } from '$lib/guides/types';

/** Shared spoken lines. Every id is a `## id` in docs/guides/common.script.md. */
export const WIZARD_CLIPS = {
	press: 'common.wizard.press', // Πατήστε εδώ.
	doublePress: 'common.wizard.double-press', // Πατήστε εδώ δύο φορές, γρήγορα.
	rightPress: 'common.wizard.right-press', // Πατήστε εδώ με το δεξί κουμπί.
	hover: 'common.wizard.hover', // Φέρτε το βελάκι εδώ, χωρίς να πατήσετε.
	drag: 'common.wizard.drag', // Πιάστε το από εδώ και σύρετέ το.
	drop: 'common.wizard.drop', // Αφήστε το εδώ.
	type: 'common.wizard.type', // Πατήστε εδώ και γράψτε.
	retry: 'common.wizard.retry', // Δοκιμάστε ξανά, με την ησυχία σας.
	finish: 'common.wizard.finish' // Αυτό ήταν! Συνεχίστε μόνοι σας.
} as const;

export type WizardAction = Exclude<keyof typeof WIZARD_CLIPS, 'retry' | 'finish'>;

export interface WizardStep {
	id: string;
	/** Value of `data-wizard-target` (or `data-guide`, see `attribute` on LessonWizard). */
	target: string;
	/** Picks the shared voice line. */
	action: WizardAction;
	/** On-screen text when the shared caption is too general. Shown, never spoken. */
	text?: string;
	/** The step is done when this is reported. Matched with `taskMatches`. */
	task: GuideTask;
	/** Go straight to the next step, without «Μπράβο» (picking a piece up, before dropping it). */
	quiet?: boolean;
	/** Reported events that mean "not quite": shows the calm retry line. */
	retryOn?: GuideTask[];
}
