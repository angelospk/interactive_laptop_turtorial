<script lang="ts">
	import { resolve } from '$lib/i18n/paths';
	import { localePrefix } from '$lib/i18n/localePath';
	import { getLocale } from '$lib/paraglide/runtime';
	import { rememberTitle } from '$lib/offlineLessons';
	import LanguageToggle from '$lib/components/LanguageToggle.svelte';
	import TextSizeToggle from '$lib/components/TextSizeToggle.svelte';
	import MarkdownView from '$lib/components/content/MarkdownView.svelte';
	import TocSidebar from '$lib/components/content/TocSidebar.svelte';
	import LessonNavBar from '$lib/components/content/LessonNavBar.svelte';
	import ScrollToTop from '$lib/components/content/ScrollToTop.svelte';
	import type { TocEntry } from '$lib/components/content/renderMarkdown';
	import { Button } from '$lib/components/ui/button';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import * as m from '$lib/paraglide/messages.js';
	import { localize } from '$lib/i18n/ui';
	let { data } = $props();

	const messages = m as unknown as Record<string, (() => string) | undefined>;
	const moduleTitle = (id: string) => messages[`${id}_title`]?.() ?? id;

	let toc = $state<TocEntry[]>([]);
	// Noted for the offline page, which may only have this page's data cached.
	$effect(() => {
		rememberTitle(
			`${localePrefix(getLocale())}/library/${data.courseId}/${data.sub.id}`,
			data.sub.title
		);
	});
</script>

<LessonNavBar {toc} courseId={data.courseId} prev={data.prev} next={data.next} />
<ScrollToTop />

<svelte:head>
	<title>{data.sub.title} — {localize('Βιβλιοθήκη', 'Library')}</title>
</svelte:head>

<div class="mx-auto max-w-6xl px-4 pt-20 pb-8 sm:px-6 lg:flex lg:gap-8">
	<div class="min-w-0 flex-1 lg:max-w-3xl">
		<!-- breadcrumb -->
		<nav class="mb-4 flex flex-wrap items-center gap-x-1 text-base text-muted-foreground">
			<a class="hover:text-foreground hover:underline" href={resolve('/')}>{m.nav_home()}</a>
			<span aria-hidden="true">›</span>
			<a class="hover:text-foreground hover:underline" href={resolve('/library')}
				>{localize('Βιβλιοθήκη', 'Library')}</a
			>
			<span class="mx-1">›</span>
			<span>{data.courseTitle}</span>
			<span class="mx-1">›</span>
			<span>{data.chapterTitle}</span>
		</nav>
		<div class="mb-4 flex flex-wrap items-center gap-3"><TextSizeToggle /><LanguageToggle /></div>
		<h1 class="mb-6 text-2xl font-bold sm:text-3xl">{data.sub.title}</h1>

		<MarkdownView mdPath={data.sub.mdPath} sourceUrl={data.sub.sourceUrl} bind:toc />

		{#if data.sub.lessonLinks?.length}
			<div class="mt-8 border-t pt-4">
				<h3 class="mb-3 font-semibold">
					{localize('Δοκιμάστε το στην πράξη', 'Try it in practice')}
				</h3>
				<ul class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
					{#each data.sub.lessonLinks as link, li (li)}
						<li>
							<a
								class="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-3 text-base font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
								href={resolve('/modules/[id]/[lesson]', { id: link.module, lesson: link.lesson })}
							>
								<span aria-hidden="true">▶</span>
								{link.label ?? localize('Άσκηση', 'Exercise')}
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if data.sub.modules.length}
			<div class="mt-6 {data.sub.lessonLinks?.length ? '' : 'border-t pt-4'}">
				<h3 class="mb-2 font-semibold">{localize('Σχετικές ασκήσεις', 'Related exercises')}</h3>
				<ul class="flex flex-wrap gap-2">
					{#each data.sub.modules as mod, mi (mi)}
						<li>
							<a
								class="inline-block rounded-lg bg-secondary px-4 py-2 text-base hover:bg-secondary/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
								href={resolve('/modules/[id]', { id: mod })}>{moduleTitle(mod)}</a
							>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		<!-- prev / next -->
		<div class="mt-10 flex items-stretch justify-between gap-3 border-t pt-6">
			{#if data.prev}
				<Button
					variant="outline"
					class="h-auto max-w-[48%] flex-col items-start py-2 text-left whitespace-normal"
					href={resolve('/library/[course]/[sub]', { course: data.courseId, sub: data.prev.id })}
				>
					<span class="flex items-center gap-1 text-sm text-muted-foreground"
						><ChevronLeft class="h-3 w-3" /> {localize('Προηγούμενο', 'Previous')}</span
					>
					<span class="text-base leading-snug font-medium break-words whitespace-normal"
						>{data.prev.title}</span
					>
				</Button>
			{:else}
				<span></span>
			{/if}
			{#if data.next}
				<Button
					variant="outline"
					class="h-auto max-w-[48%] flex-col items-end py-2 text-right whitespace-normal"
					href={resolve('/library/[course]/[sub]', { course: data.courseId, sub: data.next.id })}
				>
					<span class="flex items-center gap-1 text-sm text-muted-foreground"
						>{localize('Επόμενο', 'Next')} <ChevronRight class="h-3 w-3" /></span
					>
					<span class="text-base leading-snug font-medium break-words whitespace-normal"
						>{data.next.title}</span
					>
				</Button>
			{/if}
		</div>
	</div>

	<!-- desktop TOC (sticky sidebar) -->
	{#if toc.length}
		<aside class="hidden w-56 shrink-0 lg:block">
			<TocSidebar {toc} />
		</aside>
	{/if}
</div>
