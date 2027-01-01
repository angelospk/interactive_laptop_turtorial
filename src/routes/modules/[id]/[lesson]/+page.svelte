<script lang="ts">
	import { afterNavigate, goto, replaceState } from '$app/navigation';
	import { resolve } from '$lib/i18n/paths';
	import type { ComponentProps } from 'svelte';
	import LessonRunner from '$lib/components/lessons/LessonRunner.svelte';
	import ComputerLessonPreview from '$lib/components/lessons/ComputerLessonPreview.svelte';
	import { needsComputer } from '$lib/lessons/phoneLearning';
	import { phoneSurface } from '$lib/lessons/phoneSurface.svelte';
	import { ArrowLeft } from '@lucide/svelte';
	import * as m from '$lib/paraglide/messages.js';
	import { localePrefix } from '$lib/i18n/localePath';
	import { getLocale } from '$lib/paraglide/runtime';
	import { rememberTitle } from '$lib/offlineLessons';
	import { localProgress } from '$lib/localProgress.svelte';
	import { IS_STATIC_SITE } from '$lib/runtimeConfig';

	let { data } = $props();
	const screen = phoneSurface();
	const phone = $derived(screen.platform);
	let practiceHere = $state(false);

	// SSR decides the initial lesson via `startIndex`; the client only mirrors
	// advancement afterwards. No `$effect` racing against `$page.params` here.
	let moduleLessons = $derived(data.moduleLessons || []);
	let progress = $derived(
		((IS_STATIC_SITE ? localProgress.progress : data.progress) || {}) as unknown as ComponentProps<
			typeof LessonRunner
		>['progress']
	);

	// `replaceState` is shallow: it rewrites the address bar but leaves the route
	// params, `page.url` and so `data.startIndex` at the last real navigation. The
	// runner therefore follows `startIndex` only when a real navigation happened,
	// which `afterNavigate` counts (it does not fire for replaceState or for the
	// `invalidateAll()` that saving progress triggers).
	let startIndex = $derived(data.startIndex ?? 0);
	let navigation = $state(0);
	afterNavigate(() => {
		navigation++;
		shownKey = null;
		practiceHere = false;
	});

	// The tab title names the lesson on screen (and is what the offline page
	// lists it by). Moving inside the runner is shallow, so it is tracked here.
	const messages = m as unknown as Record<string, (() => string) | undefined>;
	let shownKey = $state<string | null>(null);
	let shownLesson = $derived(
		moduleLessons.find((l: { lessonKey: string }) => l.lessonKey === shownKey) ??
			moduleLessons[startIndex]
	);
	let lessonTitle = $derived(
		(shownLesson && messages[shownLesson.titleKey]?.()) || shownLesson?.lessonKey || ''
	);
	// Noted for the offline page, which may only have this lesson's data cached.
	$effect(() => {
		if (shownLesson) {
			rememberTitle(
				`${localePrefix(getLocale())}/modules/${data.moduleId}/${encodeURIComponent(shownLesson.lessonKey)}`,
				lessonTitle
			);
		}
	});

	function backToGrid() {
		goto(resolve('/modules/[id]', { id: data.moduleId }));
	}

	// Keep the URL in step with in-runner navigation so a refresh stays put.
	// Shallow (replaceState) — the lesson list is already loaded, no reload needed.
	function handleLessonChange(lessonKey: string) {
		if (!lessonKey) return;
		shownKey = lessonKey;
		replaceState(
			resolve('/modules/[id]/[lesson]', {
				id: data.moduleId,
				lesson: encodeURIComponent(lessonKey)
			}),
			{}
		);
	}
</script>

<!--
	The page owns the viewport and the lesson takes all of it. The breadcrumb and
	lesson navigation live in a bar laid over the lesson that hides once the
	learner starts. Previously that chrome sat above the lesson and ate ~240px of
	a laptop screen, leaving the simulation small inside a purple margin.
-->
<svelte:head>
	<title>{lessonTitle} — {m.app_title()}</title>
</svelte:head>

<div class="lesson-page">
	{#if shownLesson && needsComputer(shownLesson) && !screen.ready}
		<p class="p-6 text-lg" role="status">{lessonTitle}</p>
	{:else if shownLesson && phone && needsComputer(shownLesson) && !practiceHere}
		{#key shownLesson.id}
			<ComputerLessonPreview
				lesson={shownLesson}
				title={lessonTitle}
				platform={phone}
				openPractice={() => (practiceHere = true)}
			/>
		{/key}
	{:else if moduleLessons.length > 0}
		<LessonRunner
			lessons={moduleLessons}
			{progress}
			startIndex={practiceHere && shownLesson
				? moduleLessons.findIndex((l) => l.id === shownLesson.id)
				: startIndex}
			{navigation}
			moduleId={data.moduleId}
			onLessonChange={handleLessonChange}
			onExit={backToGrid}
			nextModuleId={data.nextModuleId}
			isLastModule={data.isLastModule}
		>
			{#snippet crumbs()}
				<!-- Breadcrumb doubles as the way back; a separate "back" button was a
				     third row saying the same thing. -->
				<nav aria-label={m.breadcrumb_aria()} class="flex min-w-0 items-center gap-1 text-base">
					<a class="crumb-link" href={resolve('/')}>{m.nav_home()}</a>
					<span aria-hidden="true" class="text-muted-foreground">›</span>
					<a
						class="crumb-link crumb-current"
						href={resolve('/modules/[id]', { id: data.moduleId })}
					>
						<ArrowLeft class="h-5 w-5 shrink-0" aria-hidden="true" />
						<span class="truncate">{m.breadcrumb_lessons()}</span>
					</a>
				</nav>
			{/snippet}
		</LessonRunner>
	{/if}
</div>

<style>
	/* Viewport-owned layout: the runner gets exactly the screen. Every
	   descendant keeps `min-height: 0` so the scroll happens inside the lesson
	   content, never on the page. */
	.lesson-page {
		block-size: 100svh;
		block-size: 100dvh;
		display: flex;
		flex-direction: column;
	}

	.crumb-link {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-block-size: 44px;
		padding-inline: 0.5rem;
		border-radius: 0.5rem;
		color: var(--muted-foreground);
	}

	@media (max-width: 640px) {
		.crumb-link {
			padding-inline: 0.25rem;
		}
	}

	.crumb-current {
		color: var(--foreground);
		font-weight: 600;
	}

	.crumb-link:hover {
		background: color-mix(in oklab, currentColor 8%, transparent);
	}

	.crumb-link:focus-visible {
		outline: 3px solid var(--ring, #2563eb);
		outline-offset: 2px;
	}
</style>
