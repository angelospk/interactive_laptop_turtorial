<script lang="ts">
	import { onMount } from 'svelte';
	import type { Lesson } from '$lib/db/schema';
	import LessonTemplate from '../LessonTemplate.svelte';
	import LessonWizard from '../LessonWizard.svelte';
	import { Button } from '$lib/components/ui/button';
	import type { WizardStep } from '$lib/wizard/types';
	import * as m from '$lib/paraglide/messages.js';
	import {
		coerceVariant,
		DOUBLE_CLICK_THEMES,
		type DoubleClickTheme
	} from '$lib/lessons/gameConfig';
	import { localize } from '$lib/i18n/ui';

	interface Props {
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}

	let { lesson, onComplete, onBack }: Props = $props();

	const config = lesson.config as {
		targetCount: number;
		timeLimit: number;
		theme?: string;
		instructions?: string;
	};
	const targetCount = config.targetCount || 5;
	const theme = coerceVariant(config.theme, DOUBLE_CLICK_THEMES, 'default');

	// Theme assets
	const themes: Record<DoubleClickTheme, { icon: string; label: string; bgClass: string }> = {
		default: {
			icon: '📂',
			label: localize('Φάκελος', 'Folder'),
			bgClass: 'bg-slate-50'
		},
		chests: {
			icon: '🏴‍☠️', // Or a chest image if available
			label: localize('Θησαυρός', 'Treasure chest'),
			bgClass: 'bg-yellow-50'
		}
	} satisfies Record<DoubleClickTheme, unknown>;
	let currentTheme = $derived(themes[theme] || themes.default);

	let score = $state(0);
	let successfulClicks = $state(0);

	let isComplete = $state(false);
	// The exercise is live from the moment it opens. The old "Έναρξη" gate was a
	// button an elderly learner had to find before anything responded, and it sat
	// below the fold on a laptop screen. `timeLimit` stays in the config contract
	// for the 218 seeded lessons but no longer runs a clock, scores, or ends a
	// lesson — being slow is not failing.

	let targets = $state<{ id: number; x: number; y: number; opened: boolean }[]>([]);
	let firstUnopenedId = $derived(targets.find((t) => !t.opened)?.id ?? null);

	const wizardSteps: WizardStep[] = [
		{
			id: 'first',
			target: 'dblclick-target',
			action: 'doublePress',
			task: { type: 'double-click-hit' },
			retryOn: [{ type: 'single-click' }]
		}
	];
	let area = $state<HTMLElement>();
	let wizard = $state<ReturnType<typeof LessonWizard>>();
	let wizardOpen = $state(false);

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
		pendingSingleClick = null;
	}

	function generateTargets() {
		const newTargets = [];
		for (let i = 0; i < targetCount; i++) {
			newTargets.push({
				id: i,
				x: Math.random() * 80 + 10,
				y: Math.random() * 70 + 10,
				opened: false
			});
		}
		targets = newTargets;
	}

	function startGame() {
		generateTargets();
	}

	// A double-click arrives as click, click, dblclick. Judging the first click
	// straight away would show the retry line to a learner doing it right.
	const SINGLE_CLICK_WAIT = 600;
	let pendingSingleClick: number | null = null;

	function cancelPendingSingleClick() {
		if (pendingSingleClick === null) return;
		clearTimeout(pendingSingleClick);
		timers = timers.filter((t) => t !== pendingSingleClick);
		pendingSingleClick = null;
	}

	function handleSingleClick() {
		if (isComplete || pendingSingleClick !== null) return;
		pendingSingleClick = later(() => {
			pendingSingleClick = null;
			wizard?.report({ type: 'single-click' });
		}, SINGLE_CLICK_WAIT);
	}

	function handleDoubleClick(id: number) {
		if (isComplete) return;
		cancelPendingSingleClick();

		const target = targets.find((t) => t.id === id);
		if (target && !target.opened) {
			target.opened = true;
			successfulClicks++;
			wizard?.report({ type: 'double-click-hit' });

			// Accuracy only, on the same 0-100 scale the learner sees. Adding a
			// rounded slice per target drifted off 100 for counts like 3.
			score = Math.round((successfulClicks / targetCount) * 100);

			if (successfulClicks >= targetCount) {
				endGame();
			}
		}
	}

	function endGame() {
		isComplete = true;

		const finalScore = Math.min(100, Math.round((successfulClicks / targetCount) * 100));

		later(() => {
			onComplete(finalScore);
		}, 2000);
	}

	onMount(() => {
		startGame();
		return clearTimers;
	});
