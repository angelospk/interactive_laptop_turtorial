<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { RadioGroup } from 'bits-ui';
	import { tick } from 'svelte';
	import { CircleCheck, CircleX } from 'lucide-svelte';
	import type { Lesson } from '$lib/db/schema';
	import * as m from '$lib/paraglide/messages.js';
	import { localize } from '$lib/i18n/ui';
	import type { WizardStep } from '$lib/wizard/types';
	import LessonWizard from '../LessonWizard.svelte';

	let { lesson, onComplete, onBack } = $props<{
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}>();

	// Config: { questions: [{id: "q1", text: "...", options: [...]}, ...] }
	type QuizOption = { id: string; text: string; correct?: boolean };
	type QuizQuestion = {
		id?: string;
		text?: string;
		question?: string;
		options: QuizOption[];
		explanation?: string;
	};
	const config = lesson.config as Partial<QuizQuestion> & { questions?: QuizQuestion[] };
	const questions = (config.questions || [config]) as QuizQuestion[]; // Fallback for single question config

	let currentQuestionIndex = $state(0);
	// '', not undefined: RadioGroup's value has a fallback and Svelte refuses to
	// bind undefined to it, which crashed every quiz on open.
	let selectedOption = $state('');
	let submitted = $state(false);
	let isCorrect = $state(false);
	let score = $state(0);
	let quizComplete = $state(false);

	let currentQuestion = $derived(questions[currentQuestionIndex]);

	function t(key: string) {
		const messages = m as unknown as Record<string, (() => string) | undefined>;
		return messages[key]?.() || key;
	}

	// Greek capitals for the rows, as on a printed quiz: Α, Β, Γ, Δ.
	const letters = localize('ΑΒΓΔΕΖΗΘ', 'ABCDEFGH');

	const wizardSteps: WizardStep[] = [
		{
			id: 'answer',
			target: 'quiz-option',
			action: 'press',
			// Its own words: the shared «Πατήστε εδώ» would point at one answer as the right one.
			text: localize(
				'Διαβάστε όλες τις απαντήσεις. Μετά πατήστε αυτή που σας φαίνεται σωστή.',
				'Read all the answers. Then press the one you think is right.'
			),
			task: { type: 'answer-picked' }
		}
	];
	let area = $state<HTMLElement>();
	// Picking an answer closes the helper instead of finishing it: its «Πολύ ωραία!»
	// would sound like "correct" before the answer is submitted.
	let wizardOpen = $state(false);

	// Each step replaces the control that was just pressed; focus goes to what
	// came in its place, so the keyboard and a screen reader follow.
	let questionEl = $state<HTMLElement | null>(null);
	let feedbackEl = $state<HTMLElement | null>(null);
	let doneEl = $state<HTMLElement | null>(null);
	const focusAfterUpdate = (el: () => HTMLElement | null) => tick().then(() => el()?.focus());

	function handleSubmit() {
		if (!selectedOption) return;

		const option = currentQuestion.options.find((o) => o.id === selectedOption);
		submitted = true;
		isCorrect = !!option?.correct;

		if (isCorrect) score++;
		focusAfterUpdate(() => feedbackEl);
	}

	function handleNext() {
		if (currentQuestionIndex < questions.length - 1) {
			currentQuestionIndex++;
			selectedOption = '';
			submitted = false;
			isCorrect = false;
			focusAfterUpdate(() => questionEl);
		} else {
			finishQuiz();
		}
	}

	// The result is reported after a short pause; if the learner leaves first,
	// it must not fire from a destroyed component.
	let finishTimer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => () => clearTimeout(finishTimer));

	function finishQuiz() {
		quizComplete = true;
		focusAfterUpdate(() => doneEl);
		const finalScore = Math.round((score / questions.length) * 100);
		finishTimer = setTimeout(() => {
			onComplete(finalScore);
		}, 1500);
	}

	function handleRetry() {
		submitted = false;
		selectedOption = '';
		isCorrect = false;
		focusAfterUpdate(() => questionEl);
	}
