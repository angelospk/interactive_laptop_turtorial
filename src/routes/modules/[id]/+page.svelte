<script lang="ts">
	import { page } from '$app/stores';
	import type { Lesson } from '$lib/db/schema';
	import type { UserLessonProgress } from '$lib/types';
	import { Button } from '$lib/components/ui/button';
	import LessonCard from '$lib/components/ui/lesson/LessonCard.svelte';
	import { ArrowLeft, Info } from '@lucide/svelte';
	import * as m from '$lib/paraglide/messages.js';
	import { isLessonLocked } from '$lib/utils/progress';
	import { reveal } from '$lib/actions/reveal';
	import LessonSteps from '$lib/components/LessonSteps.svelte';
	import { moduleIcon } from '$lib/config/moduleIcons';
	import { isNavigableLesson, navigationPosition } from '$lib/lessons/lessonNavigation';
	import { splitTrialTitle } from '$lib/utils/moduleTitle';
	import { buildLessonSections } from '$lib/config/moduleOrganization';

	let { data } = $props();

	const messages = m as unknown as Record<string, (() => string) | undefined>;
	let heading = $derived(
		splitTrialTitle((data.moduleTitleKey && messages[data.moduleTitleKey]?.()) || $page.params.id!)
	);
	let moduleTitle = $derived(heading.title);
	let moduleDescription = $derived(
		data.moduleDescriptionKey ? messages[data.moduleDescriptionKey]?.() : undefined
	);

	let moduleLessons = $derived(data.moduleLessons || []);
	let progress = $derived((data.progress || {}) as Record<string, UserLessonProgress | undefined>);

	let doneCount = $derived(moduleLessons.filter((lesson) => progress[lesson.id]?.completed).length);
	let Icon = $derived(moduleIcon($page.params.id!));

	// For long modules, split the lessons into labelled sub-sections (null = plain grid).
	let sections = $derived(buildLessonSections($page.params.id!, moduleLessons));

	// Notice surfaced after a guarded redirect from a lesson URL (locked / missing).
	let notice = $derived($page.url.searchParams.get('notice'));

	const listClass =
		'divide-y divide-hairline overflow-hidden rounded-[14px] border border-hairline bg-card';

	type ModuleLesson = Omit<Lesson, 'config'>;
	function checkLocked(index: number, lesson: ModuleLesson) {
		return isLessonLocked(index, lesson, moduleLessons, progress);
	}
</script>

<svelte:head>
	<title>{moduleTitle} — {m.app_title()}</title>
</svelte:head>

<main class="min-h-[100dvh] bg-desk">
	<div class="mx-auto max-w-6xl px-4 py-4 sm:px-6 md:py-6">
		<header data-reveal use:reveal>
			<Button
				variant="ghost"
				href="/"
				class="-ms-3 h-11 gap-2 rounded-[10px] px-3 text-base hover:bg-foreground/5 has-[>svg]:px-3"
			>
				<ArrowLeft class="size-5 text-muted-foreground" strokeWidth={1.75} />
				{m.back_to_modules()}
			</Button>

			<div class="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start">
				<span class="key flex size-16 shrink-0 items-center justify-center">
					<Icon class="size-8" strokeWidth={1.5} aria-hidden="true" />
				</span>
				<div class="min-w-0 flex-1">
					<h1 class="text-3xl leading-[1.15] font-semibold text-foreground sm:text-4xl">
						{moduleTitle}
					</h1>
					{#if moduleDescription}
						<p class="mt-2 max-w-2xl text-lg leading-7 text-muted-foreground">
							{moduleDescription}
						</p>
					{/if}
					{#if heading.trial}
						<p class="mt-2 text-base text-muted-foreground">{m.module_trial()}</p>
					{/if}
					{#if moduleLessons.length > 0}
						<div class="mt-5 max-w-md">
							<LessonSteps done={doneCount} total={moduleLessons.length} />
							<p class="mt-2 text-base text-muted-foreground tabular-nums">
								{m.lessons_done_of({
									done: String(doneCount),
									total: String(moduleLessons.length)
								})}
							</p>
						</div>
					{/if}
				</div>
			</div>
		</header>

		{#if notice === 'locked' || notice === 'missing'}
			<div
				class="mt-8 flex items-center gap-3 rounded-[14px] border border-hairline bg-card px-5 py-4"
				role="status"
			>
				<Info class="size-5 shrink-0 text-amber-700" strokeWidth={1.75} aria-hidden="true" />
				<p class="text-base text-foreground">
					{#if notice === 'locked'}
						{m.notice_locked()}
					{:else}
						{m.notice_missing()}
					{/if}
				</p>
			</div>
		{/if}

		{#snippet lessonItem(lesson: ModuleLesson, index: number)}
			<li>
				<LessonCard
					{lesson}
					progress={progress[lesson.id]}
					isLocked={checkLocked(index, lesson)}
					href={`/modules/${$page.params.id}/${encodeURIComponent(lesson.lessonKey)}`}
					number={isNavigableLesson(lesson) ? navigationPosition(moduleLessons, index) : undefined}
				/>
			</li>
		{/snippet}

		{#if moduleLessons.length > 0}
			{#if sections}
				<!-- Long module: lessons grouped into labelled sub-sections -->
				<div class="mt-8 divide-y divide-hairline border-t border-hairline">
					{#each sections as section (section.title)}
						<section
							class="grid grid-cols-1 gap-5 py-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10"
						>
							<h2 class="text-xl leading-7 font-semibold text-foreground">{section.title}</h2>
							<ul class={listClass}>
								{#each section.items as { lesson, index } (lesson.id)}
									{@render lessonItem(lesson, index)}
								{/each}
							</ul>
						</section>
					{/each}
				</div>
			{:else}
				<ul class="mt-8 {listClass}">
					{#each moduleLessons as lesson, i (lesson.id)}
						{@render lessonItem(lesson, i)}
					{/each}
				</ul>
			{/if}
		{:else}
			<div class="mt-8 rounded-[14px] border border-hairline bg-card px-6 py-12 text-center">
				<p class="text-base text-muted-foreground">{m.no_lessons_in_module()}</p>
				<Button class="key key-primary mt-6 h-12 px-6 text-base" href="/">{m.nav_home()}</Button>
			</div>
		{/if}
	</div>
</main>
