<script lang="ts">
	import { phoneSurface } from '$lib/lessons/phoneSurface.svelte';
	import { needsComputer } from '$lib/lessons/phoneLearning';
	import { page } from '$app/stores';
	import { browser } from '$app/environment';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import { localProgress } from '$lib/localProgress.svelte';
	import { IS_STATIC_SITE } from '$lib/runtimeConfig';
	import LanguageToggle from '$lib/components/LanguageToggle.svelte';
	import TextSizeToggle from '$lib/components/TextSizeToggle.svelte';
	import type { Lesson } from '$lib/db/schema';
	import type { UserLessonProgress } from '$lib/types';
	import { Button } from '$lib/components/ui/button';
	import LessonCard from '$lib/components/ui/lesson/LessonCard.svelte';
	import SiteTour, { type SiteTourStep } from '$lib/components/SiteTour.svelte';
	import { ArrowLeft, ArrowRight, Check, HelpCircle, Info } from '@lucide/svelte';
	import * as m from '$lib/paraglide/messages.js';
	import { isLessonLocked } from '$lib/utils/progress';
	import { reveal } from '$lib/actions/reveal';
	import LessonSteps from '$lib/components/LessonSteps.svelte';
	import { moduleIcon } from '$lib/config/moduleIcons';
	import { splitTrialTitle } from '$lib/utils/moduleTitle';
	import { buildLessonSections, pickModuleNextLesson } from '$lib/config/moduleOrganization';

	let { data } = $props();
	const screen = phoneSurface();

	let siteTourOpen = $state(false);
	let tourContainer = $state<HTMLElement>();

	const moduleTourSteps: readonly SiteTourStep[] = $derived([
		{
			id: 'back',
			target: 'module-back',
			title: localize('Πίσω στα μαθήματα', 'Back to lessons'),
			text: localize(
				'Με αυτό το κουμπί γυρίζεις στην αρχική σελίδα, όπου βρίσκονται όλα τα μαθήματα.',
				'This button takes you back to the home page, where all the lessons are.'
			)
		},
		{
			id: 'next',
			target: 'module-next',
			title: localize('Το επόμενο βήμα', 'Your next step'),
			text: localize(
				'Εδώ σου προτείνουμε ποιο μάθημα ταιριάζει να κάνεις τώρα. Πάτησέ το και θα ανοίξει αμέσως.',
				'Here is the lesson we suggest you do next. Tap it and it opens straight away.'
			)
		},
		{
			id: 'lessons',
			target: 'module-lessons',
			title: localize('Όλα τα μαθήματα του θέματος', 'All lessons in this topic'),
			text: localize(
				'Πιο κάτω βλέπεις όλα τα μαθήματα αυτής της ενότητας. Μπορείς να πατήσεις όποιο θέλεις, με όποια σειρά σε βολεύει.',
				'Below you can see every lesson in this topic. Tap any of them, in whatever order suits you.'
			)
		}
	]);

	const messages = m as unknown as Record<string, (() => string) | undefined>;
	let heading = $derived(
		splitTrialTitle((data.moduleTitleKey && messages[data.moduleTitleKey]?.()) || $page.params.id!)
	);
	let moduleTitle = $derived(heading.title);
	let moduleDescription = $derived(
		data.moduleDescriptionKey ? messages[data.moduleDescriptionKey]?.() : undefined
	);

	let moduleLessons = $derived(data.moduleLessons || []);
	let progress = $derived(
		(IS_STATIC_SITE ? localProgress.progress : data.progress || {}) as unknown as Record<
			string,
			UserLessonProgress | undefined
		>
	);

	let doneCount = $derived(moduleLessons.filter((lesson) => progress[lesson.id]?.completed).length);
	let Icon = $derived(moduleIcon($page.params.id!));

	// For long modules, split the lessons into labelled sub-sections (null = plain grid).
	let sections = $derived(buildLessonSections($page.params.id!, moduleLessons));
	// One clear next step for this module: first unfinished base lesson, then extras.
	let nextLesson = $derived(pickModuleNextLesson($page.params.id!, moduleLessons, progress));
	const computerModule = $derived(!!screen.platform && moduleLessons.some(needsComputer));
	const previewNext = $derived(!!screen.platform && nextLesson && needsComputer(nextLesson));
	let nextLessonTitle = $derived(
		(nextLesson &&
			(messages[nextLesson.titleKey]?.() ?? nextLesson.titleKey ?? nextLesson.lessonKey)) ||
			''
	);

	// Notice surfaced after a guarded redirect from a lesson URL (locked / missing).
	// Read from the client only: url.searchParams is unavailable while prerendering.
	let notice = $derived(browser ? new URLSearchParams($page.url.search).get('notice') : null);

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

