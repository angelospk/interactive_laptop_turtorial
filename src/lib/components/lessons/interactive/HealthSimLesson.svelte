<script lang="ts">
	import type { Lesson } from '$lib/db/schema';
	import { onDestroy } from 'svelte';
	import LessonTemplate from '../LessonTemplate.svelte';
	import HealthApp from '$lib/components/apps/HealthApp.svelte';
	import { parseHealthSimConfig, matchHealthGoal } from '$lib/lessons/healthSim';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { localize } from '$lib/i18n/ui';

	/**
	 * Goal-driven health-services simulation (issue B2). Self-contained: the goal
	 * matcher lives in `healthSim.ts`, so this wrapper does not depend on the
	 * shared goalHandlers registry having been wired. Mirrors MacSimLesson's
	 * gentle-scoring UX: 100 with no wrong taps, 80 otherwise, hint after 2 misses.
	 */
	interface Props {
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}

	let { lesson, onComplete, onBack }: Props = $props();

	const config = $derived(parseHealthSimConfig(lesson.config));

	const feedback = getPracticeFeedback();
	let wrongTaps = $state(0);
	let showHint = $state(false);
	let done = $state(false);
	let statusMessage = $state('');

	let completeTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(completeTimer));

	function scoreFor(wrong: number): number {
		return wrong === 0 ? 100 : 80;
	}

	function succeed() {
		done = true;
		statusMessage =
			config.successMessage ?? localize('Μπράβο! Τα καταφέρατε.', 'Well done! You did it.');
		clearTimeout(completeTimer);
		completeTimer = setTimeout(() => onComplete(scoreFor(wrongTaps)), 900);
	}

	function miss(message: string) {
		feedback.miss();
		wrongTaps += 1;
		statusMessage = message;
		if (wrongTaps >= 2) showHint = true;
	}

	function progress() {
		statusMessage = '';
		showHint = false;
		feedback.progress();
	}

	/** Single entry point for every semantic event HealthApp emits. */
	function dispatch(action: string, data: Record<string, unknown> = {}) {
		if (done) return;
		if (matchHealthGoal(config, action, data)) {
			succeed();
			return;
		}

		if (action === 'health-wrong-message') {
			miss(
				localize(
					'Αυτό είναι μήνυμα από φίλη. Ανοίξτε το επίσημο μήνυμα με τον κωδικό της συνταγής.',
					'This is a message from a friend. Open the official message with the prescription code.'
				)
			);
		} else if (action === 'health-wrong-section') {
			miss(
				localize(
					'Όχι εδώ. Πατήστε «Οι συνταγές μου» για να δείτε τα φάρμακά σας.',
					'Not here. Press "My prescriptions" to see your medicines.'
				)
			);
		} else if (action === 'health-appointment-booked') {
			// Only fires here when a targetSlotId is set and the wrong slot was picked.
			miss(
				localize(
					'Διαλέξτε την ώρα που ζητά το μάθημα και πατήστε ξανά «Κλείσε ραντεβού».',
					'Pick the time the lesson asks for and press "Book appointment" again.'
				)
			);
		}
	}
</script>

<LessonTemplate {lesson} {onBack}>
	<div class="flex flex-col items-center gap-4 py-4">
		<p class="max-w-xl text-center text-lg font-semibold text-foreground">{config.prompt}</p>

		<div class="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
			<HealthApp {config} onAction={dispatch} onProgress={progress} disabled={done} />
		</div>

		<p
			class={[
				'min-h-[1.75rem] max-w-xl text-center text-base font-medium',
				done ? 'text-emerald-700' : 'text-amber-800'
			]}
			role="status"
			aria-live="polite"
		>
			{statusMessage}
		</p>

		{#if showHint && !done && config.hint}
			<p class="max-w-xl text-center text-base text-muted-foreground">{config.hint}</p>
		{/if}
	</div>
</LessonTemplate>
