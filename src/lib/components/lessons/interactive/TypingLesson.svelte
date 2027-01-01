<script lang="ts">
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	const practiceFeedback = getPracticeFeedback();
	import type { Lesson } from '$lib/db/schema';
	import LessonTemplate from '../LessonTemplate.svelte';
	import LessonWizard from '../LessonWizard.svelte';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { CheckCircle, XCircle, MousePointerClick, CornerDownLeft } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import * as m from '$lib/paraglide/messages.js';
	import { localize } from '$lib/i18n/ui';
	import type { WizardStep } from '$lib/wizard/types';

	interface Props {
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}

	let { lesson, onComplete, onBack }: Props = $props();

	// Parse config
	const config = lesson.config as {
		text: string;
		timeLimit?: number;
		minWPM?: number;
		minAccuracy?: number;
	};

	// Challenge definitions
	const challenges: Record<string, { target: string; instruction: string; initial?: string }> = {
		simple: {
			target: localize('καλημέρα', 'morning'),
			instruction: localize('Γράψε τη λέξη "καλημέρα"', 'Type the word "morning"')
		},
		capitals: {
			target: localize('ΕΛΛΑΔΑ', 'GREECE'),
			instruction: localize(
				'Γράψε τη λέξη "ΕΛΛΑΔΑ" με κεφαλαία (Caps Lock ή Shift)',
				'Type the word "GREECE" in capitals (Caps Lock or Shift)'
			)
		},
		'mixed-case': {
			target: localize('Αθήνα', 'Athens'),
			instruction: localize(
				'Γράψε τη λέξη "Αθήνα" (Shift + Α)',
				'Type the word "Athens" (Shift + A)'
			)
		},
		accents: {
			target: localize('παιδί', 'child'),
			instruction: localize(
				'Γράψε τη λέξη "παιδί" (πάτα πρώτα τον τόνο ";", μετά το "ι")',
				'Type the word "child" (press the accent key ";" first, then "i")'
			)
		},
		'with-errors': {
			target: localize('Καλημέρα', 'Morning'),
			instruction: localize(
				'Διόρθωσε τη λέξη "Καλημέρραα" σε "Καλημέρα"',
				'Fix the word "Mornning" to "Morning"'
			),
			initial: localize('Καλημέρραα', 'Mornning')
		},
		'special-chars': {
			target: 'test@example.com',
			instruction: localize(
				'Γράψε το email "test@example.com" (Shift + 2 για το @)',
				'Type the email "test@example.com" (Shift + 2 for @)'
			)
		},
		paragraph: {
			target: localize('Ο καιρός είναι ωραίος σήμερα.', 'The weather is nice today.'),
			instruction: localize(
				'Γράψε την πρόταση: "Ο καιρός είναι ωραίος σήμερα."',
				'Type the sentence: "The weather is nice today."'
			)
		},
		'full-test': {
			target: localize(
				'Η γρήγορη καφέ αλεπού πηδάει πάνω από το τεμπέλικο σκυλί.',
				'The quick brown fox jumps over the lazy dog.'
			),
			instruction: localize(
				'Γράψε την πρόταση: "Η γρήγορη καφέ αλεπού πηδάει πάνω από το τεμπέλικο σκυλί."',
				'Type the sentence: "The quick brown fox jumps over the lazy dog."'
			)
		}
	};

	// Get challenge data based on config
	const challenge = $derived(
		challenges[config.text] || {
			target: 'Error',
			instruction: 'Challenge not found'
		}
	);

	let inputValue = $state('');
	let isCorrect = $derived(inputValue === challenge.target);

	// Initialize with correction text if needed
	$effect(() => {
		if (challenge.initial && !inputValue) {
			inputValue = challenge.initial;
		}
	});

	let inputEl = $state<HTMLInputElement | null>(null);
	let focused = $state(false);
	let area = $state<HTMLElement>();
	let wizard = $state<ReturnType<typeof LessonWizard>>();
	let wizardOpen = $state(false);
	let typedReported = $state(false);

	const wizardSteps: WizardStep[] = [
		{ id: 'type', target: 'typing-input', action: 'type', task: { type: 'typed' } }
	];

	// The learner sees where they are: click into the box, type, press Enter.
	const step = $derived(!focused ? 'click' : isCorrect ? 'enter' : 'type');
	const typeLabel = $derived(
		challenge.target.includes(' ')
			? localize('Γράψτε την πρόταση', 'Type the sentence')
			: localize('Γράψτε τη λέξη', 'Type the word')
	);

	// Put the cursor in the box on start, so the first key press already types.
	$effect(() => {
		inputEl?.focus();
	});

	function focusBox() {
		inputEl?.focus();
	}

	function openWizard() {
		typedReported = false;
		wizardOpen = true;
	}

	function handleInput(event: Event) {
		const value = (event.currentTarget as HTMLInputElement).value;
		if (value.length === 0) {
			typedReported = false;
			return;
		}
		if (!typedReported) {
			typedReported = true;
			wizard?.report({ type: 'typed' });
		}
	}

	function checkAnswer() {
		if (isCorrect) {
			// Correctness is the whole success criterion. Speed is not a skill
			// these learners need and a slow, careful answer is never penalised.
			toast.success(m.very_good ? m.very_good() : 'Very good!');
			practiceFeedback.progress();
			onComplete(100);
		} else {
			practiceFeedback.miss();
			toast.error(m.try_again ? m.try_again() : 'Try again');
			focusBox();
		}
	}
