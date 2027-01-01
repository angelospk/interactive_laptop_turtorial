<script lang="ts">
	import type { Lesson } from '$lib/db/schema';
	import { onDestroy } from 'svelte';
	import LessonTemplate from '../LessonTemplate.svelte';
	import MacDesktop from '$lib/components/mac/MacDesktop.svelte';
	import MacMenuBar from '$lib/components/mac/MacMenuBar.svelte';
	import MacDock from '$lib/components/mac/MacDock.svelte';
	import MacWindow from '$lib/components/mac/MacWindow.svelte';
	import MacSpotlight from '$lib/components/mac/MacSpotlight.svelte';
	import FinderMacApp from '$lib/components/mac/apps/FinderMacApp.svelte';
	import MacSettingsApp from '$lib/components/mac/apps/MacSettingsApp.svelte';
	import SafariMacApp from '$lib/components/mac/apps/SafariMacApp.svelte';
	import NotesMacApp from '$lib/components/mac/apps/NotesMacApp.svelte';
	import MailMacApp from '$lib/components/mac/apps/MailMacApp.svelte';
	import CalculatorMacApp from '$lib/components/mac/apps/CalculatorMacApp.svelte';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { checkGoalMatch } from '$lib/lessons/goalHandlers';
	import { parseMacSimConfig, type MacSimApp, type MacSimFolder } from '$lib/lessons/macSim';
	import { MacState } from '$lib/components/mac/macState.svelte';
	import { localize } from '$lib/i18n/ui';

	/**
	 * Goal-driven Mac simulation (mac counterpart of MobileSimLesson,
	 * CURRICULUM_PLAN §5). Its reason to exist is the macOS truth that closing a
	 * window (red traffic light) does NOT quit the app — only ⌘Q / menu «Quit»
	 * does. State (codex plan review):
	 *   running[appId]      — app is running (Dock dot); survives window close.
	 *   windowState[appId]  — 'open' | 'closed' | 'minimized' (ONE window per app).
	 *   activeAppId         — frontmost app; owns the menu bar and receives ⌘Q.
	 * Invariants: open|minimized ⇒ running; !running ⇒ closed.
	 */
	interface Props {
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
		/** Inside a guide: report every event, never score or complete. */
		embedded?: boolean;
		guideTarget?: string | null;
		onEvent?: (action: string, data: Record<string, unknown>) => void;
	}

	let { lesson, onComplete, onBack, embedded = false, guideTarget, onEvent }: Props = $props();

	const practice = getPracticeFeedback();
	const config = parseMacSimConfig(lesson.config);
	const goalConfig = config as unknown as Record<string, unknown>;
	const targetApp = config.apps.find((a) => a.id === config.targetAppId) ?? null;
	const finderApp = config.apps.find((a) => a.alwaysRunning) ?? null;
	const settingsApp = config.apps.find((a) => a.kind === 'settings') ?? null;

	// A lesson that is not about Finder has no folders of its own. A Mac is never
	// without them, so show the usual ones; opening them there is only looking
	// around, not an answer, so nothing is dispatched (see FinderMacApp below).
	const USUAL_FOLDERS: MacSimFolder[] = [
		{ id: 'documents', name: localize('Έγγραφα', 'Documents') },
		{ id: 'downloads', name: localize('Λήψεις', 'Downloads') },
		{ id: 'pictures', name: localize('Εικόνες', 'Pictures') }
	];

	/** Sidebar width per app; the window paints it up behind the traffic lights. */
	const SIDEBAR: Partial<Record<string, string>> = {
		finder: 'w-44',
		settings: 'w-48',
		notes: 'w-44',
		// Mail drops its sidebar in a narrow window.
		mail: 'hidden w-44 @2xl:block'
	};

	// One owner for the simulated machine (Wi-Fi, brightness, Finder folder,
	// Settings pane…): the menu bar, Control Center, Finder and System Settings
	// all read and write this instance, so nothing resets when the frontmost app
	// changes. A fresh instance per lesson mount = a clean machine per lesson.
	const machine = new MacState();

	// Initial state: every app closed & not running, except always-running apps
	// (Finder) and any explicit initialRunningAppIds.
	const initiallyRunning = new Set<string>([
		...config.apps.filter((a) => a.alwaysRunning).map((a) => a.id),
		...(config.initialRunningAppIds ?? [])
	]);
	let running = $state<Record<string, boolean>>(
		Object.fromEntries(config.apps.map((a) => [a.id, initiallyRunning.has(a.id)]))
	);
	let windowState = $state<Record<string, 'open' | 'closed' | 'minimized'>>(
		Object.fromEntries(config.apps.map((a) => [a.id, 'closed' as const]))
	);
	let activeAppId = $state<string | null>(null);
	// Green traffic light: zoomed per app; reset when the window closes or the app quits.
	let zoomed = $state<Record<string, boolean>>({});
	let showSpotlight = $state(false);

	// A guide can visit Close or Quit without the previous practice step.
	// Prepare just the sample window and keep simulated launches ungraded.
	$effect(() => {
		if (!embedded || (guideTarget !== 'mac-close' && guideTarget !== 'mac-app-menu')) return;
		running.safari = true;
		windowState.safari = guideTarget === 'mac-close' ? 'open' : 'closed';
		activeAppId = 'safari';
	});

	let wrongTaps = $state(0);
	let showHint = $state(false);
	let done = $state(false);
	let feedback = $state('');

	let completeTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(completeTimer));

	const runningAppIds = $derived(config.apps.filter((a) => running[a.id]).map((a) => a.id));
	const minimizedAppIds = $derived(
		config.apps.filter((a) => windowState[a.id] === 'minimized').map((a) => a.id)
	);
	// Only the frontmost app's window is drawn (single visible window model).
	const frontAppId = $derived(
		activeAppId && windowState[activeAppId] === 'open' ? activeAppId : null
	);
	const frontApp = $derived(config.apps.find((a) => a.id === frontAppId) ?? null);
	// The menu bar belongs to the active app, or Finder when nothing is focused.
	const menuApp = $derived(
		(activeAppId ? config.apps.find((a) => a.id === activeAppId) : null) ?? finderApp
	);
	const canQuit = $derived(Boolean(activeAppId) && !menuApp?.alwaysRunning);

	const coaching = $derived(!embedded && !done);
	const coach = $derived(coaching && !showSpotlight);
	const atTarget = $derived(frontAppId === targetApp?.id);
	const spotlightGoal = config.goal === 'mac-spotlight-search';
	// A launch from the wrong source leaves the target in front. Minimize it first:
	// another click on the frontmost app would be a focus no-op.
	const relaunch = $derived(atTarget && (spotlightGoal || config.goal === 'mac-open-from-dock'));

	function scoreFor(wrong: number): number {
		return wrong === 0 ? 100 : 80;
	}

	function succeed() {
		practice.progress();
		done = true;
		feedback = config.successMessage ?? localize('Μπράβο! Τα κατάφερες.', 'Well done! You did it.');
		clearTimeout(completeTimer);
		completeTimer = setTimeout(() => onComplete(scoreFor(wrongTaps)), 900);
	}

	function miss(message: string) {
		if (!embedded) practice.miss();
		wrongTaps += 1;
		feedback = message;
		if (wrongTaps >= 2) showHint = true;
	}

	/** Pick the next frontmost app after `exclude` leaves the foreground. */
	function nextActive(exclude: string): string | null {
		const candidate = config.apps.find((a) => a.id !== exclude && windowState[a.id] === 'open');
		return candidate?.id ?? null;
	}

	/** Single entry point for every semantic event the simulation emits. */
	function dispatch(action: string, data: Record<string, unknown> = {}) {
		if (done) return;
		onEvent?.(action, data);
		if (embedded) return;
		if (checkGoalMatch(config.goal, action, data, goalConfig)) {
			succeed();
			return;
		}

		if (action === 'mac-app-opened') {
			if (config.goal === 'mac-spotlight-search') {
				miss(
					localize(
						'Δοκίμασε από το Spotlight (τον μεγεθυντικό φακό πάνω δεξιά) και άνοιξε το σωστό.',
						'Try from Spotlight (the magnifying glass at the top right) and open the right app.'
					)
				);
			} else if (config.targetAppId && data.appId !== config.targetAppId) {
				miss(
					localize(
						`Όχι αυτό. Ψάξε το «${targetApp?.label ?? ''}».`,
						`Not that one. Look for "${targetApp?.label ?? ''}".`
					)
				);
			} else if (atTarget && !relaunch) {
				practice.progress();
			}
		} else if (action === 'mac-window-closed') {
			// The teachable miss for the quit lesson: closing ≠ quitting.
			miss(
				localize(
					'Έκλεισες μόνο το παράθυρο, το πρόγραμμα τρέχει ακόμα (δες την τελίτσα στο Dock). Χρησιμοποίησε το μενού «Τερματισμός».',
					'You only closed the window, the app is still running (look for the dot in the Dock). Use the "Quit" menu.'
				)
			);
		} else if (
			action === 'mac-window-control-used' &&
			(config.goal === 'mac-close-window' || config.goal === 'mac-quit-app')
		) {
			miss(
				localize(
					'Αυτό το κουμπί δεν κλείνει το παράθυρο. Το κόκκινο (αριστερά) είναι το κλείσιμο.',
					"This button doesn't close the window. The red one (on the left) closes it."
				)
			);
		} else if (action === 'mac-app-quit') {
			miss(
				localize(
					'Τερμάτισες άλλο πρόγραμμα. Δοκίμασε ξανά.',
					'You quit a different app. Try again.'
				)
			);
		} else if (action === 'mac-folder-opened') {
			miss(
				localize(
					'Άλλος φάκελος. Ψάξε αυτόν που ζητά το μάθημα.',
					'Wrong folder. Look for the one the lesson asks for.'
				)
			);
		} else if (action === 'mac-size-changed') {
			miss(localize('Σχεδόν! Διάλεξε το σωστό μέγεθος.', 'Almost! Pick the right size.'));
		}
	}

	// ── Transitions ─────────────────────────────────────────────────────────
	function openApp(appId: string, source: 'dock' | 'spotlight') {
		if (done) return;
		const alreadyFront = activeAppId === appId && windowState[appId] === 'open';
		running[appId] = true;
		windowState[appId] = 'open';
		activeAppId = appId;
		// Re-clicking the already-frontmost app is a focus no-op, not a new open.
		if (!alreadyFront) dispatch('mac-app-opened', { appId, source });
	}

	function closeWindow(appId: string) {
		if (done) return;
		windowState[appId] = 'closed';
		zoomed[appId] = false;
		if (activeAppId === appId) activeAppId = nextActive(appId);
		dispatch('mac-window-closed', { appId });
	}

	function minimizeWindow(appId: string) {
		if (done) return;
		windowState[appId] = 'minimized';
		if (activeAppId === appId) activeAppId = nextActive(appId);
		dispatch('mac-window-control-used', { appId, control: 'minimize' });
	}

	function zoomWindow(appId: string) {
		if (done) return;
		// The window really grows to fill the screen (and back) — it stays open & focused.
		zoomed[appId] = !zoomed[appId];
		dispatch('mac-window-control-used', { appId, control: 'zoom' });
	}

	/** Apple menu → «Ρυθμίσεις συστήματος…»: opens the Settings app without a launch event (not a Dock/Spotlight launch). */
	function openSettingsFromMenu() {
		if (done || !settingsApp) return;
		running[settingsApp.id] = true;
		windowState[settingsApp.id] = 'open';
		activeAppId = settingsApp.id;
	}

	function quitApp(appId: string) {
		if (done) return;
		running[appId] = false;
		windowState[appId] = 'closed';
		zoomed[appId] = false;
		if (activeAppId === appId) activeAppId = nextActive(appId);
		dispatch('mac-app-quit', { appId });
	}

	function quitActive() {
		if (activeAppId && canQuit) quitApp(activeAppId);
	}

	function launchFromSpotlight(appId: string) {
		showSpotlight = false;
		openApp(appId, 'spotlight');
	}

	// ⌘Q as progressive enhancement — the reliable path is the menu (the host
	// browser often owns ⌘Q, codex plan review), so we only preventDefault when we
	// actually have a quittable active app.
	function onKeydown(e: KeyboardEvent) {
		if (done) return;
		if (e.metaKey && (e.key === 'q' || e.key === 'Q')) {
			if (activeAppId && canQuit) {
				e.preventDefault();
				quitActive();
			}
		}
	}

	const highlightDockAppId = $derived(
		showHint && !done && config.targetAppId && config.dockAppIds.includes(config.targetAppId)
			? config.targetAppId
			: null
	);

	function appLabel(id: string | null): string {
		return (id && config.apps.find((a: MacSimApp) => a.id === id)?.label) || 'Finder';
	}
