<script lang="ts">
	import Wifi from '@lucide/svelte/icons/wifi';
	import WifiOff from '@lucide/svelte/icons/wifi-off';
	import Search from '@lucide/svelte/icons/search';
	import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
	import Bluetooth from '@lucide/svelte/icons/bluetooth';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import Radio from '@lucide/svelte/icons/radio';
	import X from '@lucide/svelte/icons/x';
	import Check from '@lucide/svelte/icons/check';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import type { MacState } from './macState.svelte';
	import { MacShell, getMacShell, type MacMenu, type MacMenuItem } from './macShell.svelte';
	import MacSwitch from './MacSwitch.svelte';

	/**
	 * The macOS menu bar (top strip). Left: the Apple menu, the frontmost app's
	 * name menu (its «Τερματισμός» item is the reliable way to fully quit — ⌘Q is
	 * often intercepted by the host browser, codex plan review) and the menus the
	 * front app publishes (see macShell): every command acts on the window in
	 * front, or is grey with the reason under it. In a narrow screen those menus
	 * fold into one «Μενού» button. Right: Wi-Fi, battery, Spotlight, Control
	 * Center and the clock. Wi-Fi and Control Center read and write the lesson's
	 * machine state, so what is toggled here is also what System Settings shows.
	 */
	let {
		coachQuit,
		coachSpotlight,
		coaching,
		activeLabel,
		canQuit = false,
		onQuit,
		onSpotlight,
		onOpenSettings,
		clock,
		machine,
		disabled = false
	} = $props<{
		coachQuit?: boolean;
		coachSpotlight?: boolean;
		coaching?: boolean;
		activeLabel: string;
		canQuit?: boolean;
		onQuit: () => void;
		onSpotlight: () => void;
		/** Apple menu → «Ρυθμίσεις συστήματος…»; undefined when the lesson has no Settings app. */
		onOpenSettings?: () => void;
		/** Fixed clock text; by default the real time, formatted the macOS way. */
		clock?: string;
		machine?: MacState;
		disabled?: boolean;
	}>();

	// Drawn alone (tests, previews) the bar has no desktop around it, so no window to act on.
	const shell = getMacShell() ?? new MacShell();
	$effect.pre(() => {
		shell.machine = machine ?? null;
	});

	/** The open menu: 'apple', 'app', 'all' (the folded menus), 'wifi', 'control' or an app menu id. */
	let open = $state<string | null>(null);
	// Inline answer of the items that have nothing to show on this screen.
	let notice = $state('');
	let bar: HTMLElement;
	let opener: HTMLElement | null = null;

	function closeHint(id: string) {
		return coaching && !coachQuit && !coachSpotlight && open === id
			? localize('Κλείστε το μενού.', 'Close the menu.')
			: undefined;
	}

	function toggle(menu: string, e: MouseEvent) {
		notice = '';
		opener = e.currentTarget as HTMLElement;
		open = open === menu ? null : menu;
	}
	function closeAll() {
		open = null;
	}
	function explain(text: string) {
		notice = text;
		closeAll();
		opener?.focus();
	}
	function quit() {
		closeAll();
		onQuit();
	}
	/** Close first: a command may move the focus to the window it acts on. */
	function run(item: MacMenuItem) {
		closeAll();
		opener?.focus();
		item.run();
	}

	const menus = $derived.by((): MacMenu[] => {
		const win = shell.window;
		const appMenus = shell.app?.menus ?? [];
		const file = appMenus.find((m) => m.id === 'file');
		const noWindow = win
			? undefined
			: localize(
					'Δεν υπάρχει ανοιχτό παράθυρο. Άνοιξε ένα πρόγραμμα από το Dock.',
					'No window is open. Open an app from the Dock.'
				);
		return [
			{
				id: 'file',
				label: localize('Αρχείο', 'File'),
				note: noWindow ?? file?.note,
				items: [
					...(file?.items ?? []),
					{
						label: localize('Κλείσιμο παραθύρου', 'Close Window'),
						shortcut: '⌘W',
						separated: Boolean(file?.items.length),
						disabled: !win,
						run: () => win?.close()
					}
				]
			},
			...appMenus.filter((m) => m.id !== 'file'),
			{
				id: 'window',
				label: localize('Παράθυρο', 'Window'),
				note: noWindow,
				items: [
					{
						label: localize('Ελαχιστοποίηση', 'Minimize'),
						shortcut: '⌘M',
						disabled: !win,
						run: () => win?.minimize()
					},
					{
						label:
							win && shell.zoomed
								? localize('Επαναφορά μεγέθους', 'Restore Size')
								: localize('Ζουμ', 'Zoom'),
						disabled: !win,
						run: () => win?.zoom()
					}
				]
			},
			{
				id: 'help',
				label: localize('Βοήθεια', 'Help'),
				items: [
					{
						label: localize(`Βοήθεια για: ${activeLabel}`, `${activeLabel} Help`),
						run: () =>
							explain(
								shell.app?.help ??
									localize(
										'Άνοιξε ένα πρόγραμμα από το Dock. Τα μενού εδώ πάνω αλλάζουν ανάλογα με το πρόγραμμα.',
										'Open an app from the Dock. The menus up here change with the app.'
									)
							)
					},
					{
						label: localize('Τι σημαίνει το ⌘;', 'What does ⌘ mean?'),
						run: () =>
							explain(
								localize(
									'Το ⌘ είναι το πλήκτρο Command, δίπλα στο κενό. ⌘C σημαίνει: κράτα το ⌘ και πάτησε C. Στην άσκηση, διάλεξε την εντολή από το μενού.',
									'⌘ is the Command key, next to the space bar. ⌘C means: hold ⌘ and press C. In the exercise, choose the command from the menu.'
								)
							)
					}
				]
			}
		];
	});

	// Live clock, macOS style: «Τρί 4 Οκτ 10:09».
	let now = $state(new Date());
	$effect(() => {
		const t = setInterval(() => (now = new Date()), 30000);
		return () => clearInterval(t);
	});
	const dateText = $derived(
		now
			.toLocaleDateString(localize('el-GR', 'en-US'), {
				weekday: 'short',
				day: 'numeric',
				month: 'short'
			})
			.replace(/\./g, '')
	);
	const timeText = $derived(
		now.toLocaleTimeString(localize('el-GR', 'en-US'), {
			hour: '2-digit',
			minute: '2-digit',
			hour12: false
		})
	);

	function onKeydown(e: KeyboardEvent) {
		if (!open) return;
		if (e.key === 'Escape') {
			closeAll();
			opener?.focus();
			return;
		}
		const menu = bar.querySelector('[role="menu"]');
		if (!menu || !bar.contains(document.activeElement)) return;
		if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
			// offsetParent is null for the menus a narrow bar hides.
			const tops = [...bar.querySelectorAll<HTMLElement>('[data-mac-top]')].filter(
				(b) => b.offsetParent
			);
			const at = tops.findIndex((b) => b.getAttribute('aria-expanded') === 'true');
			const step = e.key === 'ArrowRight' ? 1 : tops.length - 1;
			e.preventDefault();
			tops[(at + step) % tops.length]?.click();
			return;
		}
		const items = [...menu.querySelectorAll<HTMLElement>('button:not(:disabled)')];
		const at = items.indexOf(document.activeElement as HTMLElement);
		const next = {
			ArrowDown: (at + 1) % items.length,
			ArrowUp: (Math.max(at, 0) + items.length - 1) % items.length,
			Home: 0,
			End: items.length - 1
		}[e.key];
		if (next === undefined) return;
		e.preventDefault();
		items[next]?.focus();
	}
	const focusFirst = (node: HTMLElement) =>
		node.querySelector<HTMLElement>('button:not(:disabled)')?.focus();

	// The path is fixed when the click starts, so a row that redraws itself still counts as inside.
	function onWindowClick(e: MouseEvent) {
		if (open && !e.composedPath().includes(bar)) closeAll();
	}

	const menuItem =
		'flex min-h-11 w-full items-center justify-between gap-4 rounded-[6px] px-3 py-1.5 text-left text-[15px] hover:bg-[#0a60ff] hover:text-white focus-visible:bg-[#0a60ff] focus-visible:text-white focus-visible:outline-none disabled:cursor-not-allowed disabled:text-neutral-500 disabled:hover:bg-transparent disabled:hover:text-neutral-500';
	const panel =
		'absolute top-11 z-30 max-h-[calc(100cqh-3.5rem)] max-w-[calc(100cqw-1rem)] overflow-y-auto bg-[#f4f4f6]/97 text-neutral-900 shadow-[0_0_0_0.5px_rgba(0,0,0,0.35),0_12px_36px_rgba(0,0,0,0.35)] backdrop-blur-2xl [text-shadow:none]';
	const dropdown = cn(panel, 'left-0 w-max min-w-60 rounded-[8px] p-1.5');
	const note = 'max-w-72 px-3 py-1.5 text-[13px] leading-snug text-neutral-600';
	const barButton =
		'flex h-11 min-w-11 shrink-0 items-center justify-center rounded-[5px] px-1.5 text-[14px] sm:px-2 whitespace-nowrap hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white disabled:opacity-60';
