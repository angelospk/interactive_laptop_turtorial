<script lang="ts">
	import { phoneSurface } from '$lib/lessons/phoneSurface.svelte';
	import { onMount, tick, untrack, type Snippet } from 'svelte';
	import { invalidate, goto } from '$app/navigation';
	import { resolve } from '$lib/i18n/paths';
	import { page } from '$app/state';
	import { learnerDevice } from '$lib/lessons/learnerDevice';
	import type { Lesson } from '$lib/db/schema';
	import { Button } from '$lib/components/ui/button';
	import LessonRenderer from './LessonRenderer.svelte';
	import SimulationCoach from './SimulationCoach.svelte';
	import { hasSimulationCoach } from '$lib/wizard/coach';
	import { providePracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { CircleHelp } from '@lucide/svelte';
	import TextSizeToggle from '$lib/components/TextSizeToggle.svelte';
	import {
		practiceAfterCompletion,
		practiceSession,
		readPractice,
		savePractice
	} from '$lib/lessons/guidePractice';
	import { nextUnfinished } from '$lib/lessons/nextUnfinished';
	import * as m from '$lib/paraglide/messages.js';
	import {
		ArrowRight,
		Check,
		ChevronDown,
		ChevronUp,
		Lock,
		Maximize2,
		Minimize2,
		X
	} from 'lucide-svelte';
	import {
		barReducer,
		canScrollUp,
		stuckDelayMs,
		type BarEvent,
		type BarState
	} from '$lib/lessons/lessonBar';
	import { fillShortcutText } from '$lib/lessons/shortcuts';
	import {
		navigationPosition,
		navigableLessonCount,
		nextNavigableIndex,
		previousNavigableIndex
	} from '$lib/lessons/lessonNavigation';
	import { createLessonProgressQueue } from '$lib/lessons/lessonProgressQueue';
	import { ActiveClock } from '$lib/lessons/activeClock';
	import { localProgress } from '$lib/localProgress.svelte';
	import { IS_STATIC_SITE, apiUrl } from '$lib/runtimeConfig';
	import { localize } from '$lib/i18n/ui';
	import ShareChallenge from '$lib/components/ShareChallenge.svelte';

	// Shape of one lesson's progress: the stored row, or the optimistic update made here.
	type LessonProgress = {
		completed?: boolean;
		score?: number | null;
		stars?: number | null;
		attempts?: number;
		completedAt?: Date | string | null;
		lastAttemptAt?: Date | string | null;
	};

	let {
		lessons,
		progress,
		startIndex = 0,
		navigation = 0,
		onExit,
		moduleId,
		onLessonChange,
		nextModuleId = null,
		crumbs
	} = $props<{
		lessons: Lesson[];
		progress: Record<string, LessonProgress>;
		startIndex?: number;
		/** Counts real navigations; a change means "go to startIndex", even the same one. */
		navigation?: number;
		onExit?: () => void;
		/** Called with the new lessonKey when the runner moves within the module (for URL sync). */
		onLessonChange?: (lessonKey: string) => void;
		moduleId?: string | null;
		nextModuleId?: string | null;
		isLastModule?: boolean;
		/** The way back (breadcrumb), shown at the start of the lesson bar. */
		crumbs?: Snippet;
	}>();

	// `startIndex` is where the route params say we are; Next/Prev move from
	// there. Next rewrites the address bar with a *shallow* replaceState, which
	// leaves the params — and so startIndex — at the arrival lesson, and every
	// `invalidateAll()` re-emits that stale number. So the runner jumps to
	// startIndex only on a real navigation (`navigation` changed), or when the
	// number itself changes. Comparing numbers alone missed a real navigation
	// back to the arrival lesson: it re-emits the very same number.
	let currentLessonIndex = $state(untrack(() => startIndex));
	let syncedStartIndex = untrack(() => startIndex);
	let syncedNavigation = untrack(() => navigation);

	$effect(() => {
		const incoming = startIndex;
		const nav = navigation;
		if (incoming === syncedStartIndex && nav === syncedNavigation) return;
		syncedStartIndex = incoming;
		syncedNavigation = nav;
		// Arriving is not finishing: no result overlay comes along.
		untrack(() => {
			justCompletedLessonId = null;
			arrive();
		});
		currentLessonIndex = incoming;
	});

	let currentLesson = $derived(lessons[currentLessonIndex]);
	let currentNavigationPosition = $derived(navigationPosition(lessons, currentLessonIndex));
	let totalNavigableLessons = $derived(navigableLessonCount(lessons));

	const clock = new ActiveClock();
	let lastRunSec = $state(0);

	function restartClock() {
		clock.reset();
		clock.touch();
	}

	// Optimistic UI state
	let localUpdates = $state<Record<string, LessonProgress>>({});

	// Merge prop progress with local updates
	let mergedProgress = $derived({ ...progress, ...localUpdates });

	// Determine if current lesson is locked
	// All lessons are now unlocked - users can navigate freely
	let isLocked = $derived(false);

	// The result overlay belongs to a completion that just happened here. Keying
	// it off stored progress meant walking into an already-finished lesson opened
	// a full-screen "Μπράβο" over a lesson the learner had not played yet.
	let justCompletedLessonId = $state<string | null>(null);
	// A fresh guide answer may request practice of an exercise solved in an earlier session.
	let practiceLessonIds = $state<string[]>([]);
	let practiceLoadedFor = $state<string | null>(null);
	const profileId = $derived(page.data?.user?.id ?? (IS_STATIC_SITE ? 'local' : null));
	const practiceStorageKey = $derived(
		moduleId && profileId ? `guide-practice:${profileId}:${moduleId}` : null
	);
	$effect(() => {
		const key = practiceStorageKey;
		const storage = practiceSession();
		practiceLessonIds = key && storage ? readPractice(storage, key) : [];
		practiceLoadedFor = key;
	});
	$effect(() => {
		const storage = practiceSession();
		if (practiceStorageKey && practiceLoadedFor === practiceStorageKey && storage) {
			savePractice(storage, practiceStorageKey, practiceLessonIds);
		}
	});
	let showResultOverlay = $derived(
		!!currentLesson &&
			justCompletedLessonId === currentLesson.id &&
			!!mergedProgress[currentLesson.id]?.completed
	);

	// Per lesson, bumped by every completion of it and by Retry on it: a save that
	// comes back after a newer completion of the same lesson, or after Retry, must
	// not touch the screen — it would restore cleared progress or start a hidden
	// countdown. Per lesson, because finishing another lesson is not a reason to
	// drop this one's save.
	const progressQueue = createLessonProgressQueue();

	/**
	 * `lessonId` is captured where the renderer was created, not read from the
	 * current state: a drill reports its result on a short delay, and if the
	 * learner moved on in the meantime the result belongs to the lesson they
	 * left — crediting the one now on screen would mark it complete unplayed and
	 * arm the auto-advance from there.
	 */
	// A result the server never received. Shown in plain words with a way to send
	// it again, instead of a "Μπράβο" that quietly disappears or a console line.
	// Per lesson: a late failure of one lesson must not replace another's.
	let unsavedScores = $state<Record<string, number>>({});
	let showUnsaved = $derived(!!currentLesson && currentLesson.id in unsavedScores);
	function forgetUnsaved(lessonId: string) {
		if (!(lessonId in unsavedScores)) return;
		const rest = { ...unsavedScores };
		delete rest[lessonId];
		unsavedScores = rest;
	}

	function retrySave() {
		const lessonId = currentLesson?.id;
		if (!lessonId || !(lessonId in unsavedScores)) return;
		const score = unsavedScores[lessonId];
		forgetUnsaved(lessonId);
		handleLessonComplete(score, lessonId);
	}

	async function handleLessonComplete(
		score: number,
		lessonId: string,
		guidePracticeIds?: string[]
	) {
		if (lessonId !== currentLesson?.id) return;
		const ms = clock.take();
		lastRunSec = Math.round(ms / 1000);
		practiceLessonIds = practiceAfterCompletion(practiceLessonIds, currentLesson, guidePracticeIds);
		const mine = progressQueue.nextAttempt(lessonId);
		forgetUnsaved(lessonId);

		justCompletedLessonId = lessonId;
		finishedHere = true;

		// Optimistically update UI immediately
		localUpdates[lessonId] = {
			completed: true,
			score,
			stars: score <= 33 ? 1 : score <= 66 ? 2 : 3, // Estimate stars
			completedAt: new Date().toISOString()
		};

		// Static site: save to the local-first store; no accounts or API needed.
		if (IS_STATIC_SITE) {
			localProgress.recordCompletion(lessonId, score, ms);
			return;
		}

		// Save progress using the new API endpoint
		// Skipped if a Retry came first: this result no longer stands.
		let res: Response | null;
		let data: { progress?: LessonProgress } | null = null;
		try {
			res = await progressQueue.inOrder(lessonId, () =>
				progressQueue.isCurrentAttempt(lessonId, mine)
					? fetch(apiUrl('/api/lessons/complete'), {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							body: JSON.stringify({ lessonId, score })
						})
					: null
			);
			if (!res) return;
			// Read the body before the freshness check: Retry can land while it arrives.
			data = res.ok ? await res.json() : null;
		} catch {
			// Offline or the server unreachable: the same as a refused save.
			res = new Response(null, { status: 503 });
		}
		if (!progressQueue.isCurrentAttempt(lessonId, mine)) return;

		if (res.ok && data) {
			// Update with actual server response if needed, or just rely on invalidateAll
			if (data.progress) {
				localUpdates[lessonId] = data.progress;
			}

			// The request outlives the lesson: a learner who pressed Επόμενο while it
			// was in flight must not come back to an overlay armed
			// for a lesson they already left. The stored progress above still stands.
			if (lessonId !== currentLesson?.id) {
				if (justCompletedLessonId === lessonId) justCompletedLessonId = null;
				await invalidate('app:progress');
				return;
			}

			await invalidate('app:progress'); // Refresh layout progress without re-fetching module lessons
		} else {
			// Revert optimistic update on failure
			const rest = { ...localUpdates };
			delete rest[lessonId];
			localUpdates = rest;
			if (justCompletedLessonId === lessonId) justCompletedLessonId = null;
			unsavedScores = { ...unsavedScores, [lessonId]: score };
		}
	}

	// Part of the lesson's key: Retry must hand the learner a fresh drill, not the
	// finished one whose progress was just cleared.
	let retryEpoch = $state(0);

	async function handleRetry() {
		retryEpoch++;
		resetPractice();
		restartClock();
		finishedHere = false;
		forgetUnsaved(currentLesson.id);
		justCompletedLessonId = null;
		const lessonId = currentLesson.id;
		progressQueue.nextAttempt(lessonId);
		// Clear local state immediately for instant UI feedback
		// A tombstone, not just a removal: until the delete reloads the server's
		// progress, that still says "completed", and a quick replay would look
		// like a repeat instead of the first completion it now is.
		localUpdates = { ...localUpdates, [lessonId]: { completed: false } };

		if (IS_STATIC_SITE) {
			localProgress.restart(lessonId);
			return;
		}

		// Delete progress from database, in turn with this lesson's other requests.
		try {
			const res = await progressQueue.inOrder(lessonId, () =>
				fetch(apiUrl('/api/lessons/delete-progress'), {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ lessonId })
				})
			);
			if (res.ok) {
				await invalidate('app:progress'); // Refresh layout progress without re-fetching module lessons
			}
		} catch (error) {
			console.error('Failed to delete progress:', error);
		}
	}

	// Notify the host route so it can keep the URL in sync with the current lesson.
	function syncUrl() {
		const key = lessons[currentLessonIndex]?.lessonKey;
		if (key) onLessonChange?.(key);
	}

	function nextLesson() {
		justCompletedLessonId = null;
		const nextIndex = nextNavigableIndex(lessons, currentLessonIndex);
		if (nextIndex !== null) {
			currentLessonIndex = nextIndex;
			arrive();
			syncUrl();
		} else {
			leaveModule();
		}
	}

	function leaveModule() {
		if (nextModuleId) {
			goto(resolve('/modules/[id]', { id: nextModuleId }));
		} else if (onExit) {
			onExit();
		}
	}

	// After a completion, Next skips what the learner already has (solved, or
	// «Το ξέρω» in a guide). The navigation bar still steps one at a time.
	let nextOpenIndex = $derived(
		nextUnfinished(lessons, mergedProgress, currentLessonIndex, practiceLessonIds)
	);

	function nextUnfinishedLesson() {
		justCompletedLessonId = null;
		if (nextOpenIndex === null) {
			leaveModule();
			return;
		}
		currentLessonIndex = nextOpenIndex;
		arrive();
		syncUrl();
	}

	function prevLesson() {
		justCompletedLessonId = null;
		const previousIndex = previousNavigableIndex(lessons, currentLessonIndex);
		if (previousIndex !== null) {
			currentLessonIndex = previousIndex;
			arrive();
			syncUrl();
		}
	}

	function handleBack() {
		if (onExit) {
			onExit();
		}
	}

	// Helper to get message safely
	function getMessage(key: string, params?: Record<string, string>) {
		const messages = m as unknown as Record<
			string,
			((params?: Record<string, string>) => string) | undefined
		>;
		return messages[key]?.(params) || key;
	}

	// Fullscreen state
	let isFullscreen = $state(false);
	let lessonContainer: HTMLElement;

	// True when the current lesson recommends fullscreen
	let fullscreenRecommended = $derived(
		!!(currentLesson?.config as { fullscreen?: boolean } | null | undefined)?.fullscreen
	);

	// Which lesson the learner dismissed the prompt for. Storing the id instead
	// of a boolean means the banner reappears on the next lesson without an
	// effect writing state — that extra render pass made it flicker and shift
	// the layout on every lesson change (bd-afz).
	let dismissedForLessonId = $state<string | null>(null);

	// Show banner when lesson recommends fullscreen and we're not already there
	let showFullscreenBanner = $derived(
		fullscreenRecommended && !isFullscreen && dismissedForLessonId !== currentLesson?.id
	);

	function toggleFullscreen() {
		if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
			document.documentElement.requestFullscreen().catch((err) => {
				console.error('Fullscreen failed:', err);
			});
		} else if (document.fullscreenElement && document.exitFullscreen) {
			document.exitFullscreen();
		}
	}

	function enterFullscreenFromBanner() {
		dismissedForLessonId = currentLesson?.id ?? null;
		toggleFullscreen();
	}

	// Listen for fullscreen changes
	function handleFullscreenChange() {
		isFullscreen = !!document.fullscreenElement;
	}
	let interactive = $state(false);
	let smallScreen = $state(false);
	// Arriving already in fullscreen fires no change event.
	onMount(() => {
		const narrow = window.matchMedia('(max-width: 640px), (max-height: 540px)');
		const update = () => {
			smallScreen = narrow.matches;
		};
		update();
		narrow.addEventListener('change', update);
		interactive = true;
		hidden = document.hidden;
		handleFullscreenChange();
		restartClock();
		return () => narrow.removeEventListener('change', update);
	});

	// The lesson takes the whole screen. Title, instruction and the way to other
	// lessons sit in a bar laid over its top edge — laid over, so showing and
	// hiding it never resizes the simulation under the learner's hand. Rules for
	// when it opens and closes live in lessonBar.ts.
	let bar = $state<BarState>({ open: true, reason: 'arrival' });
	// A failed save is announced in the bar, so it stays open while there is one.
	let barOpen = $derived(bar.open || showUnsaved);
	// On arrival the bar sits above the lesson instead of over it: laid over, it
	// hid the top of the lesson, and whatever the learner had to press there.
	let docked = $derived(bar.open && bar.reason === 'arrival');
	const surface = phoneSurface();
	const simulation = $derived(hasSimulationCoach(currentLesson?.lessonType ?? ''));
	let coachChoice = $state<boolean | null>(null);
	let wizardOpen = $state(false);
	let offer = $state(false);
	let dismissed = $state(false);
	let hidden = $state(false);
	let activity = $state(0);
	let started = false;
	let asked = false;
	let misses = 0;
	let lastMiss = -Infinity;
	let openWizard: (() => void) | null = null;
	let finishedHere = $state(false);
	const coachOpen = $derived(
		simulation &&
			!finishedHere &&
			!showResultOverlay &&
			(coachChoice ??
				(IS_STATIC_SITE &&
					localProgress.hydrated &&
					(localProgress.skillLevel === 'new' ||
						(!localProgress.skill &&
							surface.platform &&
							localProgress.skillLevel === 'beginner')) &&
					!mergedProgress[currentLesson.id]?.completed))
	);

	// Give the space above the exercise to the current step. The full menu is
	// still one press away, including when help opens for a new learner.
	$effect(() => {
		if (
			(coachOpen ||
				wizardOpen ||
				(smallScreen && (simulation || currentLesson?.lessonType === 'guide'))) &&
			bar.open &&
			bar.reason === 'arrival'
		)
			send('dismiss');
	});

	function resetPractice() {
		coachChoice = null;
		wizardOpen = false;
		offer = dismissed = started = asked = false;
		misses = 0;
		lastMiss = -Infinity;
		activity++;
	}

	function startedPractice(withHelp = false) {
		if (
			!IS_STATIC_SITE ||
			!currentLesson ||
			finishedHere ||
			!localProgress.hydrated ||
			['guide', 'reading'].includes(currentLesson.lessonType) ||
			(started && (!withHelp || asked))
		)
			return;
		started = true;
		asked ||= withHelp;
		localProgress.startPractice(currentLesson.id, asked);
	}

	function activitySeen() {
		if (document.hidden || finishedHere) return;
		clock.touch();
		activity++;
	}

	function madeProgress() {
		misses = 0;
		lastMiss = -Infinity;
		offer = false;
		dismissed = false;
		activitySeen();
	}

	providePracticeFeedback({
		register(show) {
			openWizard = show;
			return () => {
				if (openWizard === show) openWizard = null;
			};
		},
		guide(open, automatic) {
			wizardOpen = open;
			if (open && !automatic) startedPractice(true);
			offer = false;
			if (!open) dismissed = true;
		},
		progress: madeProgress,
		miss() {
			if (
				document.hidden ||
				finishedHere ||
				dismissed ||
				wizardOpen ||
				coachOpen ||
				!currentLesson ||
				['reading', 'guide'].includes(currentLesson.lessonType)
			)
				return;
			const now = performance.now();
			// A second tap of the same double click is not a second failed attempt.
			if (now - lastMiss < 450) return;
			lastMiss = now;
			if (++misses >= 2) offer = true;
		}
	});

	function showSteps() {
		offer = false;
		dismissed = true;
		startedPractice(true);
		send('dismiss');
		if (simulation) coachChoice = true;
		else openWizard?.();
	}

	async function closeSteps() {
		coachChoice = false;
		dismissed = true;
		await tick();
		lessonContainer
			?.querySelector<HTMLButtonElement>('[data-show-steps]:not([inert] *)')
			?.focus({ preventScroll: true });
	}

	function declineHelp() {
		offer = false;
		dismissed = true;
		tick().then(() =>
			(menuButton ?? barEl?.querySelector<HTMLButtonElement>('.bar-hide'))?.focus({
				preventScroll: true
			})
		);
	}
	let barEl = $state<HTMLElement | null>(null);
	let stageEl = $state<HTMLElement | null>(null);
	let menuButton = $state<HTMLButtonElement | null>(null);

	function send(event: BarEvent) {
		bar = barReducer(bar, event);
	}

	function arrive() {
		send('arrive');
		resetPractice();
		finishedHere = false;
		restartClock();
	}

	async function openMenu() {
		send('toggle');
		await tick();
		barEl?.querySelector<HTMLElement>('a[href], button:not([disabled])')?.focus();
	}

	async function hideBar() {
		send('dismiss');
		await tick();
		menuButton?.focus();
	}

	// A pause only changes a quiet invitation. It never opens a menu, moves focus,
	// speaks, records a mistake or changes the score. Ignore time in other tabs.
	$effect(() => {
		const lesson = currentLesson;
		void activity;
		if (
			!lesson ||
			hidden ||
			offer ||
			dismissed ||
			wizardOpen ||
			coachOpen ||
			showResultOverlay ||
			finishedHere
		)
			return;
		const delay = stuckDelayMs(lesson);
		if (delay === null) return;
		const timer = setTimeout(() => {
			if (!document.hidden && (simulation || openWizard)) offer = true;
		}, delay);
		return () => clearTimeout(timer);
	});

	// Whatever the lesson says about what to do, in one place for "Βοήθεια".
	const device = $derived(learnerDevice());
	// The seed number describes the printed course, whose order can differ from
	// the guide + reading order shown here. Only announce one position.
	let lessonTitle = $derived(
		currentLesson ? getMessage(currentLesson.titleKey).replace(/^\d+\.\s+/, '') : ''
	);
	let lessonDescription = $derived(
		currentLesson?.descriptionKey ? getMessage(currentLesson.descriptionKey) : ''
	);
	const instruction = $derived.by(() => {
		const config = (currentLesson?.config ?? {}) as Record<string, unknown>;
		for (const text of [config.hint, config.prompt, config.instructions, lessonDescription]) {
			if (typeof text === 'string' && text.trim()) return fillShortcutText(text, device);
		}
		return lessonTitle;
	});

	// On pointerup, not pointerdown: an arrival bar sits above the lesson, so
	// putting it away moves the lesson up — after the click, never under it.
	function onStagePointerUp() {
		activitySeen();
		send('stage-interact');
	}

	function onStageKeyDown(event: KeyboardEvent) {
		activitySeen();
		if (event.key?.length === 1 || event.key === 'Enter' || event.key === 'Backspace')
			startedPractice();
		if (event.key !== 'Tab') send('stage-interact');
	}

	function onVisibilityChange() {
		hidden = document.hidden;
		if (hidden) clock.pause();
		else clock.touch();
	}

	// Scrolling up past the top of whatever is under the pointer means "show me".
	function onStageWheel(event: WheelEvent) {
		activitySeen();
		if (
			!coachOpen &&
			!wizardOpen &&
			event.deltaY < 0 &&
			stageEl &&
			!canScrollUp(event.target, stageEl)
		)
			send('peek');
	}

	// On a touch screen: a downward swipe that starts near the top of the lesson.
	let swipeFrom: number | null = null;
	function onStageTouchStart(event: TouchEvent) {
		const box = stageEl?.getBoundingClientRect();
		const y = event.touches[0]?.clientY;
		swipeFrom =
			box && y !== undefined && y - box.top < box.height / 4 && !canScrollUp(event.target, stageEl!)
				? y
				: null;
	}
	function onStageTouchMove(event: TouchEvent) {
		activitySeen();
		if (coachOpen || wizardOpen) return;
		const y = event.touches[0]?.clientY;
		if (swipeFrom !== null && y !== undefined && y - swipeFrom > 60) {
			swipeFrom = null;
			send('peek');
		}
	}

	// The mouse at the very top of the screen. The page owns the viewport, so the
	// top of the window is the top of the lesson.
	function onWindowPointerMove(event: PointerEvent) {
		if (
			!coachOpen &&
			!wizardOpen &&
			event.pointerType === 'mouse' &&
			event.clientY <= 8 &&
			!bar.open &&
			!showResultOverlay
		) {
			send('peek');
		}
	}

	// A peeked-at bar leaves when the mouse does, after a moment so that a
	// wobbly hand passing the edge does not snap it shut.
	let leaveTimer: ReturnType<typeof setTimeout> | undefined;
	function onBarPointerLeave(event: PointerEvent) {
		if (event.pointerType !== 'mouse') return;
		clearTimeout(leaveTimer);
		leaveTimer = setTimeout(() => send('leave'), 700);
	}
	function onBarPointerEnter() {
		clearTimeout(leaveTimer);
	}
	$effect(() => () => clearTimeout(leaveTimer));

	function onBarKeyDown(event: KeyboardEvent) {
		if (event.key === 'Escape' && bar.open) {
			event.stopPropagation();
			hideBar();
		}
	}

	// Auto-scroll to lesson content when lesson changes
	let lessonCard: HTMLElement;

	// Deep links land mid-page already; scrolling on mount produced a visible
	// jump 100ms after paint. Only *changes* scroll, and each one cancels the
	// previous frame so rapid Next/Prev cannot stack smooth scrolls (bd-afz).
	let lastScrolledIndex = $state<number | null>(null);

	$effect(() => {
		const index = currentLessonIndex;
		if (lastScrolledIndex === null) {
			lastScrolledIndex = index;
			return;
		}
		if (lastScrolledIndex === index) return;
		lastScrolledIndex = index;

		const frame = requestAnimationFrame(() => {
			lessonCard?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		});
		return () => cancelAnimationFrame(frame);
	});

	// The result is a modal moment: the keyboard goes to its next step, and comes
	// back to where it was once the result is gone.
	let resultDialog = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!showResultOverlay || !resultDialog) return;
		const before = document.activeElement as HTMLElement | null;
		const dialog = resultDialog;
		tick().then(() => {
			const primary =
				dialog.querySelector<HTMLElement>('[data-primary]') ??
				dialog.querySelector<HTMLElement>('button');
			primary?.focus();
		});
		return () => {
			if (before?.isConnected && !before.closest('[inert]')) before.focus();
		};
	});

	// aria-modal promises the rest of the page is out of reach; `inert` covers the
	// runner, and this keeps Tab from walking out to the page around it (the
	// breadcrumb, the browser's own controls) and back in behind the result.
	function trapTab(event: KeyboardEvent) {
		if (event.key !== 'Tab' || !resultDialog) return;
		const focusable = [
			...resultDialog.querySelectorAll<HTMLElement>(
				'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
			)
		];
		if (!focusable.length) return;
		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		const inside = resultDialog.contains(document.activeElement);
		if (event.shiftKey && (document.activeElement === first || !inside)) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && (document.activeElement === last || !inside)) {
			event.preventDefault();
			first.focus();
		}
	}