</script>

<svelte:window onkeydown={onKeydown} />

{#if embedded}
	<div class="h-full bg-slate-100 p-2">{@render desktop('')}</div>
{:else}
	<LessonTemplate {lesson} {onBack}>
		<div class="flex h-full min-h-0 flex-col items-center gap-3 py-2">
			<p class="max-w-xl text-center text-lg font-semibold text-foreground">{config.prompt}</p>

			{@render desktop('max-w-5xl flex-1')}

			<p
				class="min-h-[1.75rem] max-w-xl text-center text-base font-medium"
				class:text-emerald-600={done}
				class:text-amber-700={!done && feedback}
				role="status"
				aria-live="polite"
			>
				{feedback}
			</p>

			{#if showHint && !done && config.hint}
				<p class="max-w-xl text-center text-sm text-muted-foreground">{config.hint}</p>
			{/if}
		</div>
	</LessonTemplate>
{/if}

{#snippet desktop(desktopClass: string)}
	<MacDesktop
		{coaching}
		class={desktopClass}
		brightness={machine.brightness}
		dark={machine.appearance === 'dark'}
	>
		<MacMenuBar
			coachQuit={coach && atTarget && config.goal === 'mac-quit-app'}
			coachSpotlight={coach && spotlightGoal && !atTarget}
			coaching={coach}
			activeLabel={appLabel(activeAppId ?? finderApp?.id ?? null)}
			{canQuit}
			{machine}
			onQuit={quitActive}
			onSpotlight={() => {
				if (coach && spotlightGoal && !atTarget) practice.progress();
				showSpotlight = true;
			}}
			onOpenSettings={settingsApp ? openSettingsFromMenu : undefined}
			disabled={done}
		/>

		{#if frontApp}
			<MacWindow
				coachClose={coach && atTarget && config.goal === 'mac-close-window'}
				coachMinimize={coach && relaunch}
				title={frontApp.label}
				sidebarClass={SIDEBAR[frontApp.id === 'mail' ? 'mail' : (frontApp.kind ?? '')]}
				compact={frontApp.id === 'calculator'}
				zoomed={Boolean(zoomed[frontApp.id])}
				onClose={() => closeWindow(frontApp.id)}
				onMinimize={() => minimizeWindow(frontApp.id)}
				onZoom={() => zoomWindow(frontApp.id)}
			>
				{#if frontApp.kind === 'finder'}
					<FinderMacApp
						coachFolder={coach && atTarget ? config.targetFolderId : undefined}
						folders={config.folders ?? USUAL_FOLDERS}
						{machine}
						onEvent={config.folders ? dispatch : () => {}}
					/>
				{:else if frontApp.kind === 'settings'}
					<MacSettingsApp
						coachSetting={coach && atTarget && config.goal === 'mac-increase-size'
							? (config.targetSetting ?? 'text')
							: undefined}
						coachSize={config.targetSize}
						onEvent={dispatch}
						{machine}
					/>
				{:else if frontApp.kind === 'browser'}
					<SafariMacApp onEvent={dispatch} {machine} />
				{:else if frontApp.kind === 'notes'}
					<NotesMacApp onEvent={dispatch} {machine} />
				{:else if frontApp.id === 'mail'}
					<MailMacApp />
				{:else if frontApp.id === 'calculator'}
					<CalculatorMacApp />
				{:else}
					<div
						class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-neutral-500"
					>
						<span class="text-5xl" aria-hidden="true">{frontApp.icon}</span>
						<p class="text-lg font-semibold text-neutral-800">{frontApp.label}</p>
						<p class="text-sm">
							{localize(
								'Αυτό το πρόγραμμα είναι απλώς ανοιχτό για την άσκηση. Δοκίμασε τα τρία κουμπάκια πάνω αριστερά ή το μενού με το όνομά του.',
								'This app is open just for the exercise. Try the three buttons at the top left or the menu with its name.'
							)}
						</p>
					</div>
				{/if}
			</MacWindow>
		{/if}

		<MacDock
			apps={config.apps}
			dockAppIds={config.dockAppIds}
			{runningAppIds}
			{minimizedAppIds}
			coachApp={coach && !atTarget && !spotlightGoal ? targetApp?.id : undefined}
			highlightAppId={highlightDockAppId}
			disabled={done}
			onOpen={(id) => openApp(id, 'dock')}
		/>

		{#if showSpotlight}
			<MacSpotlight
				apps={config.apps}
				{coaching}
				coachApp={spotlightGoal && !atTarget ? targetApp : null}
				seed={config.spotlightQuery ?? ''}
				onLaunch={launchFromSpotlight}
				onClose={() => (showSpotlight = false)}
			/>
		{/if}
	</MacDesktop>
{/snippet}
