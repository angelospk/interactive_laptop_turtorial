<script lang="ts">
	import { toast } from 'svelte-sonner';
	import type { Lesson } from '$lib/db/schema';
	import Desktop from '$lib/components/desktop/Desktop.svelte';
	import Taskbar from '$lib/components/desktop/Taskbar.svelte';
	import Window from '$lib/components/desktop/Window.svelte';
	import StartMenu from '$lib/components/desktop/StartMenu.svelte';
	import TaskView from '$lib/components/desktop/TaskView.svelte';
	import DesktopIcons from '$lib/components/desktop/DesktopIcons.svelte';
	import LessonTemplate from '../LessonTemplate.svelte';
	import InstructionText from '../InstructionText.svelte';
	import { Card } from '$lib/components/ui/card';
	import { Info } from 'lucide-svelte';

	import { onDestroy, untrack } from 'svelte';
	import { checkGoalMatch } from '$lib/lessons/goalHandlers';
	import { learnerDevice } from '$lib/lessons/learnerDevice';
	import { fillShortcutText } from '$lib/lessons/shortcuts';
	import { frontmostWindowId } from '$lib/components/desktop/frontmost';
	import { osState } from '$lib/osState.svelte';
	import { isValidGoalId, type GoalId } from '$lib/lessons/goals';
	import { parseDesktopSimConfig, type DesktopSimConfig } from '$lib/lessons/desktopSim';
	import {
		DESKTOP_ICON_APP_IDS,
		wrongAppHint,
		type DesktopAppId
	} from '$lib/components/desktop/desktopApps';

	import {
		appCache,
		appLoaders,
		availableApps,
		type DesktopAppComponent
	} from '$lib/components/desktop/desktopAppRegistry';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { localize } from '$lib/i18n/ui';

	let {
		lesson,
		onComplete,
		onBack,
		embedded = false,
		guideTarget = null,
		onEvent
	} = $props<{
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
		/** Inside a guide: no lesson frame around the desktop, only the desktop. */
		embedded?: boolean;
		/** The guide step's target: a taskbar icon it points at never hides in «•••». */
		guideTarget?: string | null;
		/** Every action the learner takes, before any goal check (the guide listens). */
		onEvent?: (action: string, data: Record<string, unknown>) => void;
	}>();

	// Parse config once so malformed seed data fails at the simulation seam.
	const config: DesktopSimConfig = parseDesktopSimConfig(lesson.config ?? {});
	const feedback = getPracticeFeedback();
	const goal = config.goal || '';

	// The machine state (Wi-Fi, volume, brightness…) is shared by the taskbar
	// tray, Quick Settings and the Settings app. Every lesson starts from the
	// same clean machine, whatever the previous lesson toggled.
	osState.reset();

	let loadedApps = $state.raw<Partial<Record<DesktopAppId, DesktopAppComponent>>>({ ...appCache });
	let failedApps = $state.raw<Partial<Record<DesktopAppId, boolean>>>({});
	let destroyed = false;

	function ensureAppLoaded(appId: DesktopAppId) {
		const cached = appCache[appId];
		if (cached) {
			if (loadedApps[appId] !== cached) loadedApps = { ...loadedApps, [appId]: cached };
			return;
		}
		if (failedApps[appId]) return;
		appLoaders[appId]()
			.then((mod) => {
				appCache[appId] = mod.default;
				if (destroyed) return;
				loadedApps = { ...loadedApps, [appId]: mod.default };
			})
			.catch((err) => {
				console.error(`[DesktopLesson] Failed to load app "${appId}":`, err);
				if (destroyed) return;
				failedApps = { ...failedApps, [appId]: true };
			});
	}

	function retryApp(appId: DesktopAppId) {
		const rest = { ...failedApps };
		delete rest[appId];
		failedApps = rest;
		ensureAppLoaded(appId);
	}

	let completeTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => {
		destroyed = true;
		clearTimeout(completeTimer);
	});

	// Windows open maximized: a 600x400 window in the corner of a big screen left
	// a beginner squinting at a fraction of it. The one exception is the lesson
	// about the maximize button itself, which needs a window that is not yet.
	const openMaximized = goal !== 'maximize-app';

	// Pinned Apps (Default set)
	const pinnedAppIds = config.pinnedAppIds ?? ['explorer', 'browser', 'email', 'settings'];
	const desktopIconIds = config.desktopIconAppIds ?? DESKTOP_ICON_APP_IDS;
	const desktopIconApps = availableApps.filter((a) => desktopIconIds.includes(a.id));

	// State
	// `settingsPage` is per instance: a deep link must be able to say "this
	// window, this page" without touching the lesson config every other app
	// shares (bd-cc7).
	let openApps = $state<
		{
			id: string;
			appId: string;
			/** Order of opening. Never changes, so bringing a window forward moves no DOM. */
			order: number;
			minimized: boolean;
			maximized: boolean;
			settingsPage?: string;
		}[]
	>([]);
	let startMenuOpen = $state(false);
	let largeIcons = $state(false);
	let opened = 0;
	// Only the window in front reacts to keyboard shortcuts.
	const frontmostId = $derived(frontmostWindowId(openApps));
	const activeAppId = $derived(openApps.find((a) => a.id === frontmostId)?.appId);
	// `openApps` is the stacking order. Render in opening order and stack with
	// z-index: re-ordering the DOM would drop scroll and focus inside the apps.
	const windows = $derived(
		openApps
			.map((instance, i) => ({ instance, zIndex: i + 1 }))
			.sort((a, b) => a.instance.order - b.instance.order)
	);
	/** A restored window's place: each one opens a little lower and to the right. */
	let desktopWidth = $state(0);
	const cascade = (order: number) => {
		// On a phone there is no room to spare: start at the corner.
		const narrow = desktopWidth > 0 && desktopWidth < 640;
		const step = (order % 5) * (narrow ? 12 : 32);
		return { initialX: (narrow ? 8 : 104) + step, initialY: (narrow ? 8 : 28) + step };
	};

	// The keyboard the learner chose in onboarding: instructions and the apps'
	// own shortcuts follow it, so a Mac learner is never told to press Ctrl.
	const device = $derived(learnerDevice());
	let showTaskView = $state(false);
	let completed = $state(false);

	// A meeting starts in the invitation. Only after reading it do we point at the call.
	let invitationRead = $state(false);
	const first = config.initialApps?.[0];
	const practice = $derived(!embedded && !completed && !!goal);
	const target = $derived(
		!practice
			? undefined
			: goal === 'end-task'
				? 'taskmanager'
				: goal === 'join-meeting' && !invitationRead
					? 'email'
					: goal === 'open-task-view'
						? undefined
						: (config.targetAppId ?? (typeof first === 'string' ? first : first?.appId))
	);
	const switchTo = $derived(target && target !== activeAppId ? target : undefined);
	const shellStep = $derived.by(() => {
		if (!practice || showTaskView) return;
		if (startMenuOpen) return target && switchTo ? undefined : 'close-start';
		if (switchTo) {
			if (taskbarApps.some((app) => app.id === switchTo)) return switchTo;
			return goal === 'end-task' ? 'end-task' : 'open-start-menu';
		}
		return goal === 'end-task' ? undefined : goal;
	});
	const windowStep = $derived(
		practice && !showTaskView && !startMenuOpen && target === activeAppId
			? goal === 'restore-app'
				? 'minimize-app'
				: goal
			: undefined
	);

	// «Επαναφορά παραθύρου»: point at the hidden window's taskbar icon until it is back.
	const highlightAppIds = $derived(
		goal === 'restore-app' && !completed
			? openApps.filter((a) => a.minimized && a.appId === config.targetAppId).map((a) => a.appId)
			: []
	);

	const keepAppIds = $derived(
		guideTarget?.startsWith('taskbar-')
			? [guideTarget.slice('taskbar-'.length)]
			: switchTo
				? [switchTo]
				: []
	);

	// Derived Taskbar Apps: Pinned + Open but Unpinned
	let taskbarApps = $derived.by(() => {
		const pinned = availableApps.filter((a) => pinnedAppIds.includes(a.id));
		const openUnpinned = openApps
			.map((inst) => availableApps.find((a) => a.id === inst.appId))
			.filter((a) => a && !pinnedAppIds.includes(a.id)) as typeof availableApps;

		// Unique apps
		const all = [...pinned];
		openUnpinned.forEach((app) => {
			if (!all.find((a) => a.id === app.id)) {
				all.push(app);
			}
		});
		return all;
	});

	// Initialize from config
	$effect(() => {
		if (config.initialApps) {
			untrack(() => {
				config.initialApps?.forEach(
					(appItem: string | { appId: string; minimized?: boolean; maximized?: boolean }) => {
						if (typeof appItem === 'string') {
							openApp(appItem, undefined, true);
						} else {
							openApp(appItem.appId, appItem, true);
						}
					}
				);
			});
		}
	});

	// Set up the object of the next action even after a skip. Showing a window
	// for a demonstration must never report an action by the learner.
	$effect(() => {
		const target = guideTarget;
		if (!embedded || !target) return;
		untrack(() => {
			if (target !== 'start-button') startMenuOpen = false;
			if (['window-minimize', 'window-maximize', 'taskbar-word', 'window-close'].includes(target)) {
				openApp(
					'word',
					{ minimized: target === 'taskbar-word', maximized: target === 'window-close' },
					true
				);
			}
		});
	});

	// Preload the lesson's target app so opening it feels instant.
	$effect(() => {
		if (config.targetAppId && Object.hasOwn(appLoaders, config.targetAppId)) {
			untrack(() => ensureAppLoaded(config.targetAppId as DesktopAppId));
		}
	});

	function openApp(
		appId: string,
		initialState?: { minimized?: boolean; maximized?: boolean },
		initializing = false
	) {
		if (Object.hasOwn(appLoaders, appId)) {
			untrack(() => ensureAppLoaded(appId as DesktopAppId));
		}
		if (!initializing && practice && target && activeAppId !== appId) {
			if (appId === target) feedback.progress();
			else if (goal !== 'join-meeting' || !['meeting', 'email'].includes(appId)) feedback.miss();
		}
		// Check if already open
		const existing = openApps.find((a) => a.appId === appId);
		if (existing) {
			if (initialState) {
				existing.minimized = !!initialState.minimized;
				existing.maximized = !!initialState.maximized;
			} else {
				if (existing.minimized) {
					existing.minimized = false;
					checkGoal('restore-app', { appId: existing.appId });
				}
			}
			// Bring to front (remove and push)
			openApps = openApps.filter((a) => a !== existing);
			openApps.push(existing);
		} else {
			openApps.push({
				id: crypto.randomUUID(),
				appId,
				order: opened++,
				minimized: !!initialState?.minimized,
				maximized: initialState?.maximized ?? openMaximized
			});
			if (!initializing) checkGoal('open-app', { appId });
			const hint = completed ? null : wrongAppHint(config, appId);
			if (hint) toast.info(hint);
		}
		startMenuOpen = false;
	}

	/**
	 * Opens Settings on a specific page — the taskbar's Quick Settings entry
	 * point. Records the page on the instance so an already-open window
	 * navigates instead of staying wherever the learner left it.
	 */
	function openSettingsToPage(page: string) {
		openApp('settings');
		const instance = openApps.find((a) => a.appId === 'settings');
		if (instance) instance.settingsPage = page;
	}

	const desktopMenu = $derived([
		{
			label: localize('Μεγάλα εικονίδια', 'Large icons'),
			checked: largeIcons,
			onSelect: () => (largeIcons = true)
		},
		{
			label: localize('Μεσαία εικονίδια', 'Medium icons'),
			checked: !largeIcons,
			onSelect: () => (largeIcons = false)
		},
		{
			label: localize('Ρυθμίσεις οθόνης', 'Display settings'),
			onSelect: () => {
				openSettingsToPage('display');
				// The same place as Ρυθμίσεις → Οθόνη, so it counts the same.
				checkGoal('open-display-settings');
			}
		}
	]);

	function closeApp(instanceId: string) {
		const app = openApps.find((a) => a.id === instanceId);
		if (app) {
			checkGoal('close-app', { appId: app.appId });
			if (config.goal === 'uninstall-app' && app.appId === 'settings') {
				// Keep generic goal check, but specific logic handled in checkGoal
			}
			openApps = openApps.filter((a) => a.id !== instanceId);
		}
	}

	function toggleMinimize(instanceId: string) {
		const app = openApps.find((a) => a.id === instanceId);
		if (app) {
			app.minimized = !app.minimized;
			if (app.minimized) {
				checkGoal('minimize-app', { appId: app.appId });
			} else {
				checkGoal('restore-app', { appId: app.appId });
			}
		}
	}

	function toggleMaximize(instanceId: string) {
		const app = openApps.find((a) => a.id === instanceId);
		if (app) {
			app.maximized = !app.maximized;
			if (app.maximized) {
				checkGoal('maximize-app', { appId: app.appId });
			}
		}
	}

	/** Task View / taskbar path back to a hidden window: same `restore-app` event as the caption button. */
	function restoreApp(instanceId: string) {
		const app = openApps.find((a) => a.id === instanceId);
		if (app?.minimized) {
			app.minimized = false;
			checkGoal('restore-app', { appId: app.appId });
		}
		bringToFront(instanceId);
	}

	function bringToFront(instanceId: string) {
		const index = openApps.findIndex((a) => a.id === instanceId);
		if (index !== -1 && index !== openApps.length - 1) {
			const app = openApps[index];
			openApps = [...openApps.slice(0, index), ...openApps.slice(index + 1), app];
		}
	}

	// Goal Checking Logic
	function checkGoal(action: string, data: Record<string, unknown> = {}) {
		onEvent?.(action, data);
		if (completed) return;

		try {
			if (embedded && !goal) return;
			if (!goal || !isValidGoalId(goal)) {
				console.warn(`[DesktopLesson] Unknown goal "${goal}" — skipping check`);
				return;
			}

			if (checkGoalMatch(goal as GoalId, action, data, config)) {
				completed = true;
				toast.success(
					localize(
						'Μπράβο! Ολοκλήρωσες τη δραστηριότητα!',
						'Well done! You completed the activity!'
					)
				);
				clearTimeout(completeTimer);
				completeTimer = setTimeout(() => {
					onComplete(100);
				}, 1500);
			}
		} catch (err) {
			console.error('Error checking goal:', err);
			toast.error(
				localize(
					'Παρουσιάστηκε σφάλμα κατά τον έλεγχο της δραστηριότητας.',
					'An error occurred while checking the activity.'
				)
			);
		}
	}

	function handleAppAction(action: string, data?: Record<string, unknown>) {
		if (
			practice &&
			goal === 'join-meeting' &&
			action === 'read-email' &&
			data?.id === config.emails?.[0]?.id
		) {
			invitationRead = true;
			feedback.progress();
		}
		// Ending a task in Task Manager closes that program's window too.
		if (action === 'end-task') {
			openApps = openApps.filter((a) => a.appId !== data?.appId);
		}
		try {
			checkGoal(action, data);
		} catch (err) {
			console.error('Error handling app action:', err);
		}
	}