</script>

<svelte:document
	onfullscreenchange={handleFullscreenChange}
	onvisibilitychange={onVisibilityChange}
	onkeydown={showResultOverlay ? trapTab : undefined}
/>
<svelte:window onpointermove={onWindowPointerMove} />

{#snippet guidance()}
	{#if !finishedHere && !showResultOverlay && !coachOpen && !wizardOpen}
		{#if offer}
			<div class="help-offer" data-testid="help-offer">
				<span role="status">{localize('Θέλετε μια υπόδειξη;', 'Would you like a hint?')}</span>
				<button
					type="button"
					class="show-steps"
					data-show-steps
					disabled={!interactive}
					onclick={showSteps}>{localize('Δείξτε μου πώς', 'Show me how')}</button
				>
				<button type="button" class="decline" onclick={declineHelp}
					>{localize('Όχι τώρα', 'Not now')}</button
				>
			</div>
		{:else if simulation}
			<button
				type="button"
				class="show-steps"
				data-show-steps
				disabled={!interactive}
				onclick={showSteps}
			>
				<CircleHelp class="size-5 shrink-0" aria-hidden="true" />
				{localize('Δείξτε μου πώς', 'Show me how')}
			</button>
		{/if}
	{/if}
{/snippet}

<div
	class="lesson-runner"
	data-ready={interactive}
	class:fullscreen-active={isFullscreen}
	bind:this={lessonContainer}
>
	<!-- Portal target for dialogs/modals in fullscreen mode -->
	<div id="fullscreen-portal-target" class="fullscreen-portal-container"></div>

	<!-- A slim strip that stays when the bar is away: which lesson this is, and
	     the button that brings the bar back. A strip, not a tab floating over the
	     lesson, because a floating tab covered the instruction centred at the top
	     of many lessons. The open bar is laid over it. -->
	<div
		class="bar-strip"
		class:with-guidance={simulation || offer}
		class:showing-step={coachOpen || wizardOpen}
		class:docked
		inert={barOpen || showResultOverlay}
	>
		<span class="strip-title">
			{getMessage('lesson_x_of_y', {
				current: String(currentNavigationPosition),
				total: String(totalNavigableLessons)
			})} · {lessonTitle}
		</span>
		{#if !barOpen}
			{@render guidance()}
			<button
				bind:this={menuButton}
				class="bar-handle"
				aria-expanded="false"
				aria-controls="lesson-bar"
				aria-label={m.lesson_menu_show()}
				onclick={openMenu}
			>
				<ChevronDown class="h-5 w-5" aria-hidden="true" />
				<span class="menu-name">{m.lesson_menu_show()}</span>
				<span class="short-name" aria-hidden="true">{localize('Μενού', 'Menu')}</span>
			</button>
		{/if}
	</div>

	{#if coachOpen && (!barOpen || docked)}
		{#key currentLesson.id}
			<SimulationCoach
				root={stageEl}
				fallback={instruction}
				onclose={closeSteps}
				focusOnOpen={coachChoice === true}
			/>
		{/key}
	{/if}

	<!-- Then the lesson, taking every pixel left. -->
	<!-- Listens only to learn that the learner started; the lesson handles the input. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="lesson-stage"
		class:guided={coachOpen && !barOpen}
		bind:this={stageEl}
		onpointerup={onStagePointerUp}
		onclickcapture={() => startedPractice()}
		oninputcapture={() => {
			activitySeen();
			startedPractice();
		}}
		onscrollcapture={activitySeen}
		onkeydown={onStageKeyDown}
		onwheel={onStageWheel}
		ontouchstart={onStageTouchStart}
		ontouchmove={onStageTouchMove}
	>
		<div class="lesson-card" inert={showResultOverlay} bind:this={lessonCard}>
			<!-- Scrolls when a lesson is taller than the screen (a short laptop, or the
			     browser zoomed in). Lessons built on LessonTemplate scroll inside and
			     never trigger it; a quiz, sized to its content, used to be cut off. -->
			<div class="lesson-scroller">
				{#if isLocked}
					<div class="flex h-64 items-center justify-center text-muted-foreground">
						<div class="text-center">
							<Lock class="mx-auto h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
							<p class="mt-2">{getMessage('lesson_locked_message')}</p>
						</div>
					</div>
				{:else}
					<!-- Use the new LessonRenderer component -->
					{#key `${currentLesson.id}:${retryEpoch}`}
						{@const renderedLessonId = currentLesson.id}
						<LessonRenderer
							lesson={currentLesson}
							onComplete={(score: number, practiceIds?: string[]) =>
								handleLessonComplete(score, renderedLessonId, practiceIds)}
							onBack={handleBack}
						/>
					{/key}
				{/if}
			</div>
		</div>
	</div>

	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<section
		id="lesson-bar"
		aria-label={m.lesson_menu_show()}
		class="lesson-bar"
		class:open={barOpen}
		class:docked
		bind:this={barEl}
		inert={!barOpen || showResultOverlay}
		onpointerleave={onBarPointerLeave}
		onpointerenter={onBarPointerEnter}
		onkeydown={onBarKeyDown}
	>
		<div class="bar-top">
			{@render crumbs?.()}
			<!-- Not a heading: the lesson's own h1 stays in the page for screen readers. -->
			<p class="bar-title">
				<strong>{lessonTitle}</strong>
				{#if lessonDescription}
					<span class="bar-description">{lessonDescription}</span>
				{/if}
			</p>
			<button class="bar-hide" onclick={hideBar}>
				<ChevronUp class="h-5 w-5" aria-hidden="true" />
				{m.lesson_menu_hide()}
			</button>
		</div>

		<!--
			The whole row stays in fullscreen: hiding it left the learner with no visible
			way out, and hiding Previous/Next left them with no familiar way on.
		-->
		<nav
			class="lesson-nav"
			aria-label={getMessage('lesson_nav_aria') ||
				localize('Πλοήγηση μαθήματος', 'Lesson navigation')}
		>
			<Button
				variant="outline"
				onclick={prevLesson}
				disabled={previousNavigableIndex(lessons, currentLessonIndex) === null}
				class="nav-previous key min-h-12 px-5 text-base"
			>
				{getMessage('nav_previous')}
			</Button>
			<div class="nav-count flex flex-wrap items-center gap-2">
				{#if barOpen}{@render guidance()}{/if}
				<TextSizeToggle />
				<span class="text-base font-medium text-muted-foreground tabular-nums">
					{getMessage('lesson_x_of_y', {
						current: String(currentNavigationPosition),
						total: String(totalNavigableLessons)
					})}
				</span>
				<Button
					variant={isFullscreen ? 'secondary' : 'ghost'}
					onclick={toggleFullscreen}
					aria-label={isFullscreen ? getMessage('fullscreen_exit') : getMessage('fullscreen_enter')}
					class="min-h-12 min-w-12 gap-2 px-3"
				>
					{#if isFullscreen}
						<Minimize2 class="h-5 w-5" />
						<span class="text-base">{getMessage('fullscreen_exit')}</span>
					{:else}
						<Maximize2 class="h-5 w-5" />
					{/if}
				</Button>
			</div>
			<Button
				onclick={nextLesson}
				disabled={nextNavigableIndex(lessons, currentLessonIndex) === null &&
					!nextModuleId &&
					!onExit}
				variant="outline"
				class="nav-next key min-h-12 px-5 text-base"
			>
				{nextNavigableIndex(lessons, currentLessonIndex) === null
					? nextModuleId
						? localize('Επόμενη Ενότητα', 'Next Module')
						: getMessage('nav_finish')
					: getMessage('nav_next')}
			</Button>
		</nav>

		<div class="lesson-notices">
			{#if showFullscreenBanner && !coachOpen && !offer}
				<div
					class="fullscreen-banner flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-hairline bg-desk px-4 py-3 text-base text-foreground"
				>
					<div class="flex items-center gap-2">
						<Maximize2 class="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
						<span
							>{localize(
								'Για καλύτερη εμπειρία, ανοίξτε σε ',
								'For a better experience, open in '
							)}<strong class="font-medium">{localize('πλήρη οθόνη', 'full screen')}</strong>.</span
						>
					</div>
					<div class="flex shrink-0 items-center gap-2">
						<Button onclick={enterFullscreenFromBanner} class="key min-h-11 px-4 text-base">
							{localize('Πλήρης οθόνη', 'Enter fullscreen')}
						</Button>
						<button
							class="min-h-11 rounded-[10px] px-3 text-base font-medium text-foreground underline underline-offset-4 hover:bg-foreground/5"
							onclick={() => (dismissedForLessonId = currentLesson?.id ?? null)}
						>
							{localize('Όχι τώρα', 'Not now')}
						</button>
					</div>
				</div>
			{/if}

			{#if showUnsaved}
				<div
					role="alert"
					class="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-amber-600/40 bg-amber-50 px-4 py-3 text-base text-foreground"
				>
					<span>{m.save_failed()}</span>
					<Button onclick={retrySave} class="key key-primary min-h-12 px-5 text-base"
						>{m.save_retry()}</Button
					>
				</div>
			{/if}
		</div>
	</section>

	{#if showResultOverlay}
		{@const isSuccess = (mergedProgress[currentLesson.id]?.score ?? 100) >= 50}
		<div
			class="pointer-events-auto fixed inset-0 z-[100] flex animate-in items-center justify-center bg-black/40 p-4 duration-200 fade-in"
		>
			<div
				bind:this={resultDialog}
				role="dialog"
				aria-modal="true"
				aria-labelledby="lesson-result-title"
				class="shadow-soft-lg mx-auto max-h-full w-full max-w-lg overflow-y-auto rounded-[20px] bg-card p-6 text-center sm:p-8"
			>
				<div class="flex flex-col items-center">
					<span
						class="key flex size-16 items-center justify-center {isSuccess
							? 'key-done'
							: 'text-destructive'}"
					>
						{#if isSuccess}
							<Check class="h-8 w-8" strokeWidth={2} aria-hidden="true" />
						{:else}
							<X class="h-8 w-8" strokeWidth={2} aria-hidden="true" />
						{/if}
					</span>

					<h3
						id="lesson-result-title"
						class="mt-5 text-2xl leading-8 font-semibold text-foreground sm:text-3xl sm:leading-10"
					>
						{isSuccess
							? getMessage('lesson_completed') ||
								localize('Μπράβο, τα καταφέρατε', 'Well done, you did it')
							: localize(
									'Δεν πειράζει — δοκιμάστε ξανά όποτε θέλετε',
									'The lesson was not completed successfully'
								)}
					</h3>
					{#if mergedProgress[currentLesson.id]?.score !== undefined && mergedProgress[currentLesson.id]?.score !== 100}
						<p class="mt-2 text-lg text-muted-foreground tabular-nums">
							{getMessage('score')}: {mergedProgress[currentLesson.id].score}%
						</p>
					{/if}

					{#if IS_STATIC_SITE && localProgress.storageUnavailable}
						<p role="status" class="mt-4 rounded-lg bg-amber-50 p-3 text-base text-amber-950">
							{localize(
								'Η άσκηση ολοκληρώθηκε. Αυτή η συσκευή δεν μπόρεσε να αποθηκεύσει την πρόοδό σας. Αν κλείσετε ή ανανεώσετε τη σελίδα, μπορεί να χαθεί.',
								'Exercise completed. This browser could not save your progress. Closing or reloading the page may lose it.'
							)}
						</p>
					{/if}
					<div class="mt-8 grid w-full gap-3 {isSuccess ? 'sm:grid-cols-2' : ''}">
						<Button
							variant="outline"
							size="lg"
							onclick={handleRetry}
							class="key h-14 w-full px-4 text-lg"
						>
							{getMessage('try_again') || localize('Δοκίμασε ξανά', 'Try Again')}
						</Button>

						{#if isSuccess}
							<!-- First on a phone, where it is the button under the thumb. -->
							{#if nextOpenIndex !== null || nextModuleId}
								<Button
									size="lg"
									data-primary
									onclick={nextUnfinishedLesson}
									class="key key-primary order-first h-14 w-full gap-2 px-4 text-lg has-[>svg]:px-4 sm:order-none"
								>
									{nextOpenIndex !== null
										? getMessage('next_lesson') || localize('Επόμενο Μάθημα', 'Next Lesson')
										: localize('Επόμενη Ενότητα', 'Next Module')}
									<ArrowRight class="size-5" strokeWidth={1.75} aria-hidden="true" />
								</Button>
							{:else}
								<Button
									size="lg"
									data-primary
									onclick={onExit}
									class="key key-primary order-first h-14 w-full px-4 text-lg sm:order-none"
								>
									{getMessage('back_to_modules') ||
										localize('Πίσω στις Ενότητες', 'Back to modules')}
								</Button>
							{/if}
						{/if}
					</div>

					{#if IS_STATIC_SITE && isSuccess && currentLesson.lessonType !== 'guide' && currentLesson.lessonType !== 'reading'}
						<div class="mt-6 w-full">
							<ShareChallenge
								lessonId={currentLesson.id}
								{lessonTitle}
								score={mergedProgress[currentLesson.id]?.score ?? 0}
								durationSec={lastRunSec}
							/>
						</div>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	/* The lesson fills the runner; the bar and its Menu tab float over its top
	   edge. `min-block-size: 0` all the way down is what lets a long lesson
	   scroll inside itself instead of making the page taller. */
	.lesson-runner {
		position: relative;
		display: flex;
		flex-direction: column;
		min-block-size: 0;
		block-size: 100%;
	}

	/* `isolation` keeps the simulation's own z-indexes (taskbar, windows) under
	   the bar instead of competing with it. */
	.lesson-stage {
		flex: 1;
		min-block-size: 0;
		display: flex;
		flex-direction: column;
		isolation: isolate;
	}

	.lesson-card {
		flex: 1;
		min-block-size: 0;
		display: flex;
		flex-direction: column;
	}

	.lesson-scroller {
		flex: 1;
		min-block-size: 0;
		overflow-y: auto;
	}

	.lesson-bar {
		position: absolute;
		inset-inline: 0;
		inset-block-start: 0;
		z-index: 20;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-block-size: 100%;
		overflow-y: auto;
		padding: 0.5rem 1rem 0.75rem;
		background: var(--background, #fff);
		color: var(--foreground, #0f172a);
		border-block-end: 1px solid var(--hairline);
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.1);
		transition:
			transform 0.2s ease,
			visibility 0s;
	}

	/* `visibility` waits for the slide to finish, then takes the bar out of
	   reach entirely; `inert` already keeps the keyboard out. */
	.lesson-bar:not(.open) {
		transform: translateY(-100%);
		visibility: hidden;
		transition:
			transform 0.2s ease,
			visibility 0s linear 0.2s;
	}

	.bar-top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.75rem;
	}

	.bar-title strong {
		font-weight: 600;
	}

	.bar-title {
		flex: 1 1 16rem;
		min-inline-size: 0;
		margin: 0;
		font-size: 1.125rem;
		line-height: 1.4;
	}

	.bar-description {
		display: block;
		font-size: 1rem;
		color: var(--muted-foreground, #475569);
	}

	.bar-hide,
	.bar-handle {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-block-size: 44px;
		padding-inline: 0.875rem;
		font-size: 1rem;
		font-weight: 500;
		cursor: pointer;
	}

	.bar-hide {
		border-radius: 0.5rem;
		background: transparent;
		color: inherit;
	}

	.bar-hide:hover {
		background: color-mix(in oklab, currentColor 8%, transparent);
	}

	/* Docked: in the flow, first in line, and the strip makes way for it. */
	.lesson-bar.docked {
		position: relative;
		order: -1;
		flex: none;
		max-block-size: 60%;
		box-shadow: none;
		/* Appears at once: a bar sliding in under a click sent the click to the
		   lesson instead of the button it was aimed at. */
		transition: none;
	}

	.bar-strip.docked {
		display: none;
	}

	.bar-strip {
		position: relative;
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		min-block-size: 44px;
		padding-inline: 1rem;
		background: rgb(15 23 42);
		color: #fff;
	}

	/* Context, not a control: on a narrow screen the button needs the room. */
	.strip-title {
		position: absolute;
		inset-inline-start: 1rem;
		max-inline-size: calc(50% - 7rem);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.9375rem;
		color: rgb(255 255 255 / 0.85);
	}

	@media (max-width: 640px) {
		.strip-title {
			display: none;
		}
	}

	.bar-strip.with-guidance {
		gap: 0.5rem;
		justify-content: flex-end;
		padding: 0.25rem 0.75rem;
		flex-wrap: wrap;
	}
	.bar-strip.with-guidance .strip-title {
		max-inline-size: calc(100% - 33rem);
	}
	.bar-strip.showing-step {
		justify-content: flex-end;
		padding-inline: 0.5rem;
	}
	.bar-strip.showing-step .strip-title {
		display: block;
		max-inline-size: calc(100% - 14rem);
	}
	.short-name {
		display: none;
	}
	.show-steps,
	.decline {
		display: inline-flex;
		justify-content: center;
		align-items: center;
		gap: 0.45rem;
		min-height: 48px;
		border-radius: 0.65rem;
		padding: 0.3rem 0.85rem;
		line-height: 1.2;
		cursor: pointer;
		font-weight: 600;
	}
	.show-steps {
		color: var(--brand);
		background: var(--card);
		border: 1.5px solid var(--brand);
	}
	.show-steps:hover {
		background: #e5efff;
	}
	.help-offer {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.help-offer .decline {
		text-decoration: underline;
		text-underline-offset: 0.2rem;
	}
	.bar-strip .help-offer {
		margin-inline-end: auto;
	}
	.bar-strip:has(.help-offer) .strip-title {
		display: none;
	}
	.bar-strip :is(.show-steps, .decline):focus-visible {
		outline: 3px solid #ffd35a;
		outline-offset: 2px;
	}
	@media (max-width: 640px) {
		.bar-strip.with-guidance {
			justify-content: space-between;
			padding-inline: 0.4rem;
			gap: 0.25rem;
		}
		.bar-strip.showing-step {
			justify-content: flex-end;
		}
		.bar-strip.showing-step .strip-title {
			max-inline-size: calc(100% - 7.5rem);
			inset-inline-start: 0.55rem;
		}
		.showing-step .menu-name,
		.with-guidance .menu-name {
			display: none;
		}
		.showing-step .short-name,
		.with-guidance .short-name {
			display: inline;
		}
		.with-guidance .bar-handle,
		.show-steps,
		.decline {
			padding-inline: 0.5rem;
		}
		.help-offer {
			justify-content: space-between;
		}
		.help-offer span {
			flex-basis: 100%;
		}
		.bar-strip .help-offer {
			flex: 1;
		}
	}
	.bar-handle {
		border-radius: 9999px;
		background: rgb(255 255 255 / 0.14);
		color: #fff;
	}

	.bar-handle:hover {
		background: rgb(255 255 255 / 0.24);
	}

	.lesson-nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	/* On a phone the four controls wrapped wherever they ran out of room, and
	   "Επόμενο" ended up alone on a line of its own. */
	@media (max-width: 640px) {
		.bar-top {
			column-gap: 0;
		}

		.bar-title {
			order: 1;
			flex-basis: 100%;
		}

		.bar-hide {
			margin-inline-start: auto;
			padding-inline: 0.25rem;
		}

		.lesson-nav {
			display: grid;
			grid-template-columns: 1fr 1fr;
		}

		.lesson-nav .nav-count {
			grid-column: 1 / -1;
			grid-row: 1;
			justify-content: space-between;
		}
	}

	/* The shared button's `focus-visible:ring` resolves to a fully transparent
	   box-shadow and its base utilities zero the outline width, so a keyboard user
	   saw nothing move at all. `!important` is what it takes to beat a utility
	   that sets the same property; the alternative is editing the button every
	   screen shares. */
	.lesson-bar :global(button:focus-visible),
	.lesson-bar :global(a:focus-visible),
	.bar-handle:focus-visible {
		outline: 3px solid #b45309 !important;
		outline-offset: 3px;
	}

	.lesson-notices {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.lesson-notices:empty {
		display: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.lesson-bar,
		.lesson-bar:not(.open) {
			transition: none;
		}
	}

	.fullscreen-active {
		position: fixed;
		inset: 0;
		z-index: 50;
		background: var(--background, #fff);
	}

	.fullscreen-active :global(.lesson-template) {
		border-radius: 0;
		height: 100%;
	}

	/* Portal container for dialogs in fullscreen */
	.fullscreen-portal-container {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		pointer-events: none;
		z-index: 9999;
	}

	.fullscreen-portal-container > :global(*) {
		pointer-events: auto;
	}
</style>
