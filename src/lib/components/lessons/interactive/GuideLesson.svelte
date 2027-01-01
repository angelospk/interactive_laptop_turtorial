<script lang="ts">
	import { tick, untrack, onMount } from 'svelte';
	import { invalidate } from '$app/navigation';
	import { localProgress } from '$lib/localProgress.svelte';
	import { IS_STATIC_SITE, apiUrl } from '$lib/runtimeConfig';
	import type { Lesson } from '$lib/db/schema';
	import { Button } from '$lib/components/ui/button';
	import { Volume2, VolumeX, RotateCcw, LogOut, LifeBuoy, Hand } from '@lucide/svelte';
	import GuideSim from '$lib/components/guides/GuideSim.svelte';
	import GuideSpotlight from '../GuideSpotlight.svelte';
	import {
		guides,
		clipIdsFor,
		introClips,
		stepClip,
		hintClip,
		simConfigFor,
		waitForTarget
	} from '$lib/guides';
	import { loadGuideClips } from '$lib/guides/clipLoader';
	import type { Clip } from '$lib/guides/script';
	import {
		createGuide,
		begin,
		proceed,
		answer,
		act,
		help,
		clipEnded,
		nextStep,
		summary,
		type Answer,
		type GuideState
	} from '$lib/guides/machine';
	import type { GuideEvent } from '$lib/guides';
	import { createGuideAudio } from '$lib/guides/audio';
	import { hasGuideAudio } from '$lib/guides/audioManifest';
	import { guidePracticeLessonIds } from '$lib/guides/practice';
	import { localize } from '$lib/i18n/ui';

	let { lesson, onComplete, onBack } = $props<{
		lesson: Lesson;
		onComplete: (score: number, practiceLessonIds?: string[]) => void;
		onBack: () => void;
	}>();

	// Lesson content is Greek by design, like the scripts it plays.
	const MUTE_KEY = 'guide-muted';
	// A guide lesson never changes under the component (LessonRenderer keys it by id).
	const lessonId = untrack(() => lesson.id);
	const guide = untrack(
		() => guides[(lesson.config as { guideId?: string } | null)?.guideId ?? '']
	);
	const hasSound = guide && clipIdsFor(guide).some(hasGuideAudio);
	let clips = $state.raw<Map<string, Clip> | null>(null);
	let clipsError = $state(false);
	let clipsAttempt = 0;
	let clipsPromise: Promise<Map<string, Clip> | null> = Promise.resolve(null);

	function loadClips() {
		if (!guide) {
			clips = new Map();
			clipsPromise = Promise.resolve(clips);
			return;
		}
		const attempt = ++clipsAttempt;
		clipsError = false;
		clips = null;
		clipsPromise = loadGuideClips(guide.id)
			.then((loaded) => {
				if (attempt !== clipsAttempt) return null;
				clips = loaded;
				return loaded;
			})
			.catch((err) => {
				if (attempt !== clipsAttempt) return null;
				console.error('[GuideLesson] Failed to load guide clips:', err);
				clipsError = true;
				return null;
			});
	}

	onMount(() => {
		loadClips();
		return () => {
			clipsAttempt++;
		};
	});

	let tour = $state.raw<GuideState | null>(guide ? createGuide(guide) : null);
	function readMuted() {
		try {
			return typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
		} catch {
			return false;
		}
	}

	function rememberMuted(value: boolean) {
		try {
			localStorage.setItem(MUTE_KEY, value ? '1' : '0');
		} catch {
			// Storage can be blocked by privacy settings. Sound control still works.
		}
	}

	const startMuted = readMuted();
	let muted = $state(startMuted);
	/** Last clip with words, so the caption does not go blank between clips. */
	let lastClip = $state<string | null>(null);
	let unsaved = $state<Record<string, Answer>>({});
	let finishing = $state(false);
	let refreshFailed = $state(false);
	let stage = $state<HTMLElement>();
	/** Bumped to put the demo back as it started (see `ensureTarget`). */
	let simEpoch = $state(0);
	// Handed over once per demo: the browser resets its tabs whenever `config` is
	// read anew, so passing `tour.guide.simConfig` would reset the demo on every step.
	const simConfig = $derived(guide ? simConfigFor(guide, simEpoch) : {});

	let unavailable = $state(false);
	const audio = createGuideAudio({ muted: startMuted, onUnavailable: () => (unavailable = true) });

	function stopNarration() {
		saySeq++;
		audio.stop();
	}

	function visibilityChanged() {
		if (document.hidden) stopNarration();
		else if (tour?.phase === 'feedback') go(clipEnded(tour));
	}

	onMount(() => () => {
		stopNarration();
		audio.dispose?.();
	});

	let step = $derived(tour && tour.phase !== 'start' ? tour.guide.steps[tour.stepIndex] : null);
	let shownClip = $derived(tour?.clip ?? lastClip);
	let caption = $derived(shownClip ? (clips?.get(shownClip)?.caption ?? '') : '');
	let showingHint = $derived(
		tour?.phase === 'step' && step && shownClip === hintClip(tour.guide, step)
	);
	let recorded = $derived(!!shownClip && hasGuideAudio(shownClip));
	let spotlight = $derived(
		tour && (tour.phase === 'step' || tour.phase === 'feedback') ? (step?.target ?? null) : null
	);
	let result = $derived(tour ? summary(tour) : { known: 0, total: 0 });
	/** «Δοκιμάστε το»: this step waits for the learner to do it in the demo. */
	let practical = $derived(!!step?.task);

	let saySeq = 0;
	function say(id: string, onEnd: () => void) {
		const seq = ++saySeq;
		lastClip = id;
		unavailable = false;
		const ready = clips?.get(id)?.caption;
		if (ready !== undefined) {
			audio.play(id, ready, onEnd);
			if (tour) preloadUpcoming(tour);
			return;
		}
		void clipsPromise.then((loaded) => {
			if (seq !== saySeq) return;
			const caption = loaded?.get(id)?.caption;
			if (caption === undefined) {
				// Narration unavailable (load failed or clip missing): keep the guide
				// usable without playing a blank caption; the learner can retry above.
				onEnd();
				return;
			}
			audio.play(id, caption, onEnd);
			if (tour) preloadUpcoming(tour);
		});
	}

	function preloadUpcoming(state: GuideState) {
		let upcoming: string | null = null;
		if (state.phase === 'intro') {
			upcoming =
				introClips(state.guide)[state.introIndex + 1] ??
				stepClip(state.guide, state.guide.steps[0]);
		} else if (state.phase === 'feedback') {
			upcoming = nextStep(state).clip;
		}
		if (upcoming) audio.preload?.(upcoming);
	}

	/** Every transition goes through here: it plays the new clip. No idle nudges: the learner sets the pace. */
	function go(next: GuideState) {
		const prev = tour;
		if (next === prev) return;
		tour = next;
		if (next.clip && next.clip !== prev?.clip) {
			say(next.clip, () => tour && go(clipEnded(tour)));
		}
		if (next.phase === 'step' && (prev?.phase !== 'step' || prev.stepIndex !== next.stepIndex)) {
			ensureTarget(next.guide.steps[next.stepIndex].target);
			catchUp();
		}
	}

	// The learner may have clicked away from what this step shows (another tab,
	// another page). Rather than pointing at nothing, put the demo back. A target
	// can also show up a moment late (a call's mute button), so wait first.
	async function ensureTarget(target: string) {
		await tick();
		if (!stage) return;
		// After scrolling down to Skip on a short screen the next control can
		// be above the viewport. Return to the demo once, at the step change.
		stage.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
		if (await waitForTarget(stage, target, 2500)) return;
		if (step?.target === target) simEpoch++;
	}

	const focusOnMount = (el: HTMLElement) => el.focus();

	function toggleMute() {
		muted = !muted;
		audio.setMuted(muted);
		rememberMuted(muted);
		if (!muted && recorded) replay();
	}

	function replay() {
		if (!shownClip) return;
		const id = shownClip;
		// Replaying the guide's own clip keeps its ending (feedback still moves on).
		if (id === tour?.clip) say(id, () => tour && go(clipEnded(tour)));
		else say(id, () => {});
	}

	function respond(kind: Answer) {
		if (!tour || tour.phase !== 'step') return;
		record(tour, kind);
		go(answer(tour, kind));
	}

	/** The learner did something in the demo: on a practical step, the right thing moves on. */
	function onSimEvent(event: GuideEvent) {
		if (!tour) return;
		// A learner who is ahead types the next answer while the «well done»
		// still plays; keep it for the step that comes next.
		if (tour.phase === 'feedback') {
			ahead.push(event);
			return;
		}
		const next = act(tour, event);
		if (next === tour) return;
		record(tour, 'known');
		go(next);
	}

	let ahead: GuideEvent[] = [];

	/** A new step opened: what the learner did during the feedback may already solve it. */
	function catchUp() {
		const events = ahead;
		ahead = [];
		for (const [i, event] of events.entries()) {
			// Solved: the rest waits for the step after this one.
			if (tour?.phase !== 'step') {
				ahead = [...events.slice(i), ...ahead];
				return;
			}
			onSimEvent(event);
		}
	}

	function askHelp() {
		if (!tour) return;
		if (showingHint && step) go({ ...tour, clip: stepClip(tour.guide, step) });
		else go(help(tour));
	}

	function record(at: GuideState, kind: Answer) {
		const ids = at.guide.steps[at.stepIndex].lessonIds;
		for (const id of ids) latest[id] = kind;
		if (ids.length) save(Object.fromEntries(ids.map((id) => [id, kind])));
	}

	// Answers go out one after another, in the order given; a failed one is
	// tried once more, then kept for the retry at the end. Each request sends
	// only answers that are still the learner's latest, so a retried old answer
	// can never land after a newer one.
	const latest: Record<string, Answer> = {};
	let queue: Promise<unknown> = Promise.resolve();
	function save(answers: Record<string, Answer>) {
		queue = queue.then(async () => {
			const current = Object.fromEntries(
				Object.entries(answers).filter(([id, kind]) => latest[id] === kind)
			);
			if (Object.keys(current).length === 0) return;
			const rest = { ...unsaved };
			for (const id of Object.keys(answers)) delete rest[id];
			if ((await send(current)) || (await send(current))) {
				unsaved = rest;
				return;
			}
			unsaved = { ...rest, ...current };
		});
		return queue;
	}

	async function send(answers: Record<string, Answer>) {
		if (IS_STATIC_SITE) {
			localProgress.applyGuideAnswers(answers);
			return true;
		}
		try {
			const res = await fetch(apiUrl('/api/lessons/guide-answers'), {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ guideLessonId: lessonId, answers })
			});
			return res.ok;
		} catch {
			return false;
		}
	}

	function retryUnsaved() {
		const pending = unsaved;
		unsaved = {};
		save(pending);
	}

	// The guide counts as done only once every answer is stored, and after the
	// page's progress is refreshed: Next must already see the new green lessons.
	async function finish() {
		finishing = true;
		refreshFailed = false;
		await queue;
		if (Object.keys(unsaved).length) {
			retryUnsaved();
			await queue;
		}
		if (Object.keys(unsaved).length) {
			finishing = false;
			return;
		}
		if (!IS_STATIC_SITE) {
			try {
				await invalidate('app:progress');
			} catch {
				refreshFailed = true;
				finishing = false;
				return;
			}
		}
		finishing = false;
		stopNarration();
		onComplete(100, tour ? guidePracticeLessonIds(tour.guide, tour.answers) : []);
	}

	function exit() {
		stopNarration();
		onBack();
	}
