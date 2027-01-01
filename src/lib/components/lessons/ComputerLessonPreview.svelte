<script lang="ts">
	import { ArrowLeft, ArrowRight, Check, Monitor, Smartphone } from '@lucide/svelte';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import { phoneExample } from '$lib/lessons/phoneExamples';
	import {
		phoneAction,
		computerLessonNumber,
		type PhonePlatform
	} from '$lib/lessons/phoneLearning';
	import type { Lesson } from '$lib/db/schema';
	import TextSizeToggle from '$lib/components/TextSizeToggle.svelte';

	let {
		lesson,
		title,
		platform,
		openPractice
	}: {
		lesson: Lesson;
		title: string;
		platform: PhonePlatform;
		openPractice: () => void;
	} = $props();
	const sample = $derived(phoneExample(lesson, platform));
	const number = $derived(computerLessonNumber(lesson));
	const choices = $derived(
		Number(number) % 2 ? [sample.right, sample.other] : [sample.other, sample.right]
	);
	const home = $derived(new URL(resolve('/'), window.location.origin));
	const related = $derived(
		resolve('/modules/[id]/[lesson]', { id: platform, lesson: sample.related })
	);
	let choice = $state('');
	const correct = $derived(choice === sample.right);
</script>

<main class="h-full overflow-y-auto bg-desk text-foreground" data-testid="computer-preview">
	<div class="mx-auto max-w-xl px-4 pb-8">
		<nav
			class="flex flex-wrap items-center justify-between gap-2 py-3"
			aria-label={localize('Πλοήγηση', 'Navigation')}
		>
			<a
				href={resolve('/')}
				class="inline-flex min-h-12 items-center gap-2 text-lg font-semibold text-brand"
			>
				<ArrowLeft class="size-5" aria-hidden="true" />{localize('Αρχική', 'Home')}
			</a>
			<TextSizeToggle compact />
		</nav>
		<div class="mb-2 flex items-center gap-2 text-base font-medium text-muted-foreground">
			<Monitor class="size-5 shrink-0" aria-hidden="true" />
			{localize('Μάθημα υπολογιστή', 'Computer lesson')}
		</div>
		<h1 class="text-2xl leading-tight font-semibold">{title.replace(/^\d+\.\s*/, '')}</h1>
		<p class="mt-3 text-base font-semibold text-muted-foreground">
			{localize('Σύντομο παράδειγμα από την ενότητα', 'A short example from this topic')}
		</p>
		<p class="mt-1 mb-5 text-lg leading-relaxed">{sample.idea}</p>
		<fieldset class="min-w-0 rounded-2xl border border-hairline bg-card p-4">
			<legend class="sr-only">{localize('Μικρό παράδειγμα', 'Short example')}</legend>
			<p class="mb-3 text-lg leading-snug font-semibold">{sample.question}</p>
			{#each choices as item (item)}
				<button
					type="button"
					class="mb-2 flex min-h-14 w-full items-center justify-between gap-2 rounded-xl border-2 border-brand/50 px-3 py-2 text-left text-lg font-medium text-brand aria-pressed:border-brand aria-pressed:bg-brand/10"
					aria-pressed={choice === item}
					onclick={() => (choice = item)}
				>
					{item}
					{#if choice === item && correct}<Check class="size-6 shrink-0" aria-hidden="true" />{/if}
				</button>
			{/each}
			<div role="status" class="text-base leading-relaxed">
				{#if choice}
					{correct
						? localize(
								'Σωστά. Για την πλήρη άσκηση θα χρειαστείτε υπολογιστή.',
								'Correct. You can practise the full lesson on a computer.'
							)
						: sample.clue}
				{/if}
			</div>
		</fieldset>
		{#if number}
			<details class="mt-3 border-y border-hairline" data-testid="computer-handoff">
				<summary class="min-h-14 cursor-pointer py-4 text-lg font-semibold text-brand"
					>{localize('Πώς συνεχίζω στον υπολογιστή;', 'How do I continue on a computer?')}</summary
				>
				<ol class="ms-6 mb-3 list-decimal space-y-3 text-lg leading-relaxed">
					<li>
						{localize('Στον υπολογιστή ανοίξτε τη σελίδα', 'On your computer open')}
						<strong class="wrap-anywhere"
							>{home.host}{home.pathname === '/' ? '' : home.pathname}</strong
						>
					</li>
					<li>
						{localize(
							'Αν σας ρωτήσει, επιλέξτε τη συσκευή που θέλετε να μάθετε.',
							'If asked, choose the device you want to learn about.'
						)}
					</li>
					<li>
						{localize(
							'Στο «Τι θέλετε να κάνετε;» γράψτε τον αριθμό μαθήματος',
							'In “What do you want to do?” type lesson number'
						)}
						<strong
							class="inline-block text-2xl tracking-wider tabular-nums"
							data-testid="lesson-number">{number}</strong
						>
					</li>
					<li>{localize('Πατήστε τον τίτλο του μαθήματος.', 'Select the lesson title.')}</li>
				</ol>
				<p class="mb-4 text-base text-muted-foreground">
					{localize(
						'Ο αριθμός ανοίγει το ίδιο μάθημα. Το παράδειγμα δεν μετρά ως ολοκληρωμένη άσκηση.',
						'The number identifies this lesson. The example does not count as a completed exercise.'
					)}
				</p>
			</details>
		{/if}
		<a
			href={related}
			class="mt-4 flex min-h-14 items-center gap-2 rounded-xl bg-brand px-4 py-3 text-lg leading-snug font-semibold text-white"
		>
			<Smartphone class="size-6 shrink-0" aria-hidden="true" />
			<span class="flex-1">{phoneAction(sample.related)}</span>
			<ArrowRight class="size-5 shrink-0" aria-hidden="true" />
		</a>
		<button
			type="button"
			onclick={openPractice}
			class="mt-3 min-h-12 py-2 text-base font-medium text-brand underline underline-offset-4"
		>
			{localize(
				'Έχω ποντίκι ή πληκτρολόγιο · Άνοιγμα άσκησης',
				'I have a mouse or keyboard · Open exercise'
			)}
		</button>
	</div>
</main>

<style>
	a:focus-visible,
	button:focus-visible,
	summary:focus-visible {
		outline: 3px solid var(--brand);
		outline-offset: 3px;
	}
</style>
