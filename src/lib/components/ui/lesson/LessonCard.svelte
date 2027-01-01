<script lang="ts">
	import {
		Lock,
		Check,
		ArrowRight,
		Monitor,
		BookOpen,
		Compass,
		MousePointerClick
	} from '@lucide/svelte';
	import type { Lesson } from '$lib/db/schema';
	import type { UserLessonProgress } from '$lib/types';
	import * as m from '$lib/paraglide/messages.js';
	import { localize } from '$lib/i18n/ui';

	let {
		lesson,
		progress,
		isLocked,
		onclick,
		href,
		recommended = false,
		preview = false
	} = $props<{
		lesson: Omit<Lesson, 'config'>;
		progress: UserLessonProgress | undefined;
		isLocked: boolean;
		onclick?: (e?: Event) => void;
		/** When provided (and not locked) the card renders as a real link for deep-linking. */
		href?: string;
		/** Highlight the lesson the module page suggests as the learner's next step. */
		recommended?: boolean;
		preview?: boolean;
	}>();

	// Helper to get message safely
	function getMessage(key: string) {
		// Dynamic access to messages
		return (m as unknown as Record<string, (() => string) | undefined>)[key]?.() || key;
	}

	// Shared visual style for both the link and the disabled-button variants.
	const wrapperClass = $derived(
		`flex w-full items-start gap-4 px-4 py-4 text-left transition-colors duration-150 hover:bg-foreground/[0.03] focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand disabled:cursor-not-allowed disabled:text-muted-foreground disabled:hover:bg-transparent sm:items-center sm:px-5 ${recommended && !progress?.completed ? 'bg-brand/[0.05]' : ''}`
	);

	const kind = $derived(
		lesson.lessonType === 'guide'
			? localize('Οδηγός', 'Guide')
			: lesson.lessonType === 'reading'
				? localize('Θεωρία', 'Theory')
				: null
	);
</script>

{#snippet cardBody()}
	<!-- The key: which lesson this is. Stays pressed once the lesson is done. -->
	<span
		class="key flex size-11 shrink-0 items-center justify-center text-lg font-medium tabular-nums {progress?.completed
			? 'key-done'
			: ''}"
	>
		{#if preview}
			<Monitor class="size-5" aria-hidden="true" />
		{:else if lesson.lessonType === 'guide'}
			<Compass class="size-5" strokeWidth={1.75} aria-hidden="true" />
		{:else if lesson.lessonType === 'reading'}
			<BookOpen class="size-5" strokeWidth={1.75} aria-hidden="true" />
		{:else}
			<MousePointerClick class="size-5" strokeWidth={1.75} aria-hidden="true" />
		{/if}
	</span>

	<span class="min-w-0 flex-1">
		<h3 class="text-lg leading-6 font-medium text-foreground">{getMessage(lesson.titleKey)}</h3>
		{#if recommended && !progress?.completed}
			<span class="mt-1 inline-flex text-sm font-medium text-brand">{m.badge_recommended()}</span>
		{/if}
		<span
			class="mt-0.5 block text-base leading-6 text-muted-foreground"
			class:line-clamp-2={!preview}
		>
			{preview
				? localize(
						'Παράδειγμα εδώ · Εξάσκηση σε υπολογιστή',
						'Preview here · Practise on a computer'
					)
				: getMessage(lesson.descriptionKey)}
		</span>
		<span class="mt-1 flex flex-wrap gap-x-2 text-sm text-muted-foreground">
			{#if kind}
				<span>{kind}</span>
				<span aria-hidden="true">·</span>
			{/if}
			<span>{getMessage(`difficulty_${lesson.difficulty}`)}</span>
			{#if progress?.completed && progress.source === 'guide'}
				<span aria-hidden="true">·</span>
				<span class="text-success">{localize('Το ήξερες', 'You knew it')}</span>
			{/if}
			{#if progress?.completed && progress.score}
				<span class="sm:hidden" aria-hidden="true">·</span>
				<span class="text-success tabular-nums sm:hidden">{progress.score}%</span>
			{/if}
		</span>
	</span>

	<span class="flex h-11 shrink-0 items-center justify-end gap-2">
		{#if isLocked}
			<Lock class="size-5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
			<span class="sr-only">{m.badge_locked()}</span>
		{:else if progress?.completed}
			<span class="hidden text-base font-medium text-success tabular-nums sm:inline">
				{progress.score ? `${progress.score}%` : ''}
			</span>
			<Check class="size-5 text-success" strokeWidth={2} aria-hidden="true" />
			<span class="sr-only">{m.badge_completed()}</span>
		{:else}
			<ArrowRight class="size-5 text-brand" strokeWidth={1.75} aria-hidden="true" />
		{/if}
	</span>
{/snippet}

{#if href && !isLocked}
	<a {href} class={wrapperClass} onclick={(e) => onclick?.(e)} data-sveltekit-preload-data="hover">
		{@render cardBody()}
	</a>
{:else}
	<button class={wrapperClass} onclick={(e) => onclick?.(e)} disabled={isLocked}>
		{@render cardBody()}
	</button>
{/if}
