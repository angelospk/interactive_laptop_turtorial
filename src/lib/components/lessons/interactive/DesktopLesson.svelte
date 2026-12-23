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

	import { onDestroy, untrack, type Component, type ComponentProps } from 'svelte';
	import { checkGoalMatch } from '$lib/lessons/goalHandlers';
	import { page } from '$app/state';
	import { fillShortcutText, type LearnerDevice } from '$lib/lessons/shortcuts';
	import { frontmostWindowId } from '$lib/components/desktop/frontmost';
	import { osState } from '$lib/osState.svelte';
	import { isValidGoalId, type GoalId } from '$lib/lessons/goals';
	import {
		DESKTOP_APPS,
		DESKTOP_ICON_APP_IDS,
		wrongAppHint,
		type DesktopAppId
	} from '$lib/components/desktop/desktopApps';

	// Type-only imports keep app props strict without pulling all 9 apps into the main chunk.
	import type FileExplorerApp from '$lib/components/apps/FileExplorerApp.svelte';
	import type EmailApp from '$lib/components/apps/EmailApp.svelte';

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	type DesktopAppComponent = Component<any>;
	// Plain object cache: intentionally non-reactive, and lint-clean in a .svelte module.
	const appCache: Partial<Record<DesktopAppId, DesktopAppComponent>> = {};
	const appLoaders: Record<DesktopAppId, () => Promise<{ default: DesktopAppComponent }>> = {
		explorer: () => import('$lib/components/apps/FileExplorerApp.svelte'),
		browser: () => import('$lib/components/apps/BrowserApp.svelte'),
		email: () => import('$lib/components/apps/EmailApp.svelte'),
		excel: () => import('$lib/components/apps/SpreadsheetApp.svelte'),
		installer: () => import('$lib/components/apps/InstallerApp.svelte'),
		settings: () => import('$lib/components/apps/SettingsApp.svelte'),
		word: () => import('$lib/components/apps/WordProcessorApp.svelte'),
		viber: () => import('$lib/components/apps/VideoCallApp.svelte'),
		meeting: () => import('$lib/components/apps/VideoCallApp.svelte'),
		taskmanager: () => import('$lib/components/apps/TaskManagerApp.svelte')
	};

	// Icons
	import {
		Folder,
		Globe,
		Mail,
		Grid3X3,
		Download,
		Settings,
		FileText,
		Phone,
		Video,
		Activity
	} from 'lucide-svelte';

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

	// Parse config
	type DesktopConfig = Record<string, unknown> & {
		goal?: string;
		instructions?: string;
		targetAppId?: string;
		initialApps?: (string | { appId: string; minimized?: boolean; maximized?: boolean })[];
		initialPage?: string;
		initialFiles?: ComponentProps<typeof FileExplorerApp>['initialFiles'];
		initialData?: Record<string, string>;
		emails?: ComponentProps<typeof EmailApp>['emails'];
	};
	const config = (lesson.config as DesktopConfig | null) || {};
	const goal = config.goal || '';

	// The machine state (Wi-Fi, volume, brightness…) is shared by the taskbar
	// tray, Quick Settings and the Settings app. Every lesson starts from the
	// same clean machine, whatever the previous lesson toggled.
	osState.reset();

	// Define available apps (components are loaded lazily on demand)
	const appParts = {
		explorer: { icon: Folder },
		browser: { icon: Globe },
		email: { icon: Mail },
		excel: { icon: Grid3X3 },
		installer: { icon: Download },
		settings: { icon: Settings },
		word: { icon: FileText },
		viber: { icon: Phone },
		meeting: { icon: Video },
		taskmanager: { icon: Activity }
	} satisfies Record<DesktopAppId, unknown>;
	const availableApps = DESKTOP_APPS.map((app) => ({ ...app, ...appParts[app.id] }));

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
	const pinnedAppIds = ['explorer', 'browser', 'email', 'settings'];
	const desktopIconApps = availableApps.filter((a) => DESKTOP_ICON_APP_IDS.includes(a.id));

	// State
	// `settingsPage` is per instance: a deep link must be able to say "this
	// window, this page" without touching the lesson config every other app
	// shares (bd-cc7).
	let openApps = $state<
		{
			id: string;
			appId: string;
			minimized: boolean;
			maximized: boolean;
			settingsPage?: string;
		}[]
	>([]);
	let startMenuOpen = $state(false);
	// Only the window in front reacts to keyboard shortcuts.
	const frontmostId = $derived(frontmostWindowId(openApps));

	// The keyboard the learner chose in onboarding: instructions and the apps'
	// own shortcuts follow it, so a Mac learner is never told to press Ctrl.
	const device = $derived((page.data?.user?.preferredDevice ?? null) as LearnerDevice);
	let showTaskView = $state(false);
	let completed = $state(false);

	// «Επαναφορά παραθύρου»: point at the hidden window's taskbar icon until it is back.
	const highlightAppIds = $derived(
		goal === 'restore-app' && !completed
			? openApps.filter((a) => a.minimized && a.appId === config.targetAppId).map((a) => a.appId)
			: []
	);

	const keepAppIds = $derived(
		guideTarget?.startsWith('taskbar-') ? [guideTarget.slice('taskbar-'.length)] : []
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
							openApp(appItem);
						} else {
							openApp(appItem.appId, appItem);
						}
					}
				);
			});
		}
	});

	// Preload the lesson's target app so opening it feels instant.
	$effect(() => {
		if (config.targetAppId && Object.hasOwn(appLoaders, config.targetAppId)) {
			untrack(() => ensureAppLoaded(config.targetAppId as DesktopAppId));
		}
	});

	function openApp(appId: string, initialState?: { minimized?: boolean; maximized?: boolean }) {
		if (Object.hasOwn(appLoaders, appId)) {
			untrack(() => ensureAppLoaded(appId as DesktopAppId));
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
				minimized: !!initialState?.minimized,
				maximized: initialState?.maximized ?? openMaximized
			});
			checkGoal('open-app', { appId });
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
				toast.success('Μπράβο! Ολοκλήρωσες τη δραστηριότητα!');
				clearTimeout(completeTimer);
				completeTimer = setTimeout(() => {
					onComplete(100);
				}, 1500);
			}
		} catch (err) {
			console.error('Error checking goal:', err);
			toast.error('Παρουσιάστηκε σφάλμα κατά τον έλεγχο της δραστηριότητας.');
		}
	}

	function handleAppAction(action: string, data?: Record<string, unknown>) {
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
			<div class="shrink-0">
				<Card class="rounded-lg border-blue-200 bg-blue-50 py-0">
					<div class="flex items-start gap-2 px-3 py-2">
						<Info class="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
						<div class="min-w-0 flex-1 text-sm text-blue-900">
							<InstructionText text={fillShortcutText(config.instructions, device)} />
						</div>
					</div>
				</Card>
			</div>
		{/if}
		<div class="relative min-h-0 w-full flex-1">
			<!-- Desktop Environment -->
			<Desktop
				onBackgroundClick={() => {
					startMenuOpen = false;
				}}
			>
				<DesktopIcons apps={desktopIconApps} onOpen={(id) => openApp(id)} disabled={completed} />

				<!-- Windows -->
				{#each openApps as instance (instance.id)}
					{@const appDef = availableApps.find((a) => a.id === instance.appId)}
					{@const AppComponent = appDef ? loadedApps[appDef.id] : undefined}
					{@const appFailed = appDef ? !!failedApps[appDef.id] : false}
					{#if appDef && AppComponent}
						<Window
							title={appDef.name}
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
									...(instance.appId === 'settings'
										? { initialPage: instance.settingsPage ?? config.initialPage }
										: {})
								}}
								onAction={handleAppAction}
								{device}
								active={instance.id === frontmostId}
								initialFiles={config.initialFiles}
								initialData={config.initialData}
								emails={config.emails}
							/>
						</Window>
					{:else}
						<!-- Loading / fallback window -->
						<Window
							title={appDef?.name || 'App'}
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
										<p class="text-base text-slate-700">Δεν ήταν δυνατή η φόρτωση της εφαρμογής.</p>
										<button
											type="button"
											class="min-h-11 rounded-lg border-2 border-slate-400 bg-white px-4 py-2 text-base font-semibold hover:bg-slate-50 focus-visible:ring-4 focus-visible:ring-blue-300 focus-visible:outline-none"
											onclick={() => appDef && retryApp(appDef.id)}
										>
											Δοκιμάστε ξανά
										</button>
									</div>
								{:else if appDef}
									<p class="text-slate-600" role="status" aria-live="polite">Φόρτωση εφαρμογής…</p>
								{:else}
									<p class="text-slate-400">Η εφαρμογή δεν είναι διαθέσιμη</p>
								{/if}
							</div>
						</Window>
					{/if}
				{/each}

				<!-- Start Menu -->
				<StartMenu
					isOpen={startMenuOpen}
					apps={availableApps}
					onAppClick={openApp}
					onClose={() => (startMenuOpen = false)}
				/>

				<!-- Task View -->
				<TaskView
					isOpen={showTaskView}
					{openApps}
					{availableApps}
					onClose={() => (showTaskView = false)}
					onCloseApp={(instanceId) => closeApp(instanceId)}
					onAppClick={restoreApp}
				/>

				<!-- Taskbar -->
				<Taskbar
					apps={taskbarApps}
					openAppIds={openApps.map((a) => a.appId)}
					{highlightAppIds}
					{keepAppIds}
					onAppClick={(id) => openApp(id)}
					onStartClick={() => {
						startMenuOpen = !startMenuOpen;
						if (startMenuOpen) {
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
