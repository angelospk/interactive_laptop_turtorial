<script lang="ts">
	import {
		Wifi,
		WifiOff,
		Plane,
		Volume2,
		VolumeX,
		Volume1,
		Battery,
		BatteryCharging,
		BatteryLow,
		LayoutGrid,
		Search,
		ChevronUp,
		Bell,
		Ellipsis
	} from 'lucide-svelte';
	import type { Icon as LucideIcon } from 'lucide-svelte';
	import QuickSettings from './QuickSettings.svelte';
	import CalendarFlyout from './CalendarFlyout.svelte';
	import { osState } from '$lib/osState.svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import AppIcon from './AppIcon.svelte';

	type TaskbarApp = { id: string; name: string; icon: typeof LucideIcon };

	/**
	 * The Windows 11 taskbar: Start, Search and the pinned apps in the centre,
	 * the system tray (hidden icons, Wi-Fi / sound / battery, clock, notification
	 * bell) on the right. The tray icons are not decoration — they read the shared
	 * machine state, so Wi-Fi switched off in Quick Settings shows up here too.
	 */
	let {
		apps = [],
		openAppIds = [],
		activeAppId,
		startOpen = false,
		highlightAppIds = [],
		keepAppIds = [],
		onAppClick,
		onStartClick,
		onOpenSettings,
		onQuickSettingsClick,
		onTaskViewClick,
		onOpenTaskManager,
		onAction,
		wifiConfig
	} = $props<{
		apps: TaskbarApp[];
		openAppIds: string[];
		/** The app in front: its running mark is wide and blue, the others' short and grey. */
		activeAppId?: string;
		/** Start is showing: its button stays pressed. */
		startOpen?: boolean;
		/** Apps the lesson points at, e.g. the minimised window to bring back. */
		highlightAppIds?: string[];
		/** Apps that must stay out of «•••», with no «Πατήστε εδώ» (a guide lights them up itself). */
		keepAppIds?: string[];
		onAppClick: (appId: string) => void;
		onStartClick: () => void;
		onOpenSettings: (page: string) => void;
		onQuickSettingsClick?: () => void;
		onTaskViewClick?: () => void;
		onOpenTaskManager?: () => void;
		/** Semantic events from Quick Settings (e.g. `connect-wifi`), forwarded to the lesson. */
		onAction?: (action: string, data?: Record<string, unknown>) => void;
		wifiConfig?: { targetSsid?: string; requiredPassword?: string };
	}>();

	// Right-click on the taskbar → «Διαχείριση εργασιών», as in Windows 11.
	let menuOpen = $state(false);

	let time = $state(new Date());
	// One flyout at a time, like Windows: opening one closes the others.
	let flyout = $state<null | 'quick' | 'calendar' | 'tray' | 'bell' | 'overflow'>(null);
	const showQuickSettings = $derived(flyout === 'quick');

	// The simulator can be as narrow as a phone. Measure the bar so the apps
	// never slide under the tray: centred while they fit beside it, left-aligned
	// when they do not, and the rest behind «•••» as Windows 11 does.
	let barWidth = $state(0);
	let fixedWidth = $state(0); // Start, Search, Task View
	let trayWidth = $state(0);
	let startWidth = $state(0);
	// 0 before the first measurement (SSR): render the full desktop layout.
	const compact = $derived(barWidth > 0 && barWidth < 600);
	const layout = $derived.by(() => {
		if (!barWidth) return { centred: true, shown: apps, hidden: [] as TaskbarApp[], more: false };
		// Sizes are in rem and «Μεγάλα γράμματα» enlarges them, so take the rem
		// from the Start button (w-9 compact, w-12 otherwise).
		const rem = startWidth ? startWidth / (compact ? 2.25 : 3) : 16;
		const slot = (compact ? 2.375 : 3) * rem; // app button plus the gap before it
		const more = (compact ? 2.375 : 2.5) * rem; // «•••» plus its gap
		const edge = barWidth - 0.5 * rem - trayWidth - 0.5 * rem; // padding, tray, breathing gap
		const width = fixedWidth + apps.length * slot;
		if (0.5 * rem + width <= edge) {
			const centred = barWidth / 2 + width / 2 <= edge;
			return { centred, shown: apps, hidden: [] as TaskbarApp[], more: false };
		}
		// «•••» takes one place. The app the lesson points at always stays: when
		// there is room for only one of them, it wins and the rest stay in Start.
		const fit = Math.floor((edge - 0.5 * rem - fixedWidth - more) / slot);
		// The lesson's own highlight first, then what a guide keeps.
		const target = [
			...apps.filter((a: TaskbarApp) => highlightAppIds.includes(a.id)),
			...apps.filter((a: TaskbarApp) => keepAppIds.includes(a.id))
		];
		const keep = new Set(
			[...target, ...apps]
				.map((a) => a.id)
				.filter((id, i, ids) => ids.indexOf(id) === i)
				.slice(0, Math.max(fit, Math.min(target.length, 1)))
		);
		return {
			centred: false,
			shown: apps.filter((a: TaskbarApp) => keep.has(a.id)),
			hidden: apps.filter((a: TaskbarApp) => !keep.has(a.id)),
			more: fit >= 1 || !target.length
		};
	});

	$effect(() => {
		const timer = setInterval(() => {
			time = new Date();
		}, 60000); // Update every minute
		return () => clearInterval(timer);
	});

	// A wider screen can fit every app again; do not reopen «•••» on narrowing.
	$effect(() => {
		if (flyout === 'overflow' && !layout.more) flyout = null;
	});

	function toggleFlyout(which: NonNullable<typeof flyout>) {
		flyout = flyout === which ? null : which;
		if (which === 'quick' && flyout === 'quick') onQuickSettingsClick?.();
	}

	function closeFlyouts() {
		flyout = null;
	}

	// Escape closes any open flyout, as Start and Task View already do.
	function onWindowKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && flyout) closeFlyouts();
	}

	// «•••» is a menu: focus moves into it, arrows walk it, Escape returns.
	let moreButton = $state<HTMLButtonElement>();
	function placeMenu(menu: HTMLElement) {
		// Never taller than the desktop above the taskbar; long lists scroll.
		const bar = menu.closest<HTMLElement>('[data-taskbar]');
		if (bar) menu.style.maxHeight = `min(16rem, ${bar.offsetTop - 20}px)`;
		menu.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
	}
	function onMenuKeydown(e: KeyboardEvent) {
		const items = [
			...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="menuitem"]')
		];
		const i = items.indexOf(document.activeElement as HTMLElement);
		const next =
			e.key === 'ArrowDown'
				? (i + 1) % items.length
				: e.key === 'ArrowUp'
					? (i - 1 + items.length) % items.length
					: e.key === 'Home'
						? 0
						: e.key === 'End'
							? items.length - 1
							: -1;
		if (next >= 0) {
			e.preventDefault();
			items[next].focus();
		} else if (e.key === 'Escape' || e.key === 'Tab') {
			if (e.key === 'Escape') e.preventDefault();
			closeFlyouts();
			moreButton?.focus();
		}
	}

	// Tray glyphs follow the machine state: that is how a learner sees "the
	// Wi-Fi is off" without opening anything.
	const NetIcon = $derived(osState.airplaneMode ? Plane : osState.wifiEnabled ? Wifi : WifiOff);
	const SoundIcon = $derived(
		osState.muted || osState.volume === 0 ? VolumeX : osState.volume < 50 ? Volume1 : Volume2
	);
	const BatteryIcon = $derived(
		osState.batterySaver ? BatteryCharging : osState.batteryPercent < 20 ? BatteryLow : Battery
	);
	const trayTitle = $derived(
		[
			osState.airplaneMode
				? localize('Λειτουργία πτήσης', 'Airplane mode')
				: osState.wifiEnabled
					? localize(
							`Wi-Fi: ${osState.connectedNetwork ?? 'χωρίς σύνδεση'}`,
							`Wi-Fi: ${osState.connectedNetwork ?? 'offline'}`
						)
					: localize('Wi-Fi: κλειστό', 'Wi-Fi: off'),
			osState.muted
				? localize('Ήχος: σίγαση', 'Sound: muted')
				: localize(`Ήχος: ${osState.volume}%`, `Sound: ${osState.volume}%`),
			localize(`Μπαταρία: ${osState.batteryPercent}%`, `Battery: ${osState.batteryPercent}%`)
		].join(' · ')
	);
	const locale = localize('el-GR', 'en-US');

	const trayButton =
		'flex h-10 items-center gap-1.5 rounded-md px-2 text-(--win-text) transition-colors hover:bg-(--win-hover) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--win-accent)';
