<script lang="ts">
	import Wifi from '@lucide/svelte/icons/wifi';
	import Bluetooth from '@lucide/svelte/icons/bluetooth';
	import Flashlight from '@lucide/svelte/icons/flashlight';
	import Plane from '@lucide/svelte/icons/plane';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Leaf from '@lucide/svelte/icons/leaf';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Settings from '@lucide/svelte/icons/settings';
	import Power from '@lucide/svelte/icons/power';
	import Pencil from '@lucide/svelte/icons/pencil';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { PhoneState } from './phoneState.svelte';
	import PhoneWallpaper from './PhoneWallpaper.svelte';
	import { phoneTime } from './phoneTime';
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Pull-down «Γρήγορες ρυθμίσεις» (Android) / «Κέντρο ελέγχου» (iPhone) — the
	 * tiles the theory lists (esm001-c2-s6). Opened from the status bar in
	 * MobileFrame. Samsung: big clock, connection card, round toggles with their
	 * names, thick brightness bar. Xiaomi: two large connection tiles next to tall
	 * brightness/volume bars. Semantic event: mobile-quick-toggle { tile, on }.
	 *
	 * Tiles write the host-owned phone state, so Wi-Fi switched off here is off
	 * in Settings and gone from the status bar; brightness dims the screen.
	 */
	let {
		coachTile,
		variant = 'android',
		phone = new PhoneState(),
		onToggle,
		onClose
	}: {
		coachTile?: string;
		variant?: MobileVariant;
		phone?: PhoneState;
		onToggle: (tile: string, on: boolean) => void;
		onClose: () => void;
	} = $props();

	const isIos = $derived(variant === 'ios');
	const isSamsung = $derived(variant === 'samsung');
	const isXiaomi = $derived(variant === 'xiaomi');
	const TILES = [
		{
			id: 'wifi',
			label: 'Wi-Fi',
			icon: Wifi,
			on: () => phone.wifiOn,
			sub: () =>
				phone.wifiOn
					? (phone.connectedSsid ?? localize('Ενεργό', 'On'))
					: localize('Κλειστό', 'Off')
		},
		{
			id: 'bluetooth',
			label: 'Bluetooth',
			icon: Bluetooth,
			on: () => phone.bluetoothOn,
			sub: () => (phone.bluetoothOn ? localize('Ενεργό', 'On') : localize('Κλειστό', 'Off'))
		},
		{
			id: 'torch',
			label: localize('Φακός', 'Flashlight'),
			icon: Flashlight,
			on: () => phone.torchOn,
			sub: () => (phone.torchOn ? localize('Αναμμένος', 'On') : localize('Σβηστός', 'Off'))
		},
		{
			id: 'airplane',
			label: localize('Λειτουργία πτήσης', 'Airplane mode'),
			icon: Plane,
			on: () => phone.airplaneMode,
			sub: () => (phone.airplaneMode ? localize('Ενεργή', 'On') : localize('Κλειστή', 'Off'))
		},
		{
			id: 'rotation',
			label: localize('Αυτόματη περιστροφή', 'Auto-rotate'),
			icon: RotateCcw,
			on: () => !phone.rotationLock,
			sub: () => (phone.rotationLock ? localize('Κλειδωμένη', 'Locked') : localize('Ενεργή', 'On'))
		},
		{
			id: 'saver',
			label: localize('Εξοικονόμηση μπαταρίας', 'Battery saver'),
			icon: Leaf,
			on: () => phone.batterySaver,
			sub: () => (phone.batterySaver ? localize('Ενεργή', 'On') : localize('Κλειστή', 'Off'))
		}
	] as const;

	/** The full name is wider than a tile; the spoken name stays whole. */
	const SAVER_SHORT = localize('Εξοικ. μπαταρίας', 'Battery saver');

	function toggle(id: string) {
		const on = phone.toggleTile(id);
		onToggle(id, id === 'rotation' ? !on : on);
	}

	const wifi = TILES[0];
	const bluetooth = TILES[1];
	const smallTiles = TILES.slice(2);
	const now = new Date();
	const clock = phoneTime(now);
	const date = now.toLocaleDateString(localize('el-GR', 'en-US'), {
		weekday: 'long',
		day: 'numeric',
		month: 'long'
	});

	let notice = $state('');
	// The gear opens the real Settings in place of the panel; exploring there is no lesson move.
	let showSettings = $state(false);
	const loadSettings = () => import('./apps/MobileSettingsApp.svelte');
	const focus = 'focus-visible:ring-4 focus-visible:ring-white/80 focus-visible:outline-none';