</script>

<svelte:document onvisibilitychange={visibilityChanged} />
<svelte:window onpagehide={stopNarration} />

{#if !guide || !tour}
	<div class="p-8 text-center" role="alert">
		<p class="text-lg">{localize('Αυτός ο οδηγός δεν βρέθηκε.', 'This guide was not found.')}</p>
		<Button class="mt-4" onclick={onBack}>{localize('Πίσω στα μαθήματα', 'Back to lessons')}</Button
		>
	</div>
{:else}
	{#snippet soundControls()}
		{#if !hasSound || (shownClip && !recorded) || unavailable}
			<span class="text-base text-muted-foreground" data-testid="guide-captions-only">
				{localize('Μόνο κείμενο', 'Captions only')}
			</span>
		{/if}
		{#if hasSound}
			<Button
				variant="outline"
				class="min-h-12 gap-2 px-4 text-base"
				onclick={toggleMute}
				aria-pressed={muted}
			>
				{#if muted}
					<VolumeX class="h-6 w-6" /> {localize('Άνοιγμα φωνής', 'Turn sound on')}
				{:else}
					<Volume2 class="h-6 w-6" /> {localize('Σίγαση', 'Mute')}
				{/if}
			</Button>
			{#if recorded && !muted}
				<Button variant="outline" class="min-h-12 gap-2 px-4 text-base" onclick={replay}>
					<RotateCcw class="h-6 w-6" />
					{localize('Ξανά', 'Replay')}
				</Button>
			{/if}
		{/if}
	{/snippet}

	<!-- Demo and card share the lesson area under the lesson bar: the demo takes what
	     the card leaves. On a very short screen the minimums win and the page scrolls. -->
	<div
		class="guide mx-auto flex h-full min-h-[560px] w-full max-w-6xl min-w-0 flex-col gap-2 p-2 sm:gap-3 sm:p-3"
	>
		<div
			bind:this={stage}
			class="relative min-h-[350px] flex-1 overflow-hidden rounded-xl border-2 border-slate-300 shadow-sm"
			class:desktop-demo={guide.sim === 'desktop'}
		>
			<!-- isolate: the demo's own z-indexes (taskbar, windows) stay under the spotlight. -->
			<div class="isolate h-full" inert={tour.phase === 'start'}>
				{#key simEpoch}
					<GuideSim sim={guide.sim} config={simConfig} target={step?.target} onEvent={onSimEvent} />
				{/key}
			</div>
			<GuideSpotlight container={stage} target={spotlight} />

			{#if tour.phase === 'start'}
				<div class="controls absolute inset-0 z-40 flex overflow-y-auto bg-slate-900/60 p-2 sm:p-4">
					<div
						class="m-auto max-w-lg min-w-0 rounded-2xl bg-white p-4 text-center shadow-2xl sm:p-8"
					>
						<h2 class="mb-3 text-2xl font-bold">
							{localize('Ένας σύντομος οδηγός', 'A short guide')}
						</h2>
						<p class="mb-6 text-lg text-slate-700">
							{localize(
								'Θα σας δείξω ένα-ένα τα κουμπιά με καθαρές οδηγίες βήμα-βήμα στην οθόνη.',
								"I'll show you the buttons one by one with clear step-by-step instructions on screen."
							)}
						</p>
						<Button
							class="min-h-14 px-3 text-xl sm:px-10"
							onclick={() => tour && go(begin(tour))}
							{@attach focusOnMount}
						>
							{localize('Ξεκινάμε', "Let's start")}
						</Button>
					</div>
				</div>
			{/if}
		</div>

		<!-- Keep controls in flow so that zooming cannot cover the target. -->
		<div
			class="controls z-40 shrink-0 rounded-2xl border-2 border-brand/30 bg-white p-3 shadow-md sm:p-4"
		>
			<div class="mb-2 flex flex-wrap items-center justify-between gap-2">
				<p class="flex flex-wrap items-center gap-2 text-sm font-semibold text-muted-foreground">
					{#if step && (tour.phase === 'step' || tour.phase === 'feedback')}
						{localize(
							`Βήμα ${tour.stepIndex + 1} από ${tour.guide.steps.length}`,
							`Step ${tour.stepIndex + 1} of ${tour.guide.steps.length}`
						)}
						{#if practical}
							<span
								class="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-base text-amber-900"
							>
								<Hand class="h-5 w-5" aria-hidden="true" />
								{localize('Δοκιμάστε το εσείς', 'Try it yourself')}
							</span>
						{/if}
					{/if}
				</p>
				<div class="flex flex-wrap items-center gap-2">{@render soundControls()}</div>
			</div>
			{#if tour.phase === 'done'}
				<!-- The answer buttons it replaces had the focus; it moves here, not to <body>. -->
				<h2 class="mb-2 text-2xl font-bold" tabindex="-1" {@attach focusOnMount}>
					{localize(
						`Ξέρατε ${result.known} από τα ${result.total}`,
						`You knew ${result.known} of ${result.total}`
					)}
				</h2>
			{/if}
			{#if clipsError}
				<div
					class="mb-2 flex flex-wrap items-center gap-3 rounded-lg bg-amber-50 p-3 text-base text-amber-900"
					role="alert"
				>
					<span
						>{localize(
							'Δεν ήταν δυνατή η φόρτωση της αφήγησης.',
							"The narration couldn't load."
						)}</span
					>
					<Button variant="outline" class="min-h-11" onclick={loadClips}
						>{localize('Δοκιμάστε ξανά', 'Try again')}</Button
					>
				</div>
			{/if}
			<p
				class="text-lg leading-relaxed [@media(min-height:800px)]:text-xl"
				aria-live="polite"
				data-testid="guide-caption"
			>
				{caption}
			</p>

			<div class="mt-4 flex flex-wrap items-center gap-3">
				{#if tour.phase === 'intro'}
					<Button class="min-h-14 px-3 text-xl sm:px-10" onclick={() => tour && go(proceed(tour))}>
						{localize('Πάμε!', "Let's go!")}
					</Button>
				{:else if practical && (tour.phase === 'step' || tour.phase === 'feedback')}
					<Button
						variant="outline"
						class="min-h-14 flex-1 gap-2 border-2 px-8 text-xl"
						disabled={tour.phase !== 'step'}
						onclick={askHelp}
					>
						<LifeBuoy class="h-6 w-6" aria-hidden="true" />
						{showingHint
							? localize('Πίσω στην οδηγία', 'Back to instructions')
							: localize('Βοήθεια', 'Help')}
					</Button>
					<Button
						variant="ghost"
						class="min-h-14 px-6 text-lg"
						disabled={tour.phase !== 'step'}
						onclick={() => respond('unknown')}
					>
						{localize('Παράλειψη', 'Skip')}
					</Button>
				{:else if tour.phase === 'step' || tour.phase === 'feedback'}
					<Button
						class="min-h-14 flex-1 bg-green-600 px-8 text-xl text-white hover:bg-green-700"
						disabled={tour.phase !== 'step'}
						onclick={() => respond('known')}
					>
						{localize('Το ξέρω ✓', 'I know it ✓')}
					</Button>
					<Button
						variant="outline"
						class="min-h-14 flex-1 border-2 px-8 text-xl"
						disabled={tour.phase !== 'step'}
						onclick={() => respond('unknown')}
					>
						{localize('Δεν το ξέρω', "I don't know it")}
					</Button>
					<Button
						variant="ghost"
						class="min-h-12 gap-2 px-4 text-lg"
						disabled={tour.phase !== 'step'}
						onclick={askHelp}
					>
						<LifeBuoy class="h-5 w-5" aria-hidden="true" />
						{showingHint
							? localize('Πίσω στην οδηγία', 'Back to instructions')
							: localize('Εξηγήστε το', 'Explain this')}
					</Button>
				{:else if tour.phase === 'done'}
					{#if refreshFailed}
						<div class="w-full rounded-lg bg-amber-50 p-3 text-lg text-amber-900" role="alert">
							{localize(
								'Η πρόοδός σας αποθηκεύτηκε, αλλά η σελίδα δεν ανανεώθηκε. Πατήστε «Συνέχεια» ξανά.',
								'Your progress was saved, but the page did not refresh. Press "Continue" again.'
							)}
						</div>
					{/if}
					{#if Object.keys(unsaved).length}
						<div class="w-full rounded-lg bg-amber-50 p-3 text-lg text-amber-900" role="alert">
							{localize(
								'Κάποιες απαντήσεις δεν αποθηκεύτηκαν. Ελέγξτε τη σύνδεση και πατήστε «Ξαναδοκιμάστε».',
								'Some answers were not saved. Check your connection and press "Try again".'
							)}
							<Button
								variant="outline"
								class="ml-2 min-h-12"
								onclick={retryUnsaved}
								disabled={finishing}
							>
								{localize('Ξαναδοκιμάστε', 'Try again')}
							</Button>
						</div>
					{/if}
					<Button class="min-h-14 px-3 text-xl sm:px-10" onclick={finish} disabled={finishing}>
						{localize('Συνέχεια', 'Continue')}
					</Button>
				{/if}
				<Button variant="ghost" class="ml-auto min-h-12 gap-2 px-4 text-base" onclick={exit}>
					<LogOut class="h-5 w-5" />
					{localize('Έξοδος', 'Exit')}
				</Button>
			</div>
		</div>
	</div>
{/if}

<style>
	.guide {
		overflow-wrap: anywhere;
	}

	.desktop-demo {
		min-height: 400px;
	}
	@media (max-width: 700px) {
		.desktop-demo {
			min-height: 480px;
		}
		.controls :global(button) {
			padding-inline: 0.6rem;
		}
	}

	.controls :global(button) {
		max-width: 100%;
		height: auto;
		white-space: normal;
	}
</style>
