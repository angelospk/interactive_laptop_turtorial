<script lang="ts">
	import { tick } from 'svelte';
	import { invalidate } from '$app/navigation';
	import { localProgress } from '$lib/localProgress.svelte';
	import { IS_STATIC_SITE, apiUrl } from '$lib/runtimeConfig';
	import type { Lesson } from '$lib/db/schema';
	import { Button } from '$lib/components/ui/button';
	import { Volume2, VolumeX, RotateCcw, LogOut, LifeBuoy, Hand } from '@lucide/svelte';
	import GuideSim from '$lib/components/guides/GuideSim.svelte';
	import GuideSpotlight from '../GuideSpotlight.svelte';
	import { guides, simConfigFor, waitForTarget } from '$lib/guides';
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
		summary,
		type Answer,
		type GuideState
	} from '$lib/guides/machine';
	import type { GuideEvent } from '$lib/guides';
	import { createGuideAudio } from '$lib/guides/audio';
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
	const lessonId = lesson.id;
	const guide = guides[(lesson.config as { guideId?: string } | null)?.guideId ?? ''];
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

	$effect(() => {
		loadClips();
		return () => {
			clipsAttempt++;
		};
	});

	let tour = $state.raw<GuideState | null>(guide ? createGuide(guide) : null);
	const startMuted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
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

	const audio = createGuideAudio({ muted: startMuted });

	$effect(() => () => {
		saySeq++;
		audio.stop();
	});

	let step = $derived(tour && tour.phase !== 'start' ? tour.guide.steps[tour.stepIndex] : null);
	let shownClip = $derived(tour?.clip ?? lastClip);
	let caption = $derived(shownClip ? (clips?.get(shownClip)?.caption ?? '') : '');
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
		const ready = clips?.get(id)?.caption;
		if (ready !== undefined) {
			audio.play(id, ready, onEnd);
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
		});
	}

	/** Every transition goes through here: it plays the new clip. No idle nudges: the learner sets the pace. */
	function go(next: GuideState) {
		const prev = tour;
		if (next === prev) return;
		tour = next;
		if (next.clip && next.clip !== prev?.clip) say(next.clip, () => tour && go(clipEnded(tour)));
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
		if (!stage || (await waitForTarget(stage, target, 2500))) return;
		if (step?.target === target) simEpoch++;
	}

	const focusOnMount = (el: HTMLElement) => el.focus();

	function toggleMute() {
		muted = !muted;
		audio.setMuted(muted);
		localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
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
		const next = help(tour);
		// Asked again: say the hint again.
		if (next.clip === tour.clip) replay();
		else go(next);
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
		audio.stop();
		onComplete(100, tour ? guidePracticeLessonIds(tour.guide, tour.answers) : []);
	}

	function exit() {
		audio.stop();
		onBack();
	}
</script>

{#if !guide || !tour}
	<div class="p-8 text-center" role="alert">
		<p class="text-lg">{localize('Αυτός ο οδηγός δεν βρέθηκε.', 'This guide was not found.')}</p>
		<Button class="mt-4" onclick={onBack}>{localize('Πίσω στα μαθήματα', 'Back to lessons')}</Button
		>
	</div>
{:else}
	{#snippet soundControls()}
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
		<Button
			variant="outline"
			class="min-h-12 gap-2 px-4 text-base"
			onclick={replay}
			disabled={!shownClip || tour?.phase === 'start'}
		>
			<RotateCcw class="h-6 w-6" />
			{localize('Ξανά', 'Replay')}
		</Button>
	{/snippet}

	<!-- Demo and card share the lesson area under the lesson bar: the demo takes what
	     the card leaves. On a very short screen the minimums win and the page scrolls. -->
	<div class="mx-auto flex h-full min-h-[560px] w-full max-w-6xl flex-col gap-3 p-3">
		<div
			bind:this={stage}
			class="relative min-h-[300px] flex-1 overflow-hidden rounded-xl border-2 border-slate-300 shadow-sm"
		>
			<!-- isolate: the demo's own z-indexes (taskbar, windows) stay under the spotlight. -->
			<div class="isolate h-full" inert={tour.phase === 'start'}>
				{#key simEpoch}
					<GuideSim sim={guide.sim} config={simConfig} target={step?.target} onEvent={onSimEvent} />
				{/key}
			</div>
			<GuideSpotlight container={stage} target={spotlight} />

			{#if tour.phase === 'start'}
				<div class="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4">
					<div class="max-w-lg rounded-2xl bg-white p-8 text-center shadow-2xl">
						<h2 class="mb-3 text-2xl font-bold">
							{localize('Ένας σύντομος οδηγός', 'A short guide')}
						</h2>
						<p class="mb-6 text-lg text-slate-700">
							{localize(
								'Θα σας δείξω ένα-ένα τα κουμπιά, με φωνή και γραμμένο κείμενο. Ανοίξτε τον ήχο του υπολογιστή, αν θέλετε να με ακούτε.',
								"I'll show you the buttons one by one, with voice and written text. Turn on your computer's sound if you want to hear me."
							)}
						</p>
						<Button
							class="min-h-14 px-10 text-xl"
							onclick={() => tour && go(begin(tour))}
							{@attach focusOnMount}
						>
							{localize('Ξεκινάμε', "Let's start")}
						</Button>
					</div>
				</div>
			{/if}
		</div>

		<!-- The card holds everything the learner needs, sound controls and the
		     way out included, and stays on screen while the page scrolls. -->
		<div
			class="sticky bottom-2 z-40 shrink-0 rounded-2xl border-2 border-brand/30 bg-white p-4 shadow-md [@media(min-height:800px)]:p-5"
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
				<div class="flex gap-2">{@render soundControls()}</div>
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
					<Button class="min-h-14 px-10 text-xl" onclick={() => tour && go(proceed(tour))}>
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
						{localize('Βοήθεια', 'Help')}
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
					<Button class="min-h-14 px-10 text-xl" onclick={finish} disabled={finishing}>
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