</script>

{#if embedded}
	{@render desktop()}
{:else}
	<LessonTemplate {lesson} {onBack}>
		{@render desktop()}
	</LessonTemplate>
{/if}

{#snippet desktop()}
	<!-- A column: the instruction keeps its own height and the simulated screen
	     takes every pixel left, instead of a fixed 600px box. -->
	<div class="flex h-full min-h-0 flex-col gap-2">
		{#if config.instructions}
			<div class="desktop-instruction shrink-0">
				<Card class="rounded-lg border-blue-200 bg-blue-50 py-0">
					<div class="flex items-start gap-2 px-3 py-2">
						<Info class="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
						<div class="min-w-0 flex-1 text-base leading-snug text-blue-900">
							<InstructionText text={fillShortcutText(config.instructions, device)} />
						</div>
					</div>
				</Card>
			</div>
		{/if}
		<div class="relative min-h-0 w-full flex-1" bind:clientWidth={desktopWidth}>
			<!-- Desktop Environment -->
			<Desktop
				theme={config.desktopTheme}
				onBackgroundClick={() => {
					startMenuOpen = false;
				}}
				menuItems={completed ? [] : desktopMenu}
			>
				<DesktopIcons
					large={largeIcons}
					apps={desktopIconApps}
					onOpen={(id) => openApp(id)}
					disabled={completed}
				/>

				<!-- Windows -->
				{#each windows as { instance, zIndex } (instance.id)}
					{@const appDef = availableApps.find((a) => a.id === instance.appId)}
					{@const AppComponent = appDef ? loadedApps[appDef.id] : undefined}
					{@const appFailed = appDef ? !!failedApps[appDef.id] : false}
					{#if appDef && AppComponent}
						<Window
							coachStep={instance.id === frontmostId ? windowStep : undefined}
							title={appDef.name}
							appId={appDef.id}
							active={instance.id === frontmostId}
							{zIndex}
							{...cascade(instance.order)}
							initialWidth={860}
							initialHeight={560}
							icon={appDef.icon}
							isOpen={true}
							isMinimized={instance.minimized}
							isMaximized={instance.maximized}
							onMinimize={() => toggleMinimize(instance.id)}
							onMaximize={() => toggleMaximize(instance.id)}
							onClose={() => closeApp(instance.id)}
							onFocus={() => bringToFront(instance.id)}
						>
							<!-- Dynamic Component Rendering -->
							<AppComponent
								config={{
									...config,
									...(embedded ? { guideTarget } : {}),
									...(instance.appId === 'settings'
										? { initialPage: instance.settingsPage ?? config.initialPage }
										: {})
								}}
								onAction={handleAppAction}
								{device}
								active={!completed &&
									instance.id === frontmostId &&
									!startMenuOpen &&
									!showTaskView &&
									(instance.appId === 'browser' || !!windowStep)}
								initialFiles={config.initialFiles}
								initialData={config.initialData}
								emails={config.emails}
							/>
						</Window>
					{:else}
						<!-- Loading / fallback window -->
						<Window
							title={appDef?.name || 'App'}
							appId={appDef?.id}
							active={instance.id === frontmostId}
							{zIndex}
							{...cascade(instance.order)}
							initialWidth={860}
							initialHeight={560}
							icon={appDef?.icon}
							isOpen={true}
							isMinimized={instance.minimized}
							isMaximized={instance.maximized}
							onMinimize={() => toggleMinimize(instance.id)}
							onMaximize={() => toggleMaximize(instance.id)}
							onClose={() => closeApp(instance.id)}
							onFocus={() => bringToFront(instance.id)}
						>
							<div class="flex h-full items-center justify-center bg-white p-4 text-center">
								{#if appDef && appFailed}
									<div class="flex flex-col items-center gap-3" role="alert">
										<p class="text-base text-slate-700">
											{localize(
												'Δεν ήταν δυνατή η φόρτωση της εφαρμογής.',
												"The app couldn't load."
											)}
										</p>
										<button
											type="button"
											class="min-h-11 rounded-lg border-2 border-slate-400 bg-white px-4 py-2 text-base font-semibold hover:bg-slate-50 focus-visible:ring-4 focus-visible:ring-blue-300 focus-visible:outline-none"
											data-coach={!!windowStep && instance.id === frontmostId
												? localize('Δοκιμάστε ξανά.', 'Try again.')
												: undefined}
											onclick={() => appDef && retryApp(appDef.id)}
										>
											{localize('Δοκιμάστε ξανά', 'Try again')}
										</button>
									</div>
								{:else if appDef}
									<p class="text-slate-600" role="status" aria-live="polite">
										{localize('Φόρτωση εφαρμογής…', 'Loading app…')}
									</p>
								{:else}
									<p class="text-slate-400">
										{localize('Η εφαρμογή δεν είναι διαθέσιμη', 'The app is not available')}
									</p>
								{/if}
							</div>
						</Window>
					{/if}
				{/each}

				<!-- Start Menu -->
				<StartMenu
					coachApp={showTaskView ? undefined : switchTo}
					isOpen={startMenuOpen}
					apps={availableApps}
					onAppClick={openApp}
					onClose={() => (startMenuOpen = false)}
				/>

				<!-- Task View -->
				<TaskView
					coachClose={practice}
					isOpen={showTaskView}
					{openApps}
					{availableApps}
					onClose={() => (showTaskView = false)}
					onCloseApp={(instanceId) => closeApp(instanceId)}
					onAppClick={restoreApp}
				/>

				<!-- Taskbar -->
				<Taskbar
					coachStep={shellStep}
					apps={taskbarApps}
					openAppIds={openApps.map((a) => a.appId)}
					{activeAppId}
					startOpen={startMenuOpen}
					{highlightAppIds}
					{keepAppIds}
					onAppClick={(id) => openApp(id)}
					onStartClick={() => {
						startMenuOpen = !startMenuOpen;
						if (startMenuOpen) {
							if (practice && switchTo) feedback.progress();
							checkGoal('open-start-menu');
						}
					}}
					onQuickSettingsClick={() => checkGoal('open-quick-settings')}
					onTaskViewClick={() => {
						showTaskView = !showTaskView;
						if (showTaskView) {
							checkGoal('open-task-view');
						}
					}}
					onOpenSettings={openSettingsToPage}
					onOpenTaskManager={() => openApp('taskmanager')}
					onAction={handleAppAction}
					wifiConfig={{
						targetSsid: config.targetSsid as string | undefined,
						requiredPassword: config.requiredPassword as string | undefined
					}}
				/>
			</Desktop>
		</div>
	</div>
{/snippet}

<style>
	:global(.lesson-stage.guided) .desktop-instruction {
		display: none;
	}
</style>