<main bind:this={tourContainer} class="relative min-h-[100dvh] bg-desk">
	<div class="mx-auto max-w-6xl px-4 py-4 sm:px-6 md:py-6">
		<header data-reveal use:reveal>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<Button
					variant="ghost"
					href={resolve('/')}
					class="-ms-3 h-11 gap-2 rounded-[10px] px-3 text-base hover:bg-foreground/5 has-[>svg]:px-3"
					data-wizard-target="module-back"
				>
					<ArrowLeft class="size-5 text-muted-foreground" strokeWidth={1.75} />
					{m.back_to_modules()}
				</Button>
				<div class="flex flex-wrap items-center gap-3">
					<Button
						variant="ghost"
						onclick={() => (siteTourOpen = true)}
						class="min-h-12 justify-start gap-2 rounded-[10px] text-base hover:bg-foreground/5 has-[>svg]:px-3"
						data-testid="open-site-tour"
					>
						<HelpCircle class="size-5 text-muted-foreground" strokeWidth={1.75} />
						{localize('Πώς λειτουργεί η σελίδα', 'How this page works')}
					</Button>
					<TextSizeToggle compact={!!screen.platform} />
					<LanguageToggle />
				</div>
			</div>

			<div class="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start">
				<span class="key flex size-16 shrink-0 items-center justify-center">
					<Icon class="size-8" strokeWidth={1.5} aria-hidden="true" />
				</span>
				<div class="min-w-0 flex-1">
					<h1 class="text-3xl leading-[1.15] font-semibold text-foreground sm:text-4xl">
						{moduleTitle}
					</h1>
					{#if computerModule}
						<p
							class="mt-2 max-w-2xl text-lg leading-7 text-muted-foreground"
							data-testid="computer-module"
						>
							{localize(
								'Στο κινητό θα δείτε σύντομα παραδείγματα. Για τις ασκήσεις με ποντίκι ή πληκτρολόγιο θα χρειαστείτε υπολογιστή.',
								'See short examples on this phone. Use a computer for mouse and keyboard exercises.'
							)}
						</p>
					{:else if moduleDescription}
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

		{#if moduleLessons.length > 0}
			{#if nextLesson}
				<section
					class="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-brand/30 bg-brand/[0.05] px-5 py-4"
					aria-labelledby="module-next-step"
					data-wizard-target="module-next"
				>
					<div class="min-w-0">
						<p id="module-next-step" class="text-base font-medium text-brand">
							{m.module_next_step()}
						</p>
						<p class="mt-1 text-lg font-semibold text-foreground sm:text-xl">
							{nextLessonTitle}
						</p>
					</div>
					<Button
						href={resolve('/modules/[id]/[lesson]', {
							id: $page.params.id!,
							lesson: encodeURIComponent(nextLesson.lessonKey)
						})}
						class="key key-primary h-auto min-h-12 gap-2 px-5 py-2 text-base whitespace-normal"
						data-testid="module-next-lesson"
					>
						{previewNext ? localize('Δείτε παράδειγμα', 'See example') : m.module_continue()}
						<ArrowRight class="size-5" strokeWidth={1.75} aria-hidden="true" />
					</Button>
				</section>
			{:else}
				<p
					class="mt-8 flex items-center gap-3 rounded-[14px] border border-hairline bg-card px-5 py-4 text-base text-foreground"
					role="status"
				>
					<Check class="size-5 shrink-0 text-success" strokeWidth={2} aria-hidden="true" />
					{m.module_all_done()}
				</p>
			{/if}
		{/if}

		{#snippet lessonItem(lesson: ModuleLesson, index: number)}
			<li data-wizard-target={index === 0 && !nextLesson ? 'module-next' : undefined}>
				<LessonCard
					{lesson}
					progress={progress[lesson.id]}
					isLocked={checkLocked(index, lesson)}
					href={resolve('/modules/[id]/[lesson]', {
						id: $page.params.id!,
						lesson: encodeURIComponent(lesson.lessonKey)
					})}
					recommended={nextLesson?.id === lesson.id}
					preview={!!screen.platform && needsComputer(lesson)}
				/>
			</li>
		{/snippet}

		{#if moduleLessons.length > 0}
			{#if sections}
				<!-- Long module: lessons grouped into labelled sub-sections -->
				<div
					class="mt-8 divide-y divide-hairline border-t border-hairline"
					data-wizard-target="module-lessons"
				>
					{#each sections as section (section.id ?? section.title)}
						{#if section.id === 'theory' || section.title === 'Θεωρία'}
							<!-- Theory stays available but folded, so the page leads with doing. -->
							<section class="py-8">
								<details
									class="rounded-[14px] border border-hairline bg-card"
									open={computerModule}
								>
									<summary
										class="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-5 py-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
									>
										<span class="text-xl leading-7 font-semibold text-foreground"
											>{localize(section.title, section.titleEn ?? section.title)}</span
										>
										<span class="text-base text-muted-foreground tabular-nums">
											{m.lessons_count({ count: String(section.items.length) })}
										</span>
									</summary>
									<ul class="divide-y divide-hairline border-t border-hairline">
										{#each section.items as { lesson, index } (lesson.id)}
											{@render lessonItem(lesson, index)}
										{/each}
									</ul>
								</details>
							</section>
						{:else}
							<section
								class="grid grid-cols-1 gap-5 py-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10"
							>
								<h2 class="text-xl leading-7 font-semibold text-foreground">
									{localize(section.title, section.titleEn ?? section.title)}
								</h2>
								<ul class={listClass}>
									{#each section.items as { lesson, index } (lesson.id)}
										{@render lessonItem(lesson, index)}
									{/each}
								</ul>
							</section>
						{/if}
					{/each}
				</div>
			{:else}
				<ul class="mt-8 {listClass}" data-wizard-target="module-lessons">
					{#each moduleLessons as lesson, i (lesson.id)}
						{@render lessonItem(lesson, i)}
					{/each}
				</ul>
			{/if}
		{:else}
			<div class="mt-8 rounded-[14px] border border-hairline bg-card px-6 py-12 text-center">
				<p class="text-base text-muted-foreground">{m.no_lessons_in_module()}</p>
				<Button class="key key-primary mt-6 h-12 px-6 text-base" href={resolve('/')}
					>{m.nav_home()}</Button
				>
			</div>
		{/if}
	</div>
	<SiteTour container={tourContainer} steps={moduleTourSteps} bind:open={siteTourOpen} />
</main>
