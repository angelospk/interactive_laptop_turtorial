<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { Button } from '$lib/components/ui/button';
	import LanguageToggle from '$lib/components/LanguageToggle.svelte';
	import TextSizeToggle from '$lib/components/TextSizeToggle.svelte';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import { localProgress } from '$lib/localProgress.svelte';
	import { CHALLENGE_PARAM, decodeChallenge, type ChallengePayload } from '$lib/challenge/codec';
	import * as m from '$lib/paraglide/messages.js';

	const MOUSE_LESSON_TYPES = new Set([
		'hover',
		'double-click',
		'right-click',
		'drag',
		'typing',
		'keyboard-action',
		'desktop-simulation',
		'mac-simulation',
		'window-management',
		'file-explorer',
		'browser'
	]);

	let { data } = $props();

	const messages = m as unknown as Record<string, (() => string) | undefined>;

	let decoded = $state(false);
	let payload = $state<ChallengePayload | null>(null);
	let touchOnly = $state(false);
	let origin = $state('');
	let headingEl = $state<HTMLElement | null>(null);

	const lessons = $derived(data.lessons ?? []);
	const lesson = $derived(
		payload ? (lessons.find((entry) => entry.id === payload?.lessonId) ?? null) : null
	);
	const title = $derived(lesson ? messages[lesson.titleKey]?.() || lesson.lessonKey : '');
	const completedHere = $derived(
		!!lesson && localProgress.hydrated && !!localProgress.progress[lesson.id]?.completed
	);
	const needsMouseOnTouch = $derived(
		touchOnly && !!lesson && MOUSE_LESSON_TYPES.has(lesson.lessonType)
	);
	const view = $derived<'loading' | 'damaged' | 'mouse' | 'completed' | 'valid'>(
		!decoded || !localProgress.hydrated
			? 'loading'
			: !payload || !lesson
				? 'damaged'
				: needsMouseOnTouch
					? 'mouse'
					: completedHere
						? 'completed'
						: 'valid'
	);
	const lessonHref = $derived(
		lesson
			? resolve('/modules/[id]/[lesson]', {
					id: lesson.moduleId,
					lesson: encodeURIComponent(lesson.lessonKey)
				})
			: resolve('/')
	);
	const canonicalHref = $derived(`${origin}${resolve('/challenge')}`);

	onMount(() => {
		const raw = new URLSearchParams(window.location.search).get(CHALLENGE_PARAM);
		payload = raw === null ? null : decodeChallenge(raw);
		touchOnly =
			window.matchMedia('(pointer: coarse)').matches &&
			!window.matchMedia('(any-pointer: fine)').matches;
		origin = window.location.origin;
		decoded = true;
		if (raw !== null) {
			const cleanUrl = resolve('/challenge');
			tick().then(() => {
				try {
					replaceState(cleanUrl, {});
				} catch {
					window.history.replaceState(window.history.state, '', cleanUrl);
				}
			});
		}
	});

	// Replacing the loading state moves the keyboard and a screen reader to the result.
	$effect(() => {
		const currentView = view;
		if (currentView === 'loading') return;
		tick().then(() => headingEl?.focus());
	});
</script>

<svelte:head>
	<title>{localize('Μια πρόσκληση για σένα', 'An invitation for you')}</title>
	<meta
		name="description"
		content={localize(
			'Ένα μικρό μάθημα για υπολογιστή και κινητό. Δωρεάν, χωρίς λογαριασμό.',
			'A small lesson for computer and phone. Free, no account.'
		)}
	/>
	<meta property="og:title" content={localize('Μια πρόσκληση για σένα', 'An invitation for you')} />
	<meta
		property="og:description"
		content={localize(
			'Ένα μικρό μάθημα για υπολογιστή και κινητό. Δωρεάν, χωρίς λογαριασμό.',
			'A small lesson for computer and phone. Free, no account.'
		)}
	/>
	<meta name="robots" content="noindex" />
	<link rel="canonical" href={canonicalHref} />
</svelte:head>