</script>

<svelte:window onkeydown={onWindowKeydown} />

<!-- stops click from reaching the backdrop -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	data-testid="taskbar"
	data-guide="taskbar"
	bind:clientWidth={barWidth}
	class="absolute right-0 bottom-0 left-0 z-50 flex h-12 items-center border-t border-(--win-line) bg-(--win-bar) px-2 [font-family:Segoe_UI,system-ui,sans-serif] backdrop-blur-xl"
	onclick={(e) => {
		e.stopPropagation();
		menuOpen = false;
	}}
	oncontextmenu={(e) => {
		if (!onOpenTaskManager) return;
		e.preventDefault();
		menuOpen = true;
	}}
	data-taskbar
>
	{#if menuOpen}
		<div
			role="menu"
			class="absolute bottom-14 left-1/2 w-60 -translate-x-1/2 rounded-lg border border-(--win-line) bg-(--win-flyout) p-1 text-sm text-(--win-text) shadow-xl backdrop-blur-xl"
		>
			<button
				type="button"
				role="menuitem"
				class="w-full rounded px-3 py-2 text-left hover:bg-(--win-hover)"
				onclick={(e) => {
					e.stopPropagation();
					menuOpen = false;
					onOpenTaskManager?.();
				}}
			>
				{localize('Διαχείριση εργασιών', 'Task Manager')}
			</button>
			<div class="my-1 h-px bg-(--win-hover)"></div>
			<button
				type="button"
				role="menuitem"
				class="w-full rounded px-3 py-2 text-left hover:bg-(--win-hover)"
				onclick={(e) => {
					e.stopPropagation();
					menuOpen = false;
					onOpenSettings('system');
				}}
			>
				{localize('Ρυθμίσεις γραμμής εργασιών', 'Taskbar settings')}
			</button>
		</div>
	{/if}

	<!-- Flyouts -->
	<QuickSettings
		isOpen={showQuickSettings}
		{onAction}
		{wifiConfig}
		onClose={closeFlyouts}
		onOpenSettings={(page) => {
			closeFlyouts();
			onOpenSettings(page);
		}}
	/>
	{#if flyout === 'calendar'}
		<CalendarFlyout now={time} />
	{/if}
	{#if flyout === 'tray'}
		<div
			class="absolute right-24 bottom-14 z-50 rounded-lg border border-(--win-line) bg-(--win-flyout) p-3 text-sm text-(--win-text) shadow-xl backdrop-blur-xl"
			role="dialog"
			aria-label={localize('Κρυφά εικονίδια', 'Hidden icons')}
		>
			<p class="mb-2 text-xs text-(--win-text-2)">
				{localize('Κρυφά εικονίδια', 'Hidden icons')}
			</p>
			<div class="flex gap-2">
				<span
					class="flex h-9 w-9 items-center justify-center rounded bg-(--win-hover)"
					title="Antivirus">🛡️</span
				>
				<span
					class="flex h-9 w-9 items-center justify-center rounded bg-(--win-hover)"
					title={localize('Εκτυπωτής', 'Printer')}>🖨️</span
				>
				<span
					class="flex h-9 w-9 items-center justify-center rounded bg-(--win-hover)"
					title="Cloud">☁️</span
				>
			</div>
			<p class="mt-2 max-w-48 text-xs text-(--win-text-2)">
				{localize(
					'Προγράμματα που τρέχουν στο παρασκήνιο. Δεν χρειάζονται σε αυτό το μάθημα.',
					'Apps running in the background. Not needed for this lesson.'
				)}
			</p>
		</div>
	{/if}
	{#if flyout === 'bell'}
		<div
			class="absolute right-2 bottom-14 z-50 w-72 rounded-lg border border-(--win-line) bg-(--win-flyout) p-4 text-sm text-(--win-text) shadow-xl backdrop-blur-xl"
			role="dialog"
			aria-label={localize('Ειδοποιήσεις', 'Notifications')}
		>
			<p class="mb-2 font-semibold">{localize('Ειδοποιήσεις', 'Notifications')}</p>
			<p class="text-(--win-text-2)">
				{localize('Δεν υπάρχουν νέες ειδοποιήσεις.', 'No new notifications.')}
			</p>
		</div>
	{/if}

	<!-- Start & Apps (centered, Win11 style) -->
	<div
		class={cn(
			'flex items-center',
			compact ? 'gap-0.5' : 'gap-1',
			layout.centred && 'absolute left-1/2 -translate-x-1/2'
		)}
	>
		<div
			class={cn('flex items-center', compact ? 'gap-0.5' : 'gap-1')}
			bind:clientWidth={fixedWidth}
		>
			<button
				type="button"
				data-guide="start-button"
				class={cn(
					'flex h-10 items-center justify-center rounded-md transition-colors hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none',
					compact ? 'w-9' : 'w-12',
					startOpen && 'bg-(--win-hover)'
				)}
				aria-expanded={startOpen}
				onclick={() => {
					closeFlyouts();
					onStartClick();
				}}
				title={localize('Έναρξη', 'Start')}
				aria-label={localize('Έναρξη', 'Start')}
				data-start-button
				bind:clientWidth={startWidth}
			>
				<!-- Windows 11 logo: four equal squares -->
				<svg viewBox="0 0 24 24" class="h-6 w-6" aria-hidden="true">
					<rect x="2" y="2" width="9.5" height="9.5" rx="0.5" fill="#0a78d4" />
					<rect x="12.5" y="2" width="9.5" height="9.5" rx="0.5" fill="#0a78d4" />
					<rect x="2" y="12.5" width="9.5" height="9.5" rx="0.5" fill="#0a78d4" />
					<rect x="12.5" y="12.5" width="9.5" height="9.5" rx="0.5" fill="#0a78d4" />
				</svg>
			</button>

			<!-- Search pill: on Windows it opens Start with the search field focused -->
			<button
				type="button"
				data-guide="taskbar-search"
				class={cn(
					'h-10 items-center gap-2 rounded-full border border-(--win-line) bg-(--win-field) pr-4 pl-3 text-sm text-(--win-text-2) transition-colors hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none',
					compact ? 'hidden' : 'flex'
				)}
				onclick={() => {
					closeFlyouts();
					onStartClick();
				}}
				aria-label={localize('Αναζήτηση', 'Search')}
				title={localize('Αναζήτηση', 'Search')}
			>
				<Search class="h-4 w-4 text-(--win-text-2)" />
				<span class="hidden md:inline">{localize('Αναζήτηση', 'Search')}</span>
			</button>

			<!-- Task View Button -->
			{#if onTaskViewClick}
				<button
					type="button"
					data-guide="task-view"
					class={cn(
						'flex h-10 items-center justify-center rounded-md text-(--win-text) transition-colors hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none',
						compact ? 'w-9' : 'w-11'
					)}
					onclick={() => {
						closeFlyouts();
						onTaskViewClick();
					}}
					title={localize('Προβολή Εργασιών', 'Task View')}
					aria-label={localize('Προβολή Εργασιών', 'Task View')}
				>
					<LayoutGrid class="h-5 w-5" />
				</button>
			{/if}
		</div>

		<!-- Taskbar Items -->
		{#each layout.shown as app (app.id)}
			{@const isOpen = openAppIds.includes(app.id)}
			{@const highlighted = highlightAppIds.includes(app.id)}
			<div class="group relative">
				{#if highlighted}
					<div
						class="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-lg bg-amber-400 px-3 py-1 text-sm font-semibold whitespace-nowrap text-slate-900 shadow-lg motion-safe:animate-bounce"
					>
						{localize('Πατήστε εδώ', 'Click here')}
						<span
							class="absolute top-full left-1/2 -translate-x-1/2 border-x-8 border-t-8 border-x-transparent border-t-amber-400"
						></span>
					</div>
				{:else}
					<!-- Hover tooltip with the app name, as Windows shows -->
					<div
						class="pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 rounded border border-(--win-line) bg-(--win-field) px-2 py-1 text-xs whitespace-nowrap text-(--win-text) opacity-0 shadow transition-opacity group-hover:opacity-100"
						aria-hidden="true"
					>
						{app.name}
					</div>
				{/if}
				<button
					type="button"
					data-guide={`taskbar-${app.id}`}
					data-highlight={highlighted ? 'true' : undefined}
					class={cn(
						'flex h-10 items-center justify-center rounded-md transition-all focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none active:scale-95',
						compact ? 'w-9' : 'w-11',
						app.id === activeAppId
							? 'bg-(--win-hover) text-(--win-text) hover:bg-(--win-press)'
							: 'text-(--win-text) hover:bg-(--win-hover)',
						highlighted && 'ring-2 ring-amber-400 motion-safe:animate-pulse'
					)}
					onclick={() => {
						closeFlyouts();
						onAppClick(app.id);
					}}
					title={app.name}
					aria-label={app.name}
				>
					<AppIcon id={app.id} fallback={app.icon} class="h-7 w-7" />
				</button>
				{#if isOpen}
					<!-- Running indicator pill under the icon -->
					<div
						class={cn(
							'pointer-events-none absolute bottom-0 left-1/2 h-[3px] -translate-x-1/2 rounded-full transition-[width] duration-150 motion-reduce:transition-none',
							app.id === activeAppId ? 'w-4 bg-(--win-accent)' : 'w-1.5 bg-(--win-text-2)'
						)}
						data-running={app.id === activeAppId ? 'active' : 'background'}
						aria-hidden="true"
					></div>
				{/if}
			</div>
		{/each}

		{#if layout.more}
			<div class="relative">
				<button
					bind:this={moreButton}
					type="button"
					class={cn(
						'flex h-10 w-9 items-center justify-center rounded-md text-(--win-text) transition-colors hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none',
						flyout === 'overflow' && 'bg-(--win-hover)'
					)}
					onclick={() => toggleFlyout('overflow')}
					aria-label={localize('Εμφάνιση περισσότερων', 'Show more')}
					aria-haspopup="menu"
					aria-expanded={flyout === 'overflow'}
					title={localize('Εμφάνιση περισσότερων', 'Show more')}
				>
					<Ellipsis class="h-5 w-5" />
				</button>
				{#if flyout === 'overflow'}
					<div
						role="menu"
						tabindex="-1"
						aria-label={localize('Περισσότερες εφαρμογές', 'More apps')}
						class="absolute bottom-full left-1/2 mb-3 w-56 -translate-x-1/2 overflow-y-auto rounded-lg border border-(--win-line) bg-(--win-flyout) p-1 text-sm text-(--win-text) shadow-xl backdrop-blur-xl"
						{@attach placeMenu}
						onkeydown={onMenuKeydown}
					>
						{#each layout.hidden as app (app.id)}
							<button
								type="button"
								role="menuitem"
								class="flex w-full items-center gap-3 rounded px-3 py-2 text-left hover:bg-(--win-hover) focus-visible:bg-(--win-hover) focus-visible:outline-none"
								onclick={() => {
									closeFlyouts();
									onAppClick(app.id);
								}}
							>
								<AppIcon id={app.id} fallback={app.icon} class="h-6 w-6 shrink-0" />
								<span class="truncate">{app.name}</span>
							</button>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>

	<!-- System Tray (right-aligned) -->
	<div class="ml-auto flex h-full shrink-0 items-center gap-0.5 py-1" bind:clientWidth={trayWidth}>
		<button
			type="button"
			class={cn(
				trayButton,
				'w-8 justify-center px-0',
				compact ? 'hidden' : 'flex',
				flyout === 'tray' && 'bg-(--win-hover)'
			)}
			onclick={() => toggleFlyout('tray')}
			aria-label={localize('Κρυφά εικονίδια', 'Hidden icons')}
			title={localize('Κρυφά εικονίδια', 'Hidden icons')}
		>
			<ChevronUp class="h-4 w-4" />
		</button>
		<button
			type="button"
			data-guide="quick-settings"
			class={cn(trayButton, compact && 'gap-1 px-1.5', showQuickSettings && 'bg-(--win-hover)')}
			onclick={() => toggleFlyout('quick')}
			aria-label={localize('Γρήγορες ρυθμίσεις', 'Quick settings')}
			title={trayTitle}
			data-tray
			data-wifi={osState.airplaneMode ? 'airplane' : osState.wifiEnabled ? 'on' : 'off'}
			data-muted={osState.muted ? 'true' : 'false'}
		>
			<NetIcon
				class={cn(
					'h-4 w-4',
					!osState.wifiEnabled && !osState.airplaneMode && 'text-(--win-text-2)'
				)}
			/>
			<SoundIcon class={cn('h-4 w-4', osState.muted && 'text-(--win-text-2)')} />
			<BatteryIcon class={cn('h-4 w-4', osState.batterySaver && 'text-(--win-good)')} />
		</button>
		<button
			type="button"
			data-guide="clock"
			class={cn(
				trayButton,
				'flex-col items-end gap-0 text-xs leading-tight',
				flyout === 'calendar' && 'bg-(--win-hover)'
			)}
			onclick={() => toggleFlyout('calendar')}
			aria-label={localize('Ώρα και ημερομηνία', 'Time and date')}
			title={localize('Ώρα και ημερομηνία', 'Time and date')}
		>
			<span class="tabular-nums">
				{time.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
			</span>
			<span class={cn('tabular-nums', compact && 'hidden')}>
				{time.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })}
			</span>
		</button>
		<button
			type="button"
			class={cn(
				trayButton,
				'w-9 justify-center px-0',
				compact && 'hidden',
				flyout === 'bell' && 'bg-(--win-hover)'
			)}
			onclick={() => toggleFlyout('bell')}
			aria-label={localize('Ειδοποιήσεις', 'Notifications')}
			title={localize('Ειδοποιήσεις', 'Notifications')}
		>
			<Bell class="h-4 w-4" />
		</button>
	</div>
</div>
