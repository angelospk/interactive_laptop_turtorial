<script lang="ts">
	import { onMount } from 'svelte';
	import type { Lesson } from '$lib/db/schema';
	import LessonTemplate from '../LessonTemplate.svelte';
	import LessonWizard from '../LessonWizard.svelte';
	import { Button } from '$lib/components/ui/button';
	import type { WizardStep } from '$lib/wizard/types';
	import * as m from '$lib/paraglide/messages.js';
	import { localize } from '$lib/i18n/ui';

	interface Props {
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}

	let { lesson, onComplete, onBack }: Props = $props();

	const config = lesson.config as {
		scrollDistance: number;
		timeLimit: number;
		gameMode?: boolean;
		instructions?: string;
	};

	const targetDistance = config.scrollDistance || 200;

	let scrollY = $state(0);
	let progress = $derived(Math.min(100, (scrollY / targetDistance) * 100));
	// Live from the moment it opens: the old "Έναρξη" gate was a button the learner
	// had to find first, and the clock could fail them for being slow. `timeLimit`
	// stays in the config contract but drives nothing.
	let isComplete = $state(false);

	const wizardSteps: WizardStep[] = [
		{
			id: 'first',
			target: 'scroll-area',
			action: 'hover',
			text: localize('Κυλήστε προς τα κάτω με τη ροδέλα του ποντικιού ή με το δάχτυλο.'),
			task: { type: 'scrolled' }
		}
	];
	let area = $state<HTMLElement>();
	let wizard = $state<ReturnType<typeof LessonWizard>>();
	let wizardOpen = $state(false);
	let wizardReported = false;

	function openWizard() {
		wizardReported = false;
		wizardOpen = true;
	}

	function reportScrolled() {
		if (!wizardOpen || wizardReported) return;
		wizardReported = true;
		wizard?.report({ type: 'scrolled' });
	}

	// Every deferred callback is tracked so leaving the lesson cancels it. An
	// uncancelled one fires from a destroyed component into the runner, which
	// reads whatever lesson is on screen *now* and marks that one complete.
	let timers: number[] = [];

	function later(fn: () => void, ms: number) {
		const id = window.setTimeout(() => {
			timers = timers.filter((t) => t !== id);
			fn();
		}, ms);
		timers.push(id);
		return id;
	}

	function clearTimers() {
		for (const id of timers) clearTimeout(id);
		timers = [];
	}

	function handleScroll(e: UIEvent) {
		const target = e.target as HTMLElement;
		scrollY = target.scrollTop;
		reportScrolled();

		if (scrollY >= targetDistance && !isComplete) {
			endGame();
		}
	}

	function endGame() {
		isComplete = true;
		const success = scrollY >= targetDistance;
		const score = success ? 100 : Math.round(progress);

		later(() => {
			onComplete(score);
		}, 2000);
	}

	onMount(() => {
		// Nothing to arm: the scroll area is live as soon as it renders — only the
		// deferred result callback needs cancelling when the learner moves on.
		return clearTimers;
	});
</script>

<LessonTemplate {lesson} {onBack}>
	<div class="scroll-lesson flex h-full flex-col">
		{#if isComplete}
			<div
				class="complete-screen flex flex-1 flex-col items-center justify-center rounded-lg bg-white p-8"
			>
				<h2 class="mb-2 text-3xl font-bold text-green-600">
					✓ {m.lesson_complete?.() || localize('Ολοκληρώθηκε', 'Completed')}!
				</h2>
				<p class="text-lg text-slate-500">
					{m.final_score?.() || localize('Βαθμολογία', 'Score')}: {scrollY >= targetDistance
						? 100
						: Math.round(progress)}
				</p>
			</div>
		{:else}
			<div
				class="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-t-lg bg-blue-600 p-4 text-white"
			>
				<div class="font-bold">
					{config.instructions ||
						localize('Κυλήστε μέχρι το τέλος της σελίδας.', 'Scroll to the bottom of the page.')}
				</div>
				<div class="flex items-center gap-3">
					<div class="font-mono">
						{m.progress?.() || localize('Πρόοδος', 'Progress')}: {Math.round(progress)}%
					</div>
					<Button variant="outline" class="min-h-12" onclick={openWizard}>
						{localize('Δείξτε μου πώς', 'Show me how')}
					</Button>
				</div>
			</div>

			<!-- Scroll Container -->
			<div class="relative min-h-0 flex-1">
				<div
					class="absolute inset-0 overflow-y-auto scroll-smooth bg-slate-100"
					bind:this={area}
					data-wizard-target="scroll-area"
					onscroll={handleScroll}
				>
					<div class="space-y-8 p-8">
						<div class="py-12 text-center">
							<div class="mb-4 text-6xl">⬇️</div>
							<h3 class="text-2xl font-bold text-slate-700">Start Scrolling!</h3>
						</div>

						{#each { length: 10 }, i (i)}
							<div
								class="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
							>
								<div class="mb-4 h-4 w-3/4 rounded bg-slate-200"></div>
								<div class="space-y-2">
									<div class="h-3 w-full rounded bg-slate-100"></div>
									<div class="h-3 w-full rounded bg-slate-100"></div>
									<div class="h-3 w-5/6 rounded bg-slate-100"></div>
								</div>
								<div class="mt-8 flex justify-center text-4xl text-slate-300">
									{i % 2 === 0 ? '🌳' : '🌲'}
								</div>
							</div>
						{/each}

						<!-- Goal Line -->
						<div
							class="relative mt-24 border-t-4 border-dashed border-green-500 py-12 text-center"
							style="margin-top: {targetDistance / 2}px"
						>
							<div
								class="absolute -top-6 left-1/2 -translate-x-1/2 rounded-full border border-green-300 bg-green-100 px-4 py-1 font-bold text-green-700"
							>
								FINISH LINE
							</div>
							<div class="animate-bounce text-6xl">🏆</div>
							<h2 class="mt-4 text-3xl font-bold text-green-700">You made it!</h2>
						</div>

						<!-- Extra space to ensure scrolling past goal -->
						<div class="h-[300px]"></div>
					</div>
				</div>
				<LessonWizard
					bind:this={wizard}
					bind:open={wizardOpen}
					container={area}
					steps={wizardSteps}
					lessonId={lesson.id}
				/>
			</div>
		{/if}
	</div>
</LessonTemplate>

<style>
</style>
