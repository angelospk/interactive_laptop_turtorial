<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import X from '@lucide/svelte/icons/x';
	import { localize } from '$lib/i18n/ui';
	import { resolve } from '$lib/i18n/paths';
	import type { ModuleDevice } from '$lib/config/moduleOrganization';
	import type { LessonMeta } from '$lib/content/catalog';
	import { findLessons } from './lessonFinder';
	import { needsComputer } from '$lib/lessons/phoneLearning';

	let {
		lessons,
		device,
		lessonTitle,
		deviceNames,
		onPhone = false
	}: {
		lessons: LessonMeta[];
		device: ModuleDevice | null;
		lessonTitle: (lesson: LessonMeta) => string;
		deviceNames: Record<ModuleDevice, { label: string }>;
		onPhone?: boolean;
	} = $props();
	let query = $state('');
	let input: HTMLInputElement;
	const matches = $derived(findLessons(lessons, lessonTitle, query, device));
	const examples = $derived([
		'Email',
		localize('Ρυθμίσεις', 'Settings'),
		'Wi-Fi',
		localize('Βοηθοί AI', 'AI assistants'),
		localize('Απάτες', 'Scams')
	]);
	const buttonClass = 'key min-h-12 px-3 text-base font-medium text-brand';
</script>

<section
	class="mt-6 grid gap-3 border-b border-hairline pb-5 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10"
	aria-labelledby="lesson-finder-heading"
	data-testid="lesson-finder"
>
	<h2 id="lesson-finder-heading" class="text-xl leading-7 font-semibold text-foreground lg:pt-2">
		<label for="lesson-finder-input"
			>{localize('Τι θέλετε να κάνετε;', 'What do you want to do?')}</label
		>
	</h2>
	<div class="min-w-0">
		<div class="relative">
			<Search
				class="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
				aria-hidden="true"
			/>
			<input
				id="lesson-finder-input"
				bind:this={input}
				bind:value={query}
				class="min-h-14 w-full rounded-xl border border-muted-foreground bg-card ps-10 pe-12 text-lg text-foreground placeholder:text-muted-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
				placeholder={localize('Λέξη ή αριθμός', 'Name or number')}
				autocomplete="off"
			/>
			{#if query}
				<button
					type="button"
					class="absolute end-1 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-lg text-brand hover:bg-desk focus-visible:outline-3 focus-visible:outline-brand"
					onclick={() => {
						query = '';
						input.focus();
					}}
					aria-label={localize('Καθαρισμός αναζήτησης', 'Clear search')}
				>
					<X class="size-6" aria-hidden="true" />
				</button>
			{/if}
		</div>
		<div class="mt-3 flex flex-wrap gap-2">
			{#each examples as example (example)}
				<button
					type="button"
					class={buttonClass}
					aria-pressed={query === example}
					onclick={() => (query = query === example ? '' : example)}>{example}</button
				>
			{/each}
		</div>
		<p role="status" class={matches.length ? 'sr-only' : 'mt-2 text-base text-muted-foreground'}>
			{#if query.trim()}
				{matches.length
					? localize(`Βρέθηκαν ${matches.length} μαθήματα`, `${matches.length} lessons found`)
					: localize(
							'Δεν βρήκα μάθημα. Δοκίμασε άλλη λέξη ή πάτησε ένα παράδειγμα.',
							'No lesson found. Try another word or choose an example.'
						)}
			{/if}
		</p>
		{#snippet result(item: (typeof matches)[number])}
			<li>
				<a
					href={resolve('/modules/[id]/[lesson]', {
						id: item.lesson.moduleId,
						lesson: encodeURIComponent(item.lesson.lessonKey)
					})}
					class="flex min-h-14 items-center justify-between gap-3 rounded-lg px-2 py-3 text-lg font-medium text-brand hover:bg-card focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
				>
					<span class="min-w-0 wrap-anywhere"
						>{item.label}
						{#if onPhone && needsComputer(item.lesson)}
							<span class="block text-base font-normal text-muted-foreground">
								{localize(
									'Παράδειγμα εδώ · Εξάσκηση σε υπολογιστή',
									'Preview here · Practise on a computer'
								)}
							</span>
						{:else if item.devices}<span class="block text-base font-normal text-muted-foreground"
								>{item.devices.map((d) => deviceNames[d].label).join(' · ')}</span
							>{/if}
					</span>
					<ArrowRight class="size-5 shrink-0" aria-hidden="true" />
				</a>
			</li>
		{/snippet}
		{#if matches.length}
			<ul class="mt-2 divide-y divide-hairline">
				{#each matches.slice(0, 4) as item (item.lesson.id)}{@render result(item)}{/each}
			</ul>
			{#if matches.length > 4}
				{#key query}
					<details>
						<summary
							class="min-h-12 cursor-pointer rounded-lg py-3 text-base font-medium text-brand focus-visible:outline-3 focus-visible:outline-brand"
							>{localize('Όλα τα αποτελέσματα', 'All results')} ({matches.length})</summary
						>
						<ul class="divide-y divide-hairline">
							{#each matches.slice(4) as item (item.lesson.id)}{@render result(item)}{/each}
						</ul>
					</details>
				{/key}
			{/if}
		{/if}
	</div>
</section>