<main class="min-h-[100dvh] bg-desk">
	<div class="mx-auto flex min-h-[100dvh] max-w-xl flex-col px-4 py-6 sm:px-6 sm:py-10">
		<div class="mb-4 flex flex-wrap items-center justify-end gap-3">
			<TextSizeToggle />
			<LanguageToggle />
		</div>

		<section class="shadow-soft my-auto rounded-[14px] border border-hairline bg-card p-6 sm:p-8">
			{#if view === 'loading'}
				<p class="text-lg text-foreground" role="status">
					{localize('Ανοίγουμε την πρόσκληση…', 'Opening the invitation…')}
				</p>
			{:else if view === 'damaged'}
				<h1
					bind:this={headingEl}
					tabindex="-1"
					class="text-2xl leading-8 font-semibold text-foreground focus:outline-none sm:text-3xl sm:leading-10"
				>
					{localize('Ο σύνδεσμος δεν άνοιξε σωστά.', "The link didn't open correctly.")}
				</h1>
				<p class="mt-3 text-lg leading-relaxed text-muted-foreground">
					{localize(
						'Δεν πειράζει, μπορείς να ξεκινήσεις από εδώ.',
						'No worries, you can start from here.'
					)}
				</p>
				<Button href={resolve('/')} class="key key-primary mt-6 h-14 w-full text-lg">
					{localize('Δες τα μαθήματα', 'See the lessons')}
				</Button>
			{:else}
				<h1
					bind:this={headingEl}
					tabindex="-1"
					class="text-2xl leading-8 font-semibold text-foreground focus:outline-none sm:text-3xl sm:leading-10"
				>
					{localize(
						'Κάποιος σε προσκάλεσε να δοκιμάσεις αυτό το μάθημα!',
						'Someone invited you to try this lesson!'
					)}
				</h1>
				<p class="mt-3 text-xl font-medium text-foreground">«{title}»</p>
				{#if payload?.from}
					<p class="mt-1 text-base text-muted-foreground">
						{localize('Πρόσκληση από:', 'Invitation from:')}
						{payload.from}
					</p>
				{/if}

				{#if view === 'mouse'}
					<p class="mt-4 text-lg leading-relaxed text-foreground">
						{localize(
							'Αυτό το μάθημα γίνεται με ποντίκι ή πληκτρολόγιο. Ανοίξτε τον ίδιο σύνδεσμο σε υπολογιστή.',
							'This lesson is done with a mouse or keyboard. Open the same link on a computer.'
						)}
					</p>
					<Button href={resolve('/apates')} class="key key-primary mt-6 h-14 w-full text-lg">
						{localize('Δοκίμασε την «Απάτη ή Όχι;»', 'Try “Scam or Not?”')}
					</Button>
					<a
						href={lessonHref}
						class="mt-4 inline-flex min-h-12 w-full items-center justify-center px-3 text-base font-medium text-brand underline underline-offset-4"
					>
						{localize('Άνοιγμα έτσι κι αλλιώς', 'Open it anyway')}
					</a>
				{:else if view === 'completed'}
					<p class="mt-4 text-lg leading-relaxed text-foreground">
						{localize(
							'Το έχεις ήδη κάνει. Θέλεις να το ξανακάνεις;',
							'You have already done this. Want to do it again?'
						)}
					</p>
					<Button href={lessonHref} class="key key-primary mt-6 h-14 w-full text-lg">
						{localize('Ναι, ξανά', 'Yes, again')}
					</Button>
					<a
						href={resolve('/')}
						class="mt-4 inline-flex min-h-12 w-full items-center justify-center px-3 text-base font-medium text-foreground underline underline-offset-4"
					>
						{localize('Πίσω στην αρχική', 'Back to home')}
					</a>
				{:else}
					<p class="mt-4 text-lg leading-relaxed text-muted-foreground">
						{localize(
							"Κάν' το με την ησυχία σου. Δεν χρειάζεται λογαριασμός και δεν μετράει ο χρόνος.",
							'Take your time. No account needed, and the time does not count.'
						)}
					</p>
					<Button href={lessonHref} class="key key-primary mt-6 h-14 w-full text-lg">
						{localize('Ας το δοκιμάσω', 'Let me try it')}
					</Button>
				{/if}
			{/if}
		</section>
	</div>
</main>
