<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { Lesson } from '$lib/db/schema';
	import LessonTemplate from '../LessonTemplate.svelte';
	import LessonWizard from '../LessonWizard.svelte';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { CheckCircle, Copy, Scissors, Clipboard } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import * as m from '$lib/paraglide/messages.js';
	import type { WizardStep } from '$lib/wizard/types';
	import { page } from '$app/state';
	import { formatShortcut, type LearnerDevice } from '$lib/lessons/shortcuts';
	import { localize } from '$lib/i18n/ui';

	interface Props {
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}

	let { lesson, onComplete, onBack }: Props = $props();

	// Parse config
	const config = lesson.config as {
		action: 'copy-paste' | 'cut-paste';
		sampleText?: string;
		sourceText?: string;
		targetField?: string;
		/** Modifier key shown in the instructions — 'Ctrl' (default) or 'Cmd (⌘)' on Mac. */
		modifierLabel?: string;
	};

	// The instructions must be truthful per platform (Mac track, CURRICULUM_PLAN
	// §5). A lesson that is *about* one platform can still pin the label; every
	// other lesson follows the device the learner chose during onboarding, instead
	// of showing a Mac learner the Ctrl they do not have.
	const device = $derived((page.data?.user?.preferredDevice ?? null) as LearnerDevice);
	const mod = $derived(config.modifierLabel ?? formatShortcut(['primary'], device));

	const defaultSample = localize('Κείμενο για αντιγραφή', 'Text to copy');
	let sourceValue = $state(config.sampleText || config.sourceText || defaultSample);
	let targetValue = $state('');
	let completed = $state(false);
	let area = $state<HTMLElement>();
	let wizard = $state<ReturnType<typeof LessonWizard>>();
	let wizardOpen = $state(false);

	const isCopy = $derived(config.action === 'copy-paste');
	const wizardSteps = $derived.by((): WizardStep[] => [
		{
			id: 'copy',
			target: 'copy-source',
			action: 'press',
			text: isCopy
				? localize(
						`Επιλέξτε το κείμενο και πατήστε ${mod}+C για αντιγραφή.`,
						`Select the text and press ${mod}+C to copy.`
					)
				: localize(
						`Επιλέξτε το κείμενο και πατήστε ${mod}+X για αποκοπή.`,
						`Select the text and press ${mod}+X to cut.`
					),
			task: { type: 'copied' }
		},
		{
			id: 'paste',
			target: 'paste-target',
			action: 'type',
			text: localize(
				`Πατήστε στο δεύτερο πεδίο και πατήστε ${mod}+V για επικόλληση.`,
				`Click the second field and press ${mod}+V to paste.`
			),
			task: { type: 'pasted' }
		}
	]);
	const isCorrect = $derived(
		isCopy
			? targetValue === sourceValue
			: targetValue === (config.sampleText || config.sourceText || defaultSample) &&
					sourceValue === ''
	);

	let completeTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(completeTimer));

	function checkAnswer() {
		if (isCorrect) {
			completed = true;
			toast.success(m.perfect ? m.perfect() : 'Perfect!');
			clearTimeout(completeTimer);
			completeTimer = setTimeout(() => {
				onComplete(100);
			}, 1500);
		} else {
			if (isCopy) {
				toast.error(
					localize(
						'Το κείμενο στο δεύτερο πεδίο πρέπει να είναι ίδιο με το πρώτο.',
						'The text in the second field must match the first.'
					)
				);
			} else {
				toast.error(
					localize(
						'Πρέπει να κάνεις αποκοπή από το πρώτο πεδίο και επικόλληση στο δεύτερο.',
						'You need to cut from the first field and paste into the second.'
					)
				);
			}
		}
	}
</script>

<LessonTemplate {lesson} {onBack}>
	<div class="copy-paste-lesson relative mx-auto max-w-2xl" bind:this={area}>
		<div class="instruction-card mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
			<h3 class="mb-2 flex items-center gap-2 text-lg font-medium text-slate-900">
				{#if isCopy}
					<Copy class="h-5 w-5 text-blue-500" />
					{localize('Αντιγραφή & Επικόλληση', 'Copy & Paste')}
				{:else}
					<Scissors class="h-5 w-5 text-red-500" />
					{localize('Αποκοπή & Επικόλληση', 'Cut & Paste')}
				{/if}
			</h3>
			<p class="text-slate-600">
				{#if isCopy}
					{localize(
						'Επέλεξε το κείμενο στο πρώτο πεδίο, πάτα ',
						'Select the text in the first field, press '
					)}<span class="font-bold">{mod}+C</span>{localize(
						' για αντιγραφή και μετά πάτα στο δεύτερο πεδίο και πάτα ',
						' to copy, then click the second field and press '
					)}<span class="font-bold">{mod}+V</span>{localize(' για επικόλληση.', ' to paste.')}
				{:else}
					{localize(
						'Επέλεξε το κείμενο στο πρώτο πεδίο, πάτα ',
						'Select the text in the first field, press '
					)}<span class="font-bold">{mod}+X</span>{localize(
						' για αποκοπή και μετά πάτα στο δεύτερο πεδίο και πάτα ',
						' to cut, then click the second field and press '
					)}<span class="font-bold">{mod}+V</span>{localize(' για επικόλληση.', ' to paste.')}
				{/if}
			</p>
			<div class="mt-4 flex justify-end">
				<Button variant="outline" class="min-h-12" onclick={() => (wizardOpen = true)}>
					{localize('Δείξτε μου πώς', 'Show me how')}
				</Button>
			</div>
		</div>

		<div class="space-y-6">
			<div class="field-group">
				<label for="copy-source" class="mb-2 block text-sm font-medium text-slate-500"
					>{localize('1. Πηγή (Source)', '1. Source')}</label
				>
				<Input
					id="copy-source"
					type="text"
					value={sourceValue}
					data-wizard-target="copy-source"
					oncopy={() => wizard?.report({ type: 'copied' })}
					oncut={() => wizard?.report({ type: 'copied' })}
					oninput={(e) => (sourceValue = e.currentTarget.value)}
					readonly={isCopy}
					class="h-14 bg-slate-50 p-4 font-mono text-xl"
				/>
			</div>

			<div class="flex justify-center py-2">
				<div class="relative h-8 w-px bg-slate-200">
					<div
						class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-white p-1"
					>
						<Clipboard class="h-4 w-4 text-slate-400" />
					</div>
				</div>
			</div>

			<div class="field-group">
				<label for="copy-target" class="mb-2 block text-sm font-medium text-slate-500"
					>{localize('2. Προορισμός (Target)', '2. Target')}</label
				>
				<Input
					id="copy-target"
					type="text"
					bind:value={targetValue}
					data-wizard-target="paste-target"
					onpaste={() => wizard?.report({ type: 'pasted' })}
					onkeydown={(e) => {
						if (e.key === 'Enter') checkAnswer();
					}}
					class={`h-14 p-4 font-mono text-xl ${isCorrect ? 'border-green-500 ring-2 ring-green-100' : ''}`}
					placeholder={localize('Επικόλλησε εδώ...', 'Paste here...')}
				/>
			</div>
		</div>

		<div class="mt-8 flex justify-center">
			<Button size="lg" onclick={checkAnswer} disabled={!isCorrect} class="gap-2">
				{#if completed}
					<CheckCircle class="h-5 w-5" />
					{localize('Ολοκληρώθηκε', 'Completed')}
				{:else}
					{localize('Επόμενο', 'Next')}
				{/if}
			</Button>
		</div>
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
	.copy-paste-lesson {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 50vh;
	}
</style>