</script>

<div class="flex min-h-full w-full justify-center bg-desk p-2 sm:p-4">
	<div
		class="flex w-full max-w-2xl flex-col self-start rounded-[14px] border border-hairline bg-card text-foreground"
	>
		<header
			class="flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2 border-b border-hairline px-4 py-3 sm:px-6"
		>
			<p class="text-lg font-semibold text-brand">{t('quiz_title')}</p>
			{#if questions.length > 1 && !quizComplete}
				<p class="text-base text-muted-foreground tabular-nums">
					{localize('Ερώτηση', 'Question')}
					{currentQuestionIndex + 1}
					{localize('από', 'of')}
					{questions.length}
				</p>
			{/if}
			{#if !quizComplete && !submitted}
				<Button
					variant="outline"
					class="ml-auto min-h-12 text-base"
					onclick={() => (wizardOpen = true)}
				>
					{localize('Δείξτε μου πώς', 'Show me how')}
				</Button>
			{/if}
		</header>

		<div bind:this={area} class="relative space-y-6 px-4 py-6 sm:px-6">
			{#if !quizComplete}
				<h2
					bind:this={questionEl}
					tabindex="-1"
					id="quiz-question"
					class="text-2xl leading-snug font-semibold focus-visible:outline-none"
				>
					{t(currentQuestion.text || currentQuestion.question || '')}
				</h2>

				<RadioGroup.Root
					bind:value={selectedOption}
					onValueChange={() => (wizardOpen = false)}
					disabled={submitted}
					aria-labelledby="quiz-question"
					class="grid gap-3"
				>
					{#each currentQuestion.options as option, i (option.id)}
						{@const verdict =
							submitted && option.id === selectedOption
								? option.correct
									? 'correct'
									: 'wrong'
								: undefined}
						<!-- While the helper is open, the first row leaves room under it for the
						     bubble, which would otherwise hide the other answers. -->
						<RadioGroup.Item
							value={option.id}
							data-verdict={verdict}
							data-wizard-target={i === 0 ? 'quiz-option' : undefined}
							class="key quiz-option {i === 0 && wizardOpen ? 'mb-52' : ''}"
						>
							<span class="quiz-letter" aria-hidden="true">{letters[i] ?? i + 1}</span>
							<span class="min-w-0 flex-1 [overflow-wrap:anywhere]">{t(option.text)}</span>
							{#if verdict === 'correct'}
								<CircleCheck class="size-7 shrink-0" aria-hidden="true" />
							{:else if verdict === 'wrong'}
								<CircleX class="size-7 shrink-0" aria-hidden="true" />
							{:else}
								<span class="quiz-dot" aria-hidden="true"></span>
							{/if}
						</RadioGroup.Item>
					{/each}
				</RadioGroup.Root>

				{#if submitted}
					<div
						bind:this={feedbackEl}
						tabindex="-1"
						class="flex items-start gap-3 rounded-[14px] border-2 p-4 text-lg leading-relaxed focus-visible:outline-none {isCorrect
							? 'border-green-700 bg-green-50 text-green-950'
							: 'border-amber-700 bg-amber-50 text-amber-950'}"
					>
						{#if isCorrect}
							<CircleCheck class="mt-0.5 size-6 shrink-0" aria-hidden="true" />
						{:else}
							<CircleX class="mt-0.5 size-6 shrink-0" aria-hidden="true" />
						{/if}
						<div class="min-w-0">
							<p class="font-semibold">
								{isCorrect
									? t('correct_answer')
									: localize(
											'Δεν είναι αυτή. Δοκιμάστε ξανά, με την ησυχία σας.',
											'Not this one. Try again, in your own time.'
										)}
							</p>
							{#if currentQuestion.explanation}
								<p class="mt-1">{t(currentQuestion.explanation)}</p>
							{/if}
						</div>
					</div>
				{/if}
			{:else}
				<div class="py-8 text-center">
					<CircleCheck class="mx-auto mb-4 size-14 text-success" aria-hidden="true" />
					<h2
						bind:this={doneEl}
						tabindex="-1"
						class="mb-2 text-2xl font-semibold focus-visible:outline-none"
					>
						{localize('Το κουίζ ολοκληρώθηκε', 'Quiz completed')}
					</h2>
					<p class="text-xl">
						{localize('Σωστές απαντήσεις:', 'Correct answers:')}
						{score} / {questions.length}
					</p>
				</div>
			{/if}
			<LessonWizard
				bind:open={wizardOpen}
				container={area}
				steps={wizardSteps}
				lessonId={lesson.id}
			/>
		</div>

		<footer class="flex items-center justify-between gap-3 border-t border-hairline p-4 sm:px-6">
			<Button variant="ghost" class="min-h-12 text-lg" onclick={onBack}>{t('back')}</Button>

			{#if !quizComplete}
				{#if !submitted}
					<button
						type="button"
						class="key key-primary min-h-14 px-8 text-lg font-semibold"
						onclick={handleSubmit}
						disabled={!selectedOption}
					>
						{t('submit_answer')}
					</button>
				{:else if isCorrect}
					<button
						type="button"
						class="key key-primary min-h-14 px-8 text-lg font-semibold"
						onclick={handleNext}
					>
						{currentQuestionIndex < questions.length - 1
							? localize('Επόμενη ερώτηση', 'Next question')
							: localize('Τέλος', 'Finish')}
					</button>
				{:else}
					<button
						type="button"
						class="key key-primary min-h-14 px-8 text-lg font-semibold"
						onclick={handleRetry}
					>
						{t('try_again')}
					</button>
				{/if}
			{/if}
		</footer>
	</div>
</div>

<style>
	/* The rows are rendered by bits-ui, hence :global. `.key` in layout.css gives
	   the face and the press; the states below only recolour it. */
	:global(button.key.quiz-option) {
		display: flex;
		width: 100%;
		min-height: 4rem;
		align-items: center;
		gap: 0.875rem;
		padding: 0.625rem 1rem 0.75rem 0.75rem;
		border-width: 2px;
		text-align: start;
		font-size: 1.125rem;
		line-height: 1.4;
		cursor: pointer;
	}
	:global(button.key.quiz-option:disabled) {
		--key-face: var(--card);
		color: var(--foreground);
		cursor: default;
	}
	:global(button.key.quiz-option[data-state='checked']) {
		--key-face: oklch(0.965 0.02 259);
		--key-border: var(--brand);
	}
	:global(button.key.quiz-option[data-verdict='correct']) {
		--key-face: oklch(0.96 0.035 155);
		--key-border: var(--success);
		color: oklch(0.32 0.08 155);
	}
	:global(button.key.quiz-option[data-verdict='wrong']) {
		--key-face: oklch(0.97 0.03 75);
		--key-border: oklch(0.5 0.12 60);
		color: oklch(0.36 0.08 60);
	}

	.quiz-letter {
		display: grid;
		place-items: center;
		flex: none;
		inline-size: 2.5rem;
		block-size: 2.5rem;
		border-radius: 0.5rem;
		background: var(--desk);
		font-size: 1.25rem;
		font-weight: 600;
	}
	:global(.quiz-option[data-state='checked'] > .quiz-letter) {
		background: var(--brand);
		color: var(--brand-foreground);
	}
	:global(.quiz-option[data-verdict='correct'] > .quiz-letter) {
		background: var(--success);
	}
	:global(.quiz-option[data-verdict='wrong'] > .quiz-letter) {
		background: oklch(0.5 0.12 60);
	}

	.quiz-dot {
		flex: none;
		inline-size: 1.5rem;
		block-size: 1.5rem;
		border: 2px solid var(--muted-foreground);
		border-radius: 999px;
	}
	:global(.quiz-option[data-state='checked'] > .quiz-dot) {
		border: 7px solid var(--brand);
	}
</style>