</script>

{#snippet tallSlider(
	label: string,
	Icon: typeof Sun,
	value: number,
	min: number,
	set: (v: number) => void
)}
	<!-- The fill is the picture; the native range on top keeps drag, keyboard and name. -->
	<label
		class="relative block h-full min-h-36 overflow-hidden rounded-[26px] bg-white/20 focus-within:ring-4 focus-within:ring-white/80"
	>
		<span class="absolute inset-x-0 bottom-0 bg-white" style:height={`${value}%`} aria-hidden="true"
		></span>
		<Icon
			class={cn(
				'pointer-events-none absolute bottom-4 left-1/2 h-6 w-6 -translate-x-1/2',
				value > 18 ? 'text-slate-600' : 'text-white'
			)}
			aria-hidden="true"
		/>
		<input
			type="range"
			{min}
			max="100"
			{value}
			oninput={(e) => set(Number(e.currentTarget.value))}
			aria-label={label}
			aria-orientation="vertical"
			class="absolute inset-0 h-full w-full cursor-pointer opacity-0 [direction:rtl] [writing-mode:vertical-lr]"
		/>
	</label>
{/snippet}

{#snippet wideSlider(accent: string)}
	<label
		class="relative block h-12 shrink-0 overflow-hidden rounded-full bg-white/15 focus-within:ring-4 focus-within:ring-white/80"
	>
		<span
			class={cn('absolute inset-y-0 left-0', accent)}
			style:width={`${phone.brightness}%`}
			aria-hidden="true"
		></span>
		<Sun
			class={cn(
				'pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2',
				phone.brightness > 18 ? 'text-slate-900' : 'text-white'
			)}
			aria-hidden="true"
		/>
		<input
			type="range"
			min="10"
			max="100"
			value={phone.brightness}
			oninput={(e) => (phone.brightness = Number(e.currentTarget.value))}
			aria-label={localize('Φωτεινότητα', 'Brightness')}
			class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
		/>
	</label>
{/snippet}

{#snippet noticeLine()}
	{#if notice}
		<p
			class="rounded-xl bg-black/70 px-3 py-2 text-[15px] leading-snug"
			role="status"
			aria-live="polite"
		>
			{notice}
		</p>
	{/if}
{/snippet}

{#snippet closeButton()}
	<button
		type="button"
		onclick={onClose}
		data-phone-back
		class={cn(
			'flex min-h-11 items-center gap-1 rounded-full bg-white/20 px-6 text-[15px] font-medium active:bg-white/30',
			focus
		)}
	>
		<ChevronUp class="h-4 w-4" aria-hidden="true" />
		{localize('Κλείσιμο', 'Close')}
	</button>
{/snippet}

{#snippet powerButton()}
	<button
		type="button"
		aria-label={localize('Κουμπί λειτουργίας', 'Power button')}
		onclick={() =>
			(notice = localize(
				'Από εδώ σβήνει ή επανεκκινεί το κινητό. Στην εξάσκηση μένει ανοιχτό.',
				'This is where you power off or restart the phone. In the exercise it stays on.'
			))}
		class={cn('flex h-11 w-11 items-center justify-center rounded-full active:bg-white/15', focus)}
	>
		<Power class="h-5 w-5" aria-hidden="true" />
	</button>
{/snippet}

{#snippet settingsButton()}
	<button
		type="button"
		aria-label={localize('Όλες οι ρυθμίσεις', 'All settings')}
		onclick={() => (showSettings = true)}
		class={cn('flex h-11 w-11 items-center justify-center rounded-full active:bg-white/15', focus)}
	>
		<Settings class="h-5 w-5" aria-hidden="true" />
	</button>
{/snippet}

{#snippet editButton()}
	<button
		type="button"
		aria-label={localize('Επεξεργασία πλακιδίων', 'Edit tiles')}
		onclick={() =>
			(notice = localize(
				'Επεξεργασία: αλλάζεις τη σειρά των πλακιδίων. Δεν χρειάζεται στο μάθημα.',
				'Edit: you change the order of the tiles. Not needed in the lesson.'
			))}
		class={cn('flex h-11 w-11 items-center justify-center rounded-full active:bg-white/15', focus)}
	>
		<Pencil class="h-5 w-5" aria-hidden="true" />
	</button>
{/snippet}

<!-- Name on the right of the icon: stock pills, Samsung's connection card, Xiaomi's big tiles. -->
{#snippet namedTile(tile: (typeof TILES)[number], shape: string, onClass: string, iconOn = '')}
	{@const on = tile.on()}
	<button
		type="button"
		role="switch"
		aria-checked={on}
		aria-label={tile.label}
		data-coach={coachTile === tile.id
			? localize('Πατήστε το πλακίδιο του φακού.', 'Tap the flashlight tile.')
			: undefined}
		onclick={() => toggle(tile.id)}
		class={cn(
			'flex items-center gap-3 text-left transition active:brightness-110',
			focus,
			shape,
			on ? onClass : 'bg-white/12 text-white'
		)}
	>
		<span
			class={cn(
				'flex shrink-0 items-center justify-center rounded-full',
				iconOn && 'h-10 w-10',
				iconOn && (on ? iconOn : 'bg-white/15')
			)}
		>
			<tile.icon class="h-5 w-5" aria-hidden="true" />
		</span>
		<span class="min-w-0">
			<span class="line-clamp-2 text-[12.5px] leading-tight font-semibold"
				>{tile.id === 'saver' ? SAVER_SHORT : tile.label}</span
			>
			<span class="block truncate text-[13px] opacity-90">{tile.sub()}</span>
		</span>
	</button>
{/snippet}

<!-- Round toggle with its name underneath (Samsung, Xiaomi). -->
{#snippet roundTile(tile: (typeof TILES)[number], onClass: string)}
	{@const on = tile.on()}
	<button
		type="button"
		role="switch"
		aria-checked={on}
		aria-label={tile.label}
		data-coach={coachTile === tile.id
			? localize('Πατήστε το πλακίδιο του φακού.', 'Tap the flashlight tile.')
			: undefined}
		onclick={() => toggle(tile.id)}
		class={cn('flex min-w-0 flex-col items-center gap-1.5 rounded-2xl py-1', focus)}
	>
		<span
			class={cn(
				'flex h-[52px] w-[52px] items-center justify-center rounded-full transition',
				on ? onClass : 'bg-white/15'
			)}
		>
			<tile.icon class="h-6 w-6" aria-hidden="true" />
		</span>
		<span class="text-center text-[12px] leading-[14px] hyphens-auto" lang="el"
			>{tile.id === 'saver' ? SAVER_SHORT : tile.label}</span
		>
	</button>
{/snippet}

{#snippet iosToggle(
	id: string,
	label: string,
	Icon: typeof Sun,
	on: boolean,
	onClass: string,
	caption = ''
)}
	<button
		type="button"
		role="switch"
		aria-checked={on}
		aria-label={label}
		data-coach={coachTile === id
			? localize('Πατήστε το πλακίδιο του φακού.', 'Tap the flashlight tile.')
			: undefined}
		onclick={() => toggle(id)}
		class={cn(
			'flex items-center justify-center transition active:scale-95',
			focus,
			caption
				? 'h-full gap-1 rounded-[26px] px-1.5 text-left text-[12px] leading-tight font-semibold'
				: 'aspect-square rounded-full',
			on ? onClass : 'bg-white/20'
		)}
	>
		<Icon class="h-6 w-6 shrink-0" aria-hidden="true" />{#if caption}<span class="min-w-0"
				>{caption}</span
			>{/if}
	</button>
{/snippet}

{#if showSettings}
	<div class="absolute inset-0 z-30 bg-white">
		{#await loadSettings() then { default: Settings }}
			<Settings {variant} {phone} onEvent={() => {}} wifiNetworks={['SPITI-WIFI', 'CAFE-WIFI']} />
		{:catch}
			<div class="p-6 pt-20 text-base text-slate-900">
				<p role="status">
					{localize(
						'Οι Ρυθμίσεις δεν άνοιξαν. Γύρισε πίσω και δοκίμασε ξανά.',
						'Settings did not open. Go back and try again.'
					)}
				</p>
				<button
					type="button"
					data-phone-back
					data-coach={coachTile
						? localize('Επιστρέψτε στις γρήγορες ρυθμίσεις.', 'Return to quick settings.')
						: undefined}
					onclick={() => (showSettings = false)}
					class="mt-4 min-h-12 rounded-full bg-slate-200 px-6 font-semibold"
					>{localize('Πίσω', 'Back')}</button
				>
			</div>
		{/await}
	</div>
{:else if isIos}
	<!-- iOS Control Center: translucent modules on the blurred wallpaper -->
	<div
		data-testid="quick-settings"
		data-variant="ios"
		data-chrome="light"
		class="absolute inset-0 isolate z-30 flex flex-col gap-3.5 overflow-y-auto px-5 pt-[calc(var(--sat)+1rem)] pb-[calc(var(--sab)+0.5rem)] text-white"
		role="dialog"
		aria-label={localize('Κέντρο ελέγχου', 'Control Center')}
		tabindex="-1"
	>
		<div class="absolute inset-0 -z-10 overflow-hidden bg-[#1c2140]">
			<div class="absolute -inset-10 blur-2xl brightness-[.55]"><PhoneWallpaper {variant} /></div>
		</div>
		<div class="grid grid-cols-2 gap-3.5">
			<div class="grid aspect-square grid-cols-2 gap-3 rounded-[32px] bg-white/20 p-3.5">
				{@render iosToggle(
					'airplane',
					localize('Λειτουργία πτήσης', 'Airplane mode'),
					Plane,
					phone.airplaneMode,
					'bg-[#ff9500]'
				)}
				<button
					type="button"
					aria-label={localize('Δεδομένα κινητής', 'Mobile data')}
					aria-pressed="true"
					onclick={() =>
						(notice = localize(
							'Δεδομένα κινητής: το ίντερνετ μέσω της κάρτας SIM. Μένει ανοιχτό στο μάθημα.',
							'Mobile data: internet through the SIM card. It stays on in the lesson.'
						))}
					class={cn(
						'flex aspect-square items-center justify-center rounded-full bg-[#34c759]',
						focus
					)}
				>
					<span class="text-sm font-bold" aria-hidden="true">5G</span>
				</button>
				{@render iosToggle('wifi', 'Wi-Fi', Wifi, phone.wifiOn, 'bg-[#0a84ff]')}
				{@render iosToggle('bluetooth', 'Bluetooth', Bluetooth, phone.bluetoothOn, 'bg-[#0a84ff]')}
			</div>
			<div class="grid grid-cols-2 gap-3.5">
				{@render tallSlider(
					localize('Φωτεινότητα', 'Brightness'),
					Sun,
					phone.brightness,
					10,
					(v) => (phone.brightness = v)
				)}
				{@render tallSlider(
					localize('Ένταση ήχου', 'Volume'),
					Volume2,
					phone.volume,
					0,
					(v) => (phone.volume = v)
				)}
			</div>
		</div>
		<div class="grid h-[68px] shrink-0 grid-cols-2 gap-3.5">
			{@render iosToggle(
				'dnd',
				localize('Συγκέντρωση', 'Focus'),
				Moon,
				phone.doNotDisturb,
				'bg-[#5e5ce6]',
				localize('Συγκέντρωση', 'Focus')
			)}
			{@render iosToggle(
				'rotation',
				localize('Αυτόματη περιστροφή', 'Auto-rotate'),
				RotateCcw,
				!phone.rotationLock,
				'bg-[#ff3b30]',
				localize('Αυτόματη περιστροφή', 'Auto-rotate')
			)}
		</div>
		<div class="grid h-[68px] shrink-0 grid-cols-2 gap-3.5">
			{@render iosToggle(
				'torch',
				localize('Φακός', 'Flashlight'),
				Flashlight,
				phone.torchOn,
				'bg-white text-[#0a60d0]',
				localize('Φακός', 'Flashlight')
			)}
			{@render iosToggle(
				'saver',
				localize('Εξοικονόμηση μπαταρίας', 'Battery saver'),
				Leaf,
				phone.batterySaver,
				'bg-[#ffcc00] text-slate-900',
				SAVER_SHORT
			)}
		</div>
		{@render noticeLine()}
		<div class="mt-auto flex justify-center">{@render closeButton()}</div>
	</div>
{:else}
	<div
		data-testid="quick-settings"
		data-variant={variant}
		data-chrome="light"
		class={cn(
			'absolute inset-x-0 top-0 z-30 flex flex-col gap-3 px-4 pt-[calc(var(--sat)+0.5rem)] text-white shadow-2xl',
			isSamsung
				? 'min-h-full bg-[#1b2340] pb-[calc(var(--sab)+0.5rem)]'
				: isXiaomi
					? 'min-h-full bg-[#2a2024] pb-[calc(var(--sab)+0.5rem)]'
					: 'rounded-b-[2rem] bg-[#1a1c1e] pb-4'
		)}
		role="dialog"
		aria-label={localize('Γρήγορες ρυθμίσεις', 'Quick Settings')}
		tabindex="-1"
	>
		{#if isSamsung}
			<div class="flex items-start justify-between px-1">
				<div>
					<p class="text-[34px] leading-none font-semibold tabular-nums">{clock}</p>
					<p class="mt-1 text-[14px] text-white/80 first-letter:uppercase">{date}</p>
				</div>
				<div class="flex">
					{@render editButton()}{@render powerButton()}{@render settingsButton()}
				</div>
			</div>
			<div class="grid grid-cols-2 gap-2.5">
				{#each [wifi, bluetooth] as tile (tile.id)}
					{@render namedTile(
						tile,
						'min-h-[68px] gap-2 rounded-[24px] px-2',
						'bg-white/12',
						'bg-[#4b86ff]'
					)}
				{/each}
			</div>
			<div class="grid grid-cols-4 rounded-[24px] bg-white/12 px-0.5 py-3">
				{#each smallTiles as tile (tile.id)}{@render roundTile(tile, 'bg-[#4b86ff]')}{/each}
			</div>
			{@render wideSlider('bg-[#c9d6ff]')}
			{@render noticeLine()}
			<div class="mt-auto flex justify-center">{@render closeButton()}</div>
		{:else if isXiaomi}
			<div class="flex items-center justify-between px-1">
				<p class="text-[15px] first-letter:uppercase">{date}</p>
				<div class="flex">
					{@render editButton()}{@render powerButton()}{@render settingsButton()}
				</div>
			</div>
			<div class="grid grid-cols-2 gap-3">
				<div class="grid gap-3">
					{#each [wifi, bluetooth] as tile (tile.id)}
						{@render namedTile(tile, 'min-h-[76px] rounded-[22px] px-4', 'bg-[#3482ff]')}
					{/each}
				</div>
				<div class="grid grid-cols-2 gap-3">
					{@render tallSlider(
						localize('Φωτεινότητα', 'Brightness'),
						Sun,
						phone.brightness,
						10,
						(v) => (phone.brightness = v)
					)}
					{@render tallSlider(
						localize('Ένταση ήχου', 'Volume'),
						Volume2,
						phone.volume,
						0,
						(v) => (phone.volume = v)
					)}
				</div>
			</div>
			<div class="grid grid-cols-4 pt-1">
				{#each smallTiles as tile (tile.id)}{@render roundTile(tile, 'bg-[#3482ff]')}{/each}
			</div>
			{@render noticeLine()}
			<div class="mt-auto flex justify-center">{@render closeButton()}</div>
		{:else}
			{@render wideSlider('bg-[#a8c7fa]')}
			<div class="grid grid-cols-2 gap-2">
				{#each TILES as tile (tile.id)}
					{@render namedTile(
						tile,
						'min-h-[64px] gap-2 rounded-[28px] px-2.5',
						'bg-[#a8c7fa] text-[#062e6f]'
					)}
				{/each}
			</div>
			{@render noticeLine()}
			<div class="flex items-center justify-between">
				{@render editButton()}
				{@render closeButton()}
				<div class="flex">{@render powerButton()}{@render settingsButton()}</div>
			</div>
		{/if}
	</div>
{/if}