</script>

<LessonTemplate {lesson} {onBack}>
	<div class="dbl-lesson {currentTheme.bgClass} h-full rounded-lg transition-colors duration-500">
		{#if isComplete}
			<div class="complete-screen">
				<h2 class="mb-2 text-3xl font-bold text-green-600">
					✓ {m.lesson_complete?.() || localize('Ολοκληρώθηκε', 'Completed')}!
				</h2>
				<p class="mb-2 text-xl">
					{m.successful_hovers?.() || localize('Επιτυχίες', 'Successes')}: {successfulClicks}/{targetCount}
				</p>
				<p class="text-lg text-slate-500">
					{m.final_score?.() || localize('Βαθμολογία', 'Score')}: {score}
				</p>
			</div>
		{:else}
			<div class="game-ui">
				<p class="mx-4 mt-4 text-center text-lg font-semibold text-slate-700">
					{config.instructions ||
						localize(
							'Κάντε διπλό κλικ για να ανοίξετε τα αντικείμενα.',
							'Double-click to open the items.'
						)}
				</p>
				<div
					class="hud mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white/80 p-4 shadow-sm backdrop-blur"
				>
					<div class="font-bold text-slate-700">
						{m.progress?.() || localize('Πρόοδος', 'Progress')}: {successfulClicks}/{targetCount}
					</div>
					<div class="font-bold text-green-600">
						{m.score?.() || localize('Σκορ', 'Score')}: {score}
					</div>
					<Button variant="outline" class="min-h-12" onclick={() => (wizardOpen = true)}>
						{localize('Δείξτε μου πώς', 'Show me how')}
					</Button>
				</div>
				<div
					class="game-area relative m-4 flex-1 overflow-hidden rounded-lg border-2 border-slate-200/50"
					bind:this={area}
				>
					{#each targets as target (target.id)}
						<button
							class="absolute flex flex-col items-center gap-2 transition-transform select-none hover:scale-110 focus:outline-none"
							style="left: {target.x}%; top: {target.y}%;"
							data-wizard-target={!target.opened && target.id === firstUnopenedId
								? 'dblclick-target'
								: undefined}
							onclick={handleSingleClick}
							ondblclick={() => handleDoubleClick(target.id)}
						>
							<div
								class="text-5xl drop-shadow-md filter transition-all duration-300 {target.opened
									? 'scale-90 opacity-50 grayscale'
									: ''}"
							>
								{#if target.opened}
									{theme === 'chests' ? '💰' : '📂'}
								{:else}
									{theme === 'chests' ? '📦' : '📁'}
								{/if}
							</div>
							<span class="rounded bg-white/80 px-2 text-xs font-medium text-slate-700">
								{target.opened ? localize('Ανοιχτό', 'Open') : currentTheme.label}
							</span>
						</button>
					{/each}
					<LessonWizard
						bind:this={wizard}
						bind:open={wizardOpen}
						container={area}
						steps={wizardSteps}
						lessonId={lesson.id}
					/>
				</div>
			</div>
		{/if}
	</div>
</LessonTemplate>

<style>
	.dbl-lesson {
		height: 100%;
	}
	.complete-screen {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 400px;
		background: white;
		border-radius: 12px;
		padding: 2rem;
	}
	.game-ui {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		height: 100%;
	}
	.hud {
		display: flex;
		justify-content: space-around;
		padding: 1rem;
		background: white;
		border-radius: 8px;
	}
	.game-area {
		flex: 1;
		position: relative;
		background: rgba(255, 255, 255, 0.5);
		border-radius: 8px;
		min-height: 400px;
	}
</style>
