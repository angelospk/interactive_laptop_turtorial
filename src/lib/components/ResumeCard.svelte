<script lang="ts">
	// The first thing somebody sees when they come back.
	//
	// This audience returns after two or three weeks, and what used to greet
	// them was 218 lessons across eleven modules and no indication of which one
	// they had been in. The card answers the only question they arrive with —
	// "what was I doing" — and gives two ways forward: carry on, or do the last
	// one again together with whoever is sitting next to them.
	//
	// Nothing here counts a streak, and nothing is phrased as being behind.

	import { Button } from '$lib/components/ui/button';
	import { ArrowRight, RotateCcw } from '@lucide/svelte';
	import { resolve } from '$lib/i18n/paths';
	import PracticeScreen from '$lib/components/PracticeScreen.svelte';
	import * as m from '$lib/paraglide/messages.js';
	import type { ResumeLesson } from '$lib/resume';
	import { localize } from '$lib/i18n/ui';

	let {
		last,
		next,
		gap,
		finished,
		lessonTitle,
		nextModule
	}: {
		last: ResumeLesson | null;
		next: ResumeLesson | null;
		/** "πριν από 3 εβδομάδες", already in words. Null on a first visit. */
		gap: string | null;
		finished: boolean;
		/** Turns a lesson's titleKey into its Greek title. */
		lessonTitle: (lesson: ResumeLesson) => string;
		/** The module `next` belongs to, and how far along it is. */
		nextModule?: { id: string; title: string; done: number; total: number };
	} = $props();

	const href = (l: ResumeLesson) =>
		resolve('/modules/[id]/[lesson]', { id: l.moduleId, lesson: encodeURIComponent(l.lessonKey) });
</script>

<section
	class="grid grid-cols-1 items-center gap-8 rounded-[20px] border border-hairline bg-card p-5 sm:p-8 {next &&
	nextModule
		? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-12'
		: ''}"
	aria-labelledby="resume-heading"
>
	<div>
		<h2
			id="resume-heading"
			class="text-2xl leading-8 font-semibold text-foreground sm:text-3xl sm:leading-10"
		>
			{#if !last}
				{localize('Ας ξεκινήσουμε', "Let's get started")}
			{:else if finished}
				{localize('Τα κατάφερες', 'You did it')}
			{:else}
				{localize('Καλώς ήρθες πάλι', 'Welcome back')}
			{/if}
		</h2>

		<p class="mt-2 max-w-md text-lg leading-7 text-muted-foreground">
			{#if !last}
				{localize(
					'Το πρώτο μάθημα σε περιμένει. Δεν χρειάζεται να ξέρεις τίποτα από πριν.',
					'Your first lesson is waiting. You do not need to know anything beforehand.'
				)}
			{:else if finished}
				{localize(
					'Έχεις τελειώσει όλα τα μαθήματα. Αν θέλεις, ξανακάνε κάποιο — δεν χάνεται τίποτα.',
					'You have finished all the lessons. If you like, do one again — nothing is lost.'
				)}
			{:else}
				{#if gap}{localize(`Ήσουν εδώ ${gap}.`, `You were here ${gap}.`)}{/if}
				{localize('Σταμάτησες στο', 'You stopped at')}
				<strong class="font-medium text-foreground">«{lessonTitle(last)}»</strong>.
			{/if}
		</p>

		<div class="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
			{#if next}
				<Button
					href={href(next)}
					class="key key-primary h-14 justify-center gap-2 px-7 text-lg has-[>svg]:px-7"
					data-testid="resume-continue"
				>
					{localize('Συνέχεια', 'Continue')}
					<ArrowRight class="size-5" strokeWidth={1.75} />
				</Button>
			{/if}

			{#if last && last.id !== next?.id}
				<!-- The repeat is a first-class button, not a fallback. Doing the last
				     thing again with a grandchild beside you is how it sticks, and
				     hiding it behind "already completed" is how it never happens. -->
				<Button
					variant="outline"
					href={href(last)}
					class="key h-14 justify-center gap-2 px-6 text-lg has-[>svg]:px-6"
					data-testid="resume-repeat"
				>
					<RotateCcw class="size-5" strokeWidth={1.75} />
					{localize('Να το θυμηθούμε μαζί', "Let's remember it together")}
				</Button>
			{/if}
		</div>
	</div>

	{#if next && nextModule}
		<PracticeScreen
			moduleId={nextModule.id}
			moduleTitle={nextModule.title}
			label={m.next_lesson_is()}
			title={lessonTitle(next)}
			done={nextModule.done}
			total={nextModule.total}
		/>
	{/if}
</section>
