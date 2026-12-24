<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { Lesson } from '$lib/db/schema';
	import LessonTemplate from '../LessonTemplate.svelte';
	import { Input } from '$lib/components/ui/input';
	import { Button } from '$lib/components/ui/button';
	import { CheckCircle, Copy, Scissors, Clipboard } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import * as m from '$lib/paraglide/messages.js';
	import { page } from '$app/state';
	import { formatShortcut, type LearnerDevice } from '$lib/lessons/shortcuts';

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

	let sourceValue = $state(config.sampleText || config.sourceText || 'Κείμενο για αντιγραφή');
	let targetValue = $state('');
	let completed = $state(false);

	const isCopy = $derived(config.action === 'copy-paste');
	const isCorrect = $derived(
		isCopy
			? targetValue === sourceValue
			: targetValue === (config.sampleText || config.sourceText || 'Κείμενο για αντιγραφή') &&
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
				toast.error('Το κείμενο στο δεύτερο πεδίο πρέπει να είναι ίδιο με το πρώτο.');
			} else {
				toast.error('Πρέπει να κάνεις αποκοπή από το πρώτο πεδίο και επικόλληση στο δεύτερο.');
			}
		}
	}
</script>

<LessonTemplate {lesson} {onBack}>
	<div class="copy-paste-lesson mx-auto max-w-2xl">
		<div class="instruction-card mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
			<h3 class="mb-2 flex items-center gap-2 text-lg font-medium text-slate-900">
				{#if isCopy}
					<Copy class="h-5 w-5 text-blue-500" />
					Αντιγραφή & Επικόλληση
				{:else}
					<Scissors class="h-5 w-5 text-red-500" />
					Αποκοπή & Επικόλληση
				{/if}
			</h3>
			<p class="text-slate-600">
				{#if isCopy}
					Επέλεξε το κείμενο στο πρώτο πεδίο, πάτα <span class="font-bold">{mod}+C</span> για
					αντιγραφή και μετά πάτα στο δεύτερο πεδίο και πάτα <span class="font-bold">{mod}+V</span> για
					επικόλληση.
				{:else}
					Επέλεξε το κείμενο στο πρώτο πεδίο, πάτα <span class="font-bold">{mod}+X</span> για
					αποκοπή και μετά πάτα στο δεύτερο πεδίο και πάτα <span class="font-bold">{mod}+V</span> για
					επικόλληση.
				{/if}
			</p>
		</div>

		<div class="space-y-6">
			<div class="field-group">
				<label for="copy-source" class="mb-2 block text-sm font-medium text-slate-500"
					>1. Πηγή (Source)</label
				>
				<Input
					id="copy-source"
					type="text"
					value={sourceValue}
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
					>2. Προορισμός (Target)</label
				>
				<Input
					id="copy-target"
					type="text"
					bind:value={targetValue}
					onkeydown={(e) => {
						if (e.key === 'Enter') checkAnswer();
					}}
					class={`h-14 p-4 font-mono text-xl ${isCorrect ? 'border-green-500 ring-2 ring-green-100' : ''}`}
					placeholder="Επικόλλησε εδώ..."
				/>
			</div>
		</div>

		<div class="mt-8 flex justify-center">
			<Button size="lg" onclick={checkAnswer} disabled={!isCorrect} class="gap-2">
				{#if completed}
					<CheckCircle class="h-5 w-5" />
					Ολοκληρώθηκε
				{:else}
					Επόμενο
				{/if}
			</Button>
		</div>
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
