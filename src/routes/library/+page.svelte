<script lang="ts">
	import { resolve } from '$lib/i18n/paths';
	import LanguageToggle from '$lib/components/LanguageToggle.svelte';
	import TextSizeToggle from '$lib/components/TextSizeToggle.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages.js';
	import { ArrowLeft, Search } from '@lucide/svelte';
	import { localize } from '$lib/i18n/ui';

	let { data } = $props();

	// Greek search should find «κωδικός» even when typed without the accent.
	const fold = (text: string) =>
		text
			.toLocaleLowerCase('el-GR')
			.replace(/ς/g, 'σ')
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '');

	let query = $state('');
	let searching = $derived(query.trim().length > 0);
	let needle = $derived(fold(query.trim()));

	// Only the titles matching the query survive; when not searching every
	// course stays, with its chapters folded except the first.
	let courses = $derived(
		data.manifest.courses
			.map((course) => {
				const total = course.chapters.reduce((n, ch) => n + ch.subsections.length, 0);
				const chapters = course.chapters
					.map((chapter) => ({
						...chapter,
						subsections: needle
							? chapter.subsections.filter((sub) => fold(sub.title).includes(needle))
							: chapter.subsections
					}))
					.filter((chapter) => chapter.subsections.length > 0);
				const shown = chapters.reduce((n, ch) => n + ch.subsections.length, 0);
				return { ...course, chapters, total, count: searching ? shown : total };
			})
			.filter((course) => !searching || course.chapters.length > 0)
	);
</script>

<div class="mx-auto max-w-3xl px-4 py-6 sm:px-6">
	<header class="mb-6 flex flex-wrap items-center justify-between gap-3">
		<Button
			variant="ghost"
			href={resolve('/')}
			class="-ms-2 h-11 gap-2 rounded-[10px] px-3 text-base hover:bg-foreground/5 has-[>svg]:px-3"
		>
			<ArrowLeft class="size-5 text-muted-foreground" strokeWidth={1.75} />
			{m.nav_home()}
		</Button>
		<div class="flex flex-wrap items-center gap-3">
			<TextSizeToggle />
			<LanguageToggle />
		</div>
	</header>

	<h1 class="text-3xl font-bold">{localize('Βιβλιοθήκη Θεωρίας', 'Theory Library')}</h1>
	<p class="mt-2 text-lg text-muted-foreground">{m.library_intro()}</p>

	<div class="mt-6">
		<label for="library-search" class="block text-base font-medium text-foreground">
			{m.library_search_label()}
		</label>
		<div
			class="mt-2 flex items-center gap-2 rounded-[12px] border border-hairline bg-card px-3 focus-within:outline-3 focus-within:outline-brand"
		>
			<Search class="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
			<input
				id="library-search"
				type="search"
				bind:value={query}
				placeholder={m.library_search_placeholder()}
				class="min-h-12 w-full bg-transparent text-lg text-foreground placeholder:text-muted-foreground focus:outline-none"
			/>
		</div>
	</div>

	{#if searching && courses.length === 0}
		<p
			class="mt-8 rounded-[14px] border border-hairline bg-card px-5 py-4 text-lg text-foreground"
			role="status"
		>
			{m.library_search_empty({ query: query.trim() })}
		</p>
	{/if}

	<div class="mt-6 space-y-4">
		{#each courses as course, ci (course.id)}
			<details class="rounded-[14px] border border-hairline bg-card" open={searching || ci === 0}>
				<summary
					class="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-5 py-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
				>
					<span class="text-xl leading-7 font-semibold text-foreground">{course.title}</span>
					<span class="shrink-0 text-base text-muted-foreground tabular-nums">
						{m.library_subsections_count({ count: String(course.count) })}
					</span>
				</summary>
				<div class="border-t border-hairline px-5 py-4">
					{#each course.chapters as chapter, hi (hi)}
						<div class={hi > 0 ? 'mt-5' : ''}>
							<h2 class="mb-1 text-lg font-medium text-muted-foreground">{chapter.title}</h2>
							<ul class="ml-4 list-disc space-y-1.5">
								{#each chapter.subsections as sub, si (si)}
									<li>
										<a
											class="inline-flex min-h-11 items-center py-1 text-lg underline hover:text-primary"
											href={resolve('/library/[course]/[sub]', {
												course: course.id,
												sub: sub.id
											})}>{sub.title}</a
										>
									</li>
								{/each}
							</ul>
						</div>
					{/each}
				</div>
			</details>
		{/each}
	</div>
</div>