</script>

<LessonTemplate {lesson} {onBack}>
	<div class="typing-lesson relative mx-auto max-w-2xl" bind:this={area}>
		<div class="instruction-card mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
			<div class="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h3 class="mb-2 text-lg font-medium text-slate-900">
						{m.lesson_instructions ? m.lesson_instructions() : 'Instructions'}
					</h3>
					<p class="text-lg text-slate-600">{challenge.instruction}</p>
				</div>
				<Button variant="outline" class="min-h-12" onclick={openWizard}>
					{localize('Δείξτε μου πώς', 'Show me how')}
				</Button>
			</div>
		</div>

		<div
			class="target-display mb-8 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center"
		>
			<span class="font-mono text-3xl font-bold tracking-wide text-slate-700"
				>{challenge.target}</span
			>
		</div>

		<!-- One white card: text straight on the purple gradient reads poorly. -->
		<div class="practice-card rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
			<ol class="typing-steps" aria-label={localize('Βήματα', 'Steps')}>
				<li
					class:current={step === 'click'}
					class:done={step !== 'click'}
					aria-current={step === 'click' ? 'step' : undefined}
				>
					<span class="step-num">{step !== 'click' ? '✓' : 1}</span><span
						>{localize('Κλικ μέσα στο κουτί', 'Click inside the box')}</span
					>
				</li>
				<li
					class:current={step === 'type'}
					class:done={step === 'enter'}
					aria-current={step === 'type' ? 'step' : undefined}
				>
					<span class="step-num">{step === 'enter' ? '✓' : 2}</span><span>{typeLabel}</span>
				</li>
				<li class:current={step === 'enter'} aria-current={step === 'enter' ? 'step' : undefined}>
					<span class="step-num">3</span><span>{localize('Πατήστε Enter', 'Press Enter')}</span>
				</li>
			</ol>

			<!-- Fixed height, so the box does not move when the message changes. -->
			<div class="cursor-status" aria-live="polite">
				{#if !focused}
					<button type="button" class="click-hint" onclick={focusBox}>
						<MousePointerClick class="h-6 w-6 shrink-0" aria-hidden="true" />
						{localize('Πατήστε μέσα στο κουτί για να γράψετε', 'Click inside the box to type')}
					</button>
				{:else if !isCorrect}
					<p class="cursor-note">
						{localize(
							'✓ Η γραμμή που αναβοσβήνει μέσα στο κουτί είναι ο κέρσορας. Ό,τι γράψετε μπαίνει εκεί.',
							'✓ The blinking line inside the box is the cursor. Whatever you type goes there.'
						)}
					</p>
				{:else}
					<p class="cursor-note">
						{localize(
							'✓ Σωστά! Τώρα πατήστε το πλήκτρο Enter.',
							'✓ Correct! Now press the Enter key.'
						)}
					</p>
				{/if}
			</div>

			<div class="input-area relative" class:needs-click={!focused}>
				<Input
					type="text"
					bind:ref={inputEl}
					bind:value={inputValue}
					data-wizard-target="typing-input"
					oninput={handleInput}
					onfocus={() => (focused = true)}
					onblur={() => (focused = false)}
					onkeydown={(e) => {
						if (e.key === 'Enter') checkAnswer();
					}}
					class={`h-16 p-6 text-center font-mono text-2xl ${isCorrect ? 'border-green-500 ring-2 ring-green-200' : ''} ${!isCorrect && inputValue.length > 0 ? 'border-red-300' : ''}`}
					placeholder={localize('Γράψε εδώ...', 'Type here...')}
					autocomplete="off"
					autocorrect="off"
					autocapitalize="off"
					spellcheck="false"
				/>

				<div class="absolute top-1/2 right-4 -translate-y-1/2">
					{#if isCorrect}
						<CheckCircle class="h-8 w-8 text-green-500" />
					{:else if inputValue.length > 0}
						<XCircle class="h-8 w-8 text-red-400" />
					{/if}
				</div>
			</div>

			<!-- mousedown is cancelled so the cursor stays in the box while clicking. -->
			<button
				type="button"
				class="enter-key"
				class:ready={isCorrect}
				onmousedown={(e) => e.preventDefault()}
				onclick={checkAnswer}
			>
				<span class="keycap"
					>Enter <CornerDownLeft class="inline h-5 w-5" aria-hidden="true" /></span
				>
				<span
					>{isCorrect
						? localize('Πατήστε Enter για να τελειώσετε', 'Press Enter to finish')
						: localize('Όταν τελειώσετε, πατήστε Enter', 'When you are done, press Enter')}</span
				>
			</button>
		</div>

		<!-- Button removed as requested for auto-completion -->
		<LessonWizard
			bind:this={wizard}
			bind:open={wizardOpen}
			container={area}
			steps={wizardSteps}
			lessonId={lesson.id}
		/>
	</div>
</LessonTemplate>

<style>
	.typing-lesson {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 60vh;
	}

	.typing-steps {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		margin: 0 0 1rem;
		padding: 0;
		list-style: none;
	}

	.typing-steps li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.4rem 0.9rem;
		border: 2px solid #e2e8f0;
		border-radius: 999px;
		background: #fff;
		color: #64748b;
		font-size: 1rem;
	}

	.typing-steps li.current {
		border-color: #4f46e5;
		background: #eef2ff;
		color: #1e1b4b;
		font-weight: 700;
	}

	.typing-steps li.done {
		border-color: #86efac;
		background: #f0fdf4;
		color: #166534;
	}

	.step-num {
		display: inline-grid;
		place-items: center;
		width: 1.6rem;
		height: 1.6rem;
		border-radius: 999px;
		background: #e2e8f0;
		color: #334155;
		font-size: 0.9rem;
	}

	.typing-steps li.done .step-num {
		background: #16a34a;
		color: #fff;
	}

	.typing-steps li.current .step-num {
		background: #4f46e5;
		color: #fff;
	}

	.cursor-status {
		min-height: 3.5rem;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 0.5rem;
	}

	.click-hint {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 3rem;
		padding: 0.5rem 1.1rem;
		border: 2px solid #f59e0b;
		border-radius: 0.75rem;
		background: #fffbeb;
		color: #78350f;
		font-size: 1.05rem;
		font-weight: 700;
		cursor: pointer;
	}

	.cursor-note {
		margin: 0;
		color: #166534;
		font-size: 1rem;
		text-align: center;
	}

	.needs-click :global(input) {
		border-color: #f59e0b;
		box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.3);
	}

	.enter-key {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		margin-top: 1rem;
		min-height: 3.5rem;
		padding: 0.5rem 1rem;
		border: 2px solid #cbd5e1;
		border-radius: 0.75rem;
		background: #f8fafc;
		color: #334155;
		font-size: 1.05rem;
		cursor: pointer;
	}

	.enter-key.ready {
		border-color: #16a34a;
		background: #16a34a;
		color: #fff;
		font-weight: 700;
	}

	.keycap {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.25rem 0.7rem;
		border: 1px solid #94a3b8;
		border-bottom-width: 3px;
		border-radius: 0.4rem;
		background: #fff;
		color: #0f172a;
		font-family: ui-monospace, monospace;
		font-weight: 700;
	}

	@media (prefers-reduced-motion: no-preference) {
		.needs-click :global(input),
		.enter-key.ready {
			animation: typing-pulse 1.6s ease-in-out infinite;
		}
	}

	@keyframes typing-pulse {
		50% {
			box-shadow: 0 0 0 8px rgba(79, 70, 229, 0.15);
		}
	}
</style>