</script>

<svelte:window onkeydown={onKeydown} onclick={onWindowClick} />

{#snippet commands(menu: MacMenu)}
	{#each menu.items as item (item.label)}
		{#if item.separated}<div class="my-1 h-px bg-black/10" role="separator"></div>{/if}
		<button
			type="button"
			role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
			aria-checked={item.checked}
			disabled={item.disabled}
			class={menuItem}
			onclick={() => run(item)}
		>
			<span class="flex items-center gap-2">
				{#if item.checked !== undefined}
					<span class="flex w-4 shrink-0" aria-hidden="true"
						>{#if item.checked}<Check class="h-4 w-4" />{/if}</span
					>
				{/if}
				{item.label}
			</span>
			{#if item.shortcut}
				<span class="shrink-0 text-[13px] opacity-70" aria-hidden="true">{item.shortcut}</span>
			{/if}
		</button>
	{/each}
	{#if menu.note}<p class={note}>{menu.note}</p>{/if}
{/snippet}

<div
	bind:this={bar}
	class="@container absolute inset-x-0 top-0 z-20 flex h-11 items-center justify-between text-sm text-white [text-shadow:0_0_2px_rgba(0,0,0,0.45)] sm:px-1"
	role="group"
	aria-label={localize('Γραμμή μενού', 'Menu bar')}
	data-mac-menubar
>
	<!-- The bar's blur is its own layer: on the bar itself it would switch off the blur of the menus inside. -->
	<div
		class="absolute inset-0 bg-black/30 backdrop-blur-xl"
		data-mac-glass
		aria-hidden="true"
	></div>

	<div class="relative flex min-w-0 items-center">
		<!-- Apple menu -->
		<div class="relative">
			<button
				type="button"
				{disabled}
				data-guide="mac-apple-menu"
				data-mac-top
				class={cn(barButton, open === 'apple' && 'bg-white/25')}
				aria-label={localize('Μενού Apple', 'Apple menu')}
				aria-haspopup="menu"
				aria-expanded={open === 'apple'}
				data-coach={closeHint('apple')}
				onclick={(e) => toggle('apple', e)}
			>
				<!-- Vector apple: the private-use glyph renders blank on Windows/Linux. -->
				<svg viewBox="0 0 24 24" class="h-[18px] w-[18px] fill-current" aria-hidden="true">
					<path
						d="M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.9-.8-3.1-.8-1.6 0-3.1.9-3.9 2.4-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.1.8 1.3 0 2.1-1.2 2.9-2.4.9-1.3 1.3-2.6 1.3-2.7 0 0-2.7-1-2.7-4.1zM14.1 5.8c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"
					/>
				</svg>
			</button>
			{#if open === 'apple'}
				<div
					class={dropdown}
					role="menu"
					aria-label={localize('Μενού Apple', 'Apple menu')}
					{@attach focusFirst}
				>
					{@render commands({
						id: 'apple-top',
						label: '',
						items: [
							{
								label: localize('Σχετικά με αυτό το Mac', 'About This Mac'),
								run: () => (shell.screen = { kind: 'about', app: null })
							},
							{
								label: localize('Ρυθμίσεις συστήματος…', 'System Settings…'),
								separated: true,
								disabled: !onOpenSettings,
								run: () => onOpenSettings?.()
							}
						],
						note: onOpenSettings
							? undefined
							: localize(
									'Οι Ρυθμίσεις δεν περιλαμβάνονται σε αυτή την άσκηση.',
									'Settings are not included in this exercise.'
								)
					})}
					{@render commands({
						id: 'apple-rest',
						label: '',
						items: [
							{
								label: 'App Store…',
								run: () =>
									explain(
										localize(
											'App Store: από εδώ κατεβάζεις προγράμματα. Δεν χρειάζεται σε αυτό το μάθημα.',
											'App Store: from here you download programs. Not needed in this lesson.'
										)
									)
							},
							{
								label: localize('Ύπνος', 'Sleep'),
								separated: true,
								run: () => (shell.screen = { kind: 'sleep' })
							},
							...[
								localize('Επανεκκίνηση…', 'Restart…'),
								localize('Τερματισμός λειτουργίας…', 'Shut Down…')
							].map((label) => ({
								label,
								run: () =>
									explain(
										localize(
											`«${label}»: στην εξάσκηση το Mac δεν σβήνει, για να συνεχίσεις το μάθημα.`,
											`“${label}”: in the exercise the Mac does not turn off, so you can continue the lesson.`
										)
									)
							})),
							{
								label: localize('Κλείδωμα οθόνης', 'Lock Screen'),
								shortcut: '⌃⌘Q',
								separated: true,
								run: () => (shell.screen = { kind: 'lock' })
							}
						]
					})}
				</div>
			{/if}
		</div>

		<!-- App menu (owned by the frontmost app) -->
		<div class="relative min-w-0">
			<button
				type="button"
				{disabled}
				data-coach={coachQuit && open !== 'app'
					? localize(`Ανοίξτε το μενού «${activeLabel}».`, `Open the ${activeLabel} menu.`)
					: closeHint('app')}
				data-guide="mac-app-menu"
				data-mac-top
				class={cn(barButton, 'max-w-full shrink font-bold', open === 'app' && 'bg-white/25')}
				aria-haspopup="menu"
				aria-expanded={open === 'app'}
				onclick={(e) => toggle('app', e)}
			>
				<span class="truncate">{activeLabel}</span>
			</button>
			{#if open === 'app'}
				<div class={dropdown} role="menu" aria-label={activeLabel} {@attach focusFirst}>
					{@render commands({
						id: 'about-app',
						label: '',
						items: [
							{
								label: localize(`Σχετικά με: ${activeLabel}`, `About ${activeLabel}`),
								run: () => (shell.screen = { kind: 'about', app: activeLabel })
							}
						]
					})}
					<div class="my-1 h-px bg-black/10" role="separator"></div>
					<button
						type="button"
						role="menuitem"
						data-coach={coachQuit ? localize('Πατήστε «Τερματισμός».', 'Click Quit.') : undefined}
						data-guide="mac-quit"
						disabled={!canQuit}
						class={menuItem}
						onclick={quit}
					>
						<span>{localize(`Τερματισμός «${activeLabel}»`, `Quit “${activeLabel}”`)}</span>
						<span class="text-[13px] opacity-70" aria-hidden="true">⌘Q</span>
					</button>
					{#if !canQuit}
						<p class={note}>
							{localize(
								'Το Finder τρέχει πάντα, δεν τερματίζεται.',
								'Finder always runs and cannot be quit.'
							)}
						</p>
					{/if}
				</div>
			{/if}
		</div>

		<!-- The front app's own menus. The key holds the app too: a menu kept from the previous
		     app («Αρχείο») stopped opening (Svelte 5.43, covered by MacMenus.svelte.test.ts). -->
		{#each menus as menu (`${shell.appKey}-${menu.id}`)}
			<div class="relative hidden @4xl:block">
				<button
					type="button"
					{disabled}
					data-mac-top
					class={cn(barButton, open === menu.id && 'bg-white/25')}
					aria-haspopup="menu"
					aria-expanded={open === menu.id}
					data-coach={closeHint(menu.id)}
					onclick={(e) => toggle(menu.id, e)}
				>
					{menu.label}
				</button>
				{#if open === menu.id}
					<div class={dropdown} role="menu" aria-label={menu.label} {@attach focusFirst}>
						{@render commands(menu)}
					</div>
				{/if}
			</div>
		{/each}

		<!-- Narrow screen: the same menus behind one button -->
		<div class="@4xl:hidden">
			<button
				type="button"
				{disabled}
				data-mac-top
				class={cn(barButton, 'gap-1', open === 'all' && 'bg-white/25')}
				aria-label={localize('Μενού προγράμματος', 'Menu of the app')}
				aria-haspopup="menu"
				aria-expanded={open === 'all'}
				data-coach={closeHint('all')}
				onclick={(e) => toggle('all', e)}
			>
				<Ellipsis class="h-4 w-4 @max-sm:hidden" aria-hidden="true" />{localize('Μενού', 'Menu')}
			</button>
			{#if open === 'all'}
				<div
					class={dropdown}
					role="menu"
					aria-label={localize('Μενού προγράμματος', 'Menu of the app')}
					{@attach focusFirst}
				>
					{#each menus as menu (menu.id)}
						<div role="group" aria-label={menu.label}>
							<p class="px-3 pt-2 pb-0.5 text-[13px] font-semibold text-neutral-600">
								{menu.label}
							</p>
							{@render commands(menu)}
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</div>

	<div class="relative flex shrink-0 items-center">
		{#if notice}
			<!-- Looks and sits like a macOS notification -->
			<div
				class="absolute top-full right-0 mt-3 mr-1 flex w-80 max-w-[calc(100cqw-1rem)] items-start gap-2 rounded-[14px] bg-[#f4f4f6]/95 py-3 pr-2 pl-4 text-neutral-900 shadow-[0_0_0_0.5px_rgba(0,0,0,0.35),0_12px_36px_rgba(0,0,0,0.35)] backdrop-blur-2xl [text-shadow:none]"
			>
				<p class="flex-1 text-left text-[15px] leading-relaxed" role="status" aria-live="polite">
					{notice}
				</p>
				<button
					type="button"
					aria-label={localize('Κλείσιμο μηνύματος', 'Close message')}
					class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
					onclick={() => (notice = '')}><X class="h-4 w-4" /></button
				>
			</div>
		{/if}

		<!-- Wi-Fi -->
		{#if machine}
			<!-- Control Center has the same switch, so the narrowest bar leaves this out. -->
			<div class="@max-[20rem]:hidden">
				<button
					type="button"
					{disabled}
					class={cn(barButton, 'px-0', open === 'wifi' && 'bg-white/25')}
					aria-label={machine.wifiOn
						? `Wi-Fi: ${machine.connectedSsid ?? localize('χωρίς σύνδεση', 'not connected')}`
						: localize('Wi-Fi: κλειστό', 'Wi-Fi: off')}
					aria-haspopup="dialog"
					aria-expanded={open === 'wifi'}
					data-wifi={machine.wifiOn ? 'on' : 'off'}
					data-coach={closeHint('wifi')}
					onclick={(e) => toggle('wifi', e)}
				>
					{#if machine.wifiOn}<Wifi class="h-4 w-4" />{:else}<WifiOff
							class="h-4 w-4 opacity-70"
						/>{/if}
				</button>
				{#if open === 'wifi'}
					<div
						class={cn(panel, 'right-1 w-72 rounded-[12px] p-2')}
						role="dialog"
						aria-label="Wi-Fi"
						tabindex="-1"
					>
						<div class="flex items-center justify-between px-2 py-1">
							<span class="text-sm font-semibold">Wi-Fi</span>
							<MacSwitch
								on={machine.wifiOn}
								label={localize('Wi-Fi ενεργό', 'Wi-Fi on')}
								onToggle={() => machine.setWifi(!machine.wifiOn)}
							/>
						</div>
						{#if machine.wifiOn}
							<p class="px-2 pt-1 text-[13px] font-semibold text-neutral-600">
								{localize('Γνωστά δίκτυα', 'Known networks')}
							</p>
							{#each machine.networks as ssid (ssid)}
								{@const on = machine.connectedSsid === ssid}
								<button
									type="button"
									class={cn(menuItem, 'justify-start gap-2')}
									onclick={() => machine.connect(ssid)}
									aria-label={on
										? `${ssid} (${localize('συνδεδεμένο', 'connected')})`
										: `${localize('Σύνδεση στο δίκτυο', 'Connect to')} ${ssid}`}
								>
									<span
										class={cn(
											'flex h-5 w-5 items-center justify-center rounded-full',
											on ? 'bg-[#0a60ff] text-white' : 'bg-neutral-200 text-neutral-600'
										)}
									>
										{#if on}<Check class="h-3 w-3" />{:else}<Wifi class="h-3 w-3" />{/if}
									</span>
									{ssid}
								</button>
							{/each}
						{:else}
							<p class="px-2 py-2 text-sm text-neutral-600">
								{localize('Το Wi-Fi είναι κλειστό.', 'Wi-Fi is off.')}
							</p>
						{/if}
					</div>
				{/if}
			</div>
			<span
				class="hidden items-center gap-1 px-1 text-[13px] tabular-nums @xl:flex"
				role="img"
				aria-label={`${localize('Μπαταρία', 'Battery')} ${machine.batteryPercent}%`}
			>
				{machine.batteryPercent}%
				<span
					class="relative inline-block h-[11px] w-[22px] rounded-[3px] border border-white/80"
					aria-hidden="true"
				>
					<span
						class="absolute inset-y-[1px] left-[1px] rounded-[1px] bg-white/90"
						style:width={`${Math.round(machine.batteryPercent * 0.18)}px`}
					></span>
				</span>
			</span>
		{/if}

		<!-- Spotlight -->
		<button
			type="button"
			data-coach={coachSpotlight ? localize('Ανοίξτε το Spotlight.', 'Open Spotlight.') : undefined}
			data-guide="mac-spotlight"
			{disabled}
			aria-label={localize('Spotlight αναζήτηση', 'Spotlight search')}
			title={localize('Spotlight (αναζήτηση)', 'Spotlight (search)')}
			class={barButton}
			onclick={() => {
				closeAll();
				onSpotlight();
			}}
		>
			<Search class="h-4 w-4" />
		</button>

		<!-- Control Center -->
		{#if machine}
			<div>
				<button
					type="button"
					{disabled}
					class={cn(barButton, 'px-0', open === 'control' && 'bg-white/25')}
					aria-label={localize('Κέντρο ελέγχου', 'Control Center')}
					aria-haspopup="dialog"
					aria-expanded={open === 'control'}
					data-coach={closeHint('control')}
					onclick={(e) => toggle('control', e)}
				>
					<SlidersHorizontal class="h-4 w-4" />
				</button>
				{#if open === 'control'}
					<div
						class={cn(panel, 'right-1 w-80 space-y-2 rounded-[16px] bg-[#e6e6ea]/95 p-2.5')}
						role="dialog"
						aria-label={localize('Κέντρο ελέγχου', 'Control Center')}
						tabindex="-1"
						data-testid="mac-control-center"
					>
						<div class="grid gap-2 @sm:grid-cols-[3fr_2fr]">
							<div class="space-y-1 rounded-xl bg-white p-2 shadow-sm">
								{#snippet ccToggle(
									label: string,
									on: boolean,
									Icon: typeof Wifi,
									click: () => void,
									sub?: string
								)}
									<button
										type="button"
										role="switch"
										aria-checked={on}
										aria-label={label}
										class="flex min-h-11 w-full items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
										onclick={click}
									>
										<span
											class={cn(
												'flex h-7 w-7 items-center justify-center rounded-full transition-colors',
												on ? 'bg-[#0a60ff] text-white' : 'bg-neutral-300 text-neutral-600'
											)}
										>
											<Icon class="h-3.5 w-3.5" />
										</span>
										<span class="min-w-0 flex-1">
											<span class="block text-sm font-semibold">{label}</span>
											{#if sub}<span class="block truncate text-[13px] text-neutral-600">{sub}</span
												>{/if}
										</span>
									</button>
								{/snippet}
								{@render ccToggle(
									'Wi-Fi',
									machine.wifiOn,
									Wifi,
									() => machine.setWifi(!machine.wifiOn),
									machine.wifiOn
										? (machine.connectedSsid ?? localize('Χωρίς σύνδεση', 'Not connected'))
										: localize('Κλειστό', 'Off')
								)}
								{@render ccToggle(
									'Bluetooth',
									machine.bluetoothOn,
									Bluetooth,
									() => (machine.bluetoothOn = !machine.bluetoothOn),
									machine.bluetoothOn ? localize('Ενεργό', 'On') : localize('Κλειστό', 'Off')
								)}
								{@render ccToggle(
									'AirDrop',
									machine.airdropOn,
									Radio,
									() => (machine.airdropOn = !machine.airdropOn),
									machine.airdropOn
										? localize('Μόνο επαφές', 'Contacts only')
										: localize('Κλειστό', 'Off')
								)}
							</div>
							<div class="flex flex-col gap-2">
								<button
									type="button"
									role="switch"
									aria-checked={machine.focusOn}
									aria-label={localize('Συγκέντρωση', 'Focus')}
									class="flex min-h-11 flex-1 items-center gap-2 rounded-xl bg-white p-2 text-left shadow-sm hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
									onclick={() => (machine.focusOn = !machine.focusOn)}
								>
									<span
										class={cn(
											'flex h-7 w-7 items-center justify-center rounded-full',
											machine.focusOn
												? 'bg-indigo-500 text-white'
												: 'bg-neutral-300 text-neutral-600'
										)}><Moon class="h-3.5 w-3.5" /></span
									>
									<span class="text-sm font-semibold"
										>{localize('Συγκέντρωση', 'Focus')}<span
											class="block text-[13px] font-normal text-neutral-600"
											>{machine.focusOn
												? localize('Μην ενοχλείτε', 'Do Not Disturb')
												: localize('Κλειστή', 'Off')}</span
										></span
									>
								</button>
								<button
									type="button"
									aria-pressed={machine.appearance === 'dark'}
									aria-label={localize('Σκοτεινή εμφάνιση', 'Dark appearance')}
									class="flex min-h-11 flex-1 items-center gap-2 rounded-xl bg-white p-2 text-left shadow-sm hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
									onclick={() =>
										(machine.appearance = machine.appearance === 'dark' ? 'light' : 'dark')}
								>
									<span
										class={cn(
											'flex h-7 w-7 items-center justify-center rounded-full',
											machine.appearance === 'dark'
												? 'bg-neutral-800 text-white'
												: 'bg-neutral-300 text-neutral-600'
										)}><Sun class="h-3.5 w-3.5" /></span
									>
									<span class="text-sm font-semibold"
										>{localize('Εμφάνιση', 'Appearance')}<span
											class="block text-[13px] font-normal text-neutral-600"
											>{machine.appearance === 'dark'
												? localize('Σκοτεινή', 'Dark')
												: localize('Φωτεινή', 'Light')}</span
										></span
									>
								</button>
							</div>
						</div>
						<label class="block rounded-xl bg-white p-2 shadow-sm">
							<span class="flex items-center justify-between text-sm font-semibold"
								><span>{localize('Οθόνη', 'Display')}</span><span
									class="text-neutral-600 tabular-nums">{machine.brightness}%</span
								></span
							>
							<input
								type="range"
								min="10"
								max="100"
								value={machine.brightness}
								oninput={(e) => (machine.brightness = Number(e.currentTarget.value))}
								aria-label={localize('Φωτεινότητα οθόνης', 'Display brightness')}
								class="h-11 w-full cursor-pointer accent-[#0a60ff]"
							/>
						</label>
						<label class="block rounded-xl bg-white p-2 shadow-sm">
							<span class="flex items-center justify-between text-sm font-semibold"
								><span>{localize('Ήχος', 'Sound')}</span><span class="text-neutral-600 tabular-nums"
									>{machine.muted ? localize('Σίγαση', 'Muted') : `${machine.volume}%`}</span
								></span
							>
							<input
								type="range"
								min="0"
								max="100"
								value={machine.volume}
								oninput={(e) => {
									machine.volume = Number(e.currentTarget.value);
									machine.muted = false;
								}}
								aria-label={localize('Ένταση ήχου', 'Volume')}
								class="h-11 w-full cursor-pointer accent-[#0a60ff]"
							/>
						</label>
					</div>
				{/if}
			</div>
		{/if}

		<!-- The date gives way first, then the time, so that no button has to. -->
		<span class="px-2 text-[14px] whitespace-nowrap tabular-nums @max-[26rem]:hidden">
			<span class="sr-only">{localize('Ώρα', 'Time')}:</span>
			{#if clock}{clock}{:else}<span class="@max-2xl:hidden">{dateText}&nbsp;&nbsp;</span
				>{timeText}{/if}
		</span>
	</div>
</div>
