<script lang="ts">
	import {
		Wifi,
		Volume2,
		VolumeX,
		Sun,
		Bluetooth,
		Plane,
		Settings,
		Moon,
		Leaf,
		Accessibility,
		ChevronRight,
		ChevronLeft,
		Check,
		Lock
	} from 'lucide-svelte';
	import { osState } from '$lib/osState.svelte';
	import { slide } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import BatteryIcon from './BatteryIcon.svelte';
	import { fitFlyout } from './fitFlyout';

	/**
	 * Windows 11 Quick Settings (the flyout behind the Wi-Fi/sound/battery
	 * tray icons). Every tile changes the shared machine state, and the state is
	 * visible outside the flyout too: the tray icons, the brightness dim and the
	 * night-light tint on the desktop. The Wi-Fi tile has the little arrow that
	 * opens the network list, where picking a network really connects.
	 */
	let {
		isOpen,
		onOpenSettings,
		onAction,
		wifiConfig = {}
	} = $props<{
		isOpen: boolean;
		onClose: () => void;
		onOpenSettings: (page: string) => void;
		/** Semantic events for the lesson host — the same `connect-wifi {ssid}` the Settings app emits. */
		onAction?: (action: string, data?: Record<string, unknown>) => void;
		/** Mirrors the Settings app: these networks ask for a password first. */
		wifiConfig?: { targetSsid?: string; requiredPassword?: string };
	}>();

	// 'tiles' | 'wifi' — the Wi-Fi arrow slides to the network list and back.
	let pane = $state<'tiles' | 'wifi'>('tiles');
	let accessibilityOpen = $state(false);

	// Secured networks (same rule as SettingsApp): a password sheet opens inline.
	const SECURED = ['Home_WiFi', 'OTE_Network'];
	const isSecured = (ssid: string) =>
		SECURED.includes(ssid) || (!!wifiConfig.targetSsid && ssid === wifiConfig.targetSsid);
	let pendingSsid = $state<string | null>(null);
	let password = $state('');
	let passwordError = $state('');

	function pickNetwork(ssid: string) {
		if (!osState.wifiEnabled) return;
		if (osState.connectedNetwork === ssid) return;
		if (isSecured(ssid)) {
			pendingSsid = ssid;
			password = '';
			passwordError = '';
			return;
		}
		connect(ssid);
	}

	function connect(ssid: string) {
		osState.connectWifi(ssid);
		pendingSsid = null;
		onAction?.('connect-wifi', { ssid });
	}

	function submitPassword(e: Event) {
		e.preventDefault();
		if (!pendingSsid) return;
		if (wifiConfig.requiredPassword && password !== wifiConfig.requiredPassword) {
			passwordError = localize(
				'Λάθος κωδικός πρόσβασης. Δοκίμασε ξανά.',
				'Wrong password. Try again.'
			);
			return;
		}
		if (!password.trim()) {
			passwordError = localize('Γράψε τον κωδικό του δικτύου.', 'Enter the network password.');
			return;
		}
		connect(pendingSsid);
	}

	// Soft hyphens let the long Greek words break on a narrow screen.
	const tiles = $derived([
		{
			id: 'wifi',
			label: osState.wifiEnabled
				? (osState.connectedNetwork ?? localize('Διαθέσιμο', 'Available'))
				: 'Wi-Fi',
			name: 'Wi-Fi',
			icon: Wifi,
			on: osState.wifiEnabled,
			toggle: () => osState.toggleWifi(!osState.wifiEnabled),
			more: () => (pane = 'wifi')
		},
		{
			id: 'bluetooth',
			label: 'Bluetooth',
			name: 'Bluetooth',
			icon: Bluetooth,
			on: osState.bluetoothEnabled,
			toggle: () => (osState.bluetoothEnabled = !osState.bluetoothEnabled)
		},
		{
			id: 'airplane',
			label: localize('Λειτουργία πτήσης', 'Airplane mode'),
			name: localize('Λειτουργία πτήσης', 'Airplane mode'),
			icon: Plane,
			on: osState.airplaneMode,
			toggle: () => osState.toggleAirplane(!osState.airplaneMode)
		},
		{
			id: 'saver',
			label: localize('Εξοικονό\u00ADμηση μπαταρίας', 'Battery saver'),
			name: localize('Εξοικονόμηση μπαταρίας', 'Battery saver'),
			icon: Leaf,
			on: osState.batterySaver,
			toggle: () => (osState.batterySaver = !osState.batterySaver)
		},
		{
			id: 'night',
			label: localize('Νυχτερινός φωτισμός', 'Night light'),
			name: localize('Νυχτερινός φωτισμός', 'Night light'),
			icon: Moon,
			on: osState.nightLight,
			toggle: () => (osState.nightLight = !osState.nightLight)
		},
		{
			id: 'access',
			label: localize('Προσβασι\u00ADμότητα', 'Accessibility'),
			name: localize('Προσβασιμότητα', 'Accessibility'),
			icon: Accessibility,
			on: accessibilityOpen,
			expands: true,
			toggle: () => (accessibilityOpen = !accessibilityOpen)
		}
	]);

	const sliders = $derived([
		{
			id: 'brightness',
			label: localize('Φωτεινότητα', 'Brightness'),
			min: 10,
			value: osState.brightness,
			set: (value: number) => osState.setBrightness(value)
		},
		{
			id: 'volume',
			label: localize('Ένταση ήχου', 'Volume'),
			min: 0,
			value: osState.muted ? 0 : osState.volume,
			set: (value: number) => osState.setVolume(value)
		}
	]);

	const tileClass = (on: boolean) =>
		cn(
			'flex h-12 flex-1 items-center justify-center rounded-l-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--win-accent)',
			on
				? 'border-(--win-accent) bg-(--win-accent) text-(--win-on-accent)'
				: 'border-(--win-line) bg-(--win-field) text-(--win-text) hover:bg-(--win-hover)'
		);
</script>

{#if isOpen}
	<!-- stops click from reaching the backdrop -->
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<div
		class="absolute right-2 bottom-14 z-50 w-[25rem] max-w-[calc(100%-1rem)] overflow-y-auto rounded-xl border border-(--win-line) bg-(--win-flyout) p-4 [font-family:Segoe_UI,system-ui,sans-serif] text-(--win-text) shadow-2xl backdrop-blur-xl"
		transition:slide={{ duration: prefersReducedMotion.current ? 0 : 200, axis: 'y' }}
		onclick={(e) => e.stopPropagation()}
		role="dialog"
		aria-label={localize('Γρήγορες ρυθμίσεις', 'Quick settings')}
		tabindex="-1"
		data-testid="quick-settings"
		{@attach fitFlyout}
	>
		{#if pane === 'wifi'}
			<!-- Network list, as behind the Wi-Fi arrow on Windows -->
			<div class="mb-3 flex items-center gap-2">
				<button
					type="button"
					class="flex h-11 w-11 items-center justify-center rounded-md hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
					onclick={() => (pane = 'tiles')}
					aria-label={localize('Πίσω', 'Back')}
				>
					<ChevronLeft class="h-5 w-5" />
				</button>
				<span class="font-semibold">Wi-Fi</span>
				<button
					type="button"
					role="switch"
					aria-checked={osState.wifiEnabled}
					aria-label={localize('Wi-Fi ενεργό', 'Wi-Fi enabled')}
					class={cn(
						'group ml-auto flex h-11 w-14 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none'
					)}
					onclick={() => osState.toggleWifi(!osState.wifiEnabled)}
				>
					<span
						class={cn(
							'relative h-6 w-12 rounded-full border transition-colors',
							osState.wifiEnabled
								? 'border-(--win-accent) bg-(--win-accent)'
								: 'border-(--win-text-2) bg-(--win-field)'
						)}
					>
						<span
							class={cn(
								'absolute top-[3px] h-4 w-4 rounded-full transition-[left]',
								osState.wifiEnabled
									? 'left-[27px] bg-(--win-on-accent)'
									: 'left-[3px] bg-(--win-text-2)'
							)}
						></span>
					</span>
				</button>
			</div>
			{#if osState.wifiEnabled}
				<ul class="space-y-1" aria-label={localize('Διαθέσιμα δίκτυα', 'Available networks')}>
					{#each osState.availableNetworks as ssid (ssid)}
						{@const connected = osState.connectedNetwork === ssid}
						<li>
							<button
								type="button"
								class={cn(
									'flex min-h-12 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-[0.9375rem] transition-colors hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none',
									(connected || pendingSsid === ssid) && 'bg-(--win-hover)'
								)}
								onclick={() => pickNetwork(ssid)}
								aria-label={connected
									? localize(`${ssid} (συνδεδεμένο)`, `${ssid} (connected)`)
									: localize(`Σύνδεση στο δίκτυο ${ssid}`, `Connect to ${ssid}`)}
							>
								<Wifi class="h-5 w-5 shrink-0" />
								<span class="flex-1">
									{ssid}
									<span class="block text-[0.8125rem] text-(--win-text-2)">
										{isSecured(ssid)
											? connected
												? localize('Συνδεδεμένο, ασφαλές', 'Connected, secured')
												: localize('Ασφαλές, με κωδικό', 'Secured, needs a password')
											: connected
												? localize('Συνδεδεμένο, ανοιχτό', 'Connected, open')
												: localize('Ανοιχτό, χωρίς κωδικό', 'Open, no password')}
									</span>
								</span>
								{#if connected}
									<Check class="h-5 w-5 text-(--win-accent)" strokeWidth={2.5} />
								{:else if isSecured(ssid)}
									<Lock class="h-4 w-4 text-(--win-text-2)" />
								{/if}
							</button>
							{#if pendingSsid === ssid}
								<form
									class="mt-1 space-y-2 rounded-md bg-(--win-hover) p-3"
									onsubmit={submitPassword}
								>
									<label class="block text-sm text-(--win-text-2)" for="qs-wifi-password">
										{localize(`Κωδικός δικτύου «${ssid}»`, `Network password for "${ssid}"`)}
									</label>
									<!-- svelte-ignore a11y_autofocus -->
									<input
										id="qs-wifi-password"
										type="password"
										bind:value={password}
										autofocus
										class="w-full rounded-md border border-(--win-line) bg-(--win-field) px-3 py-2 text-base text-(--win-text) outline-none focus:ring-2 focus:ring-(--win-accent)"
									/>
									{#if passwordError}
										<p class="text-sm text-(--win-error)" role="alert">{passwordError}</p>
									{/if}
									<div class="flex justify-end gap-2">
										<button
											type="button"
											class="min-h-11 rounded-md px-4 text-[0.9375rem] hover:bg-(--win-press)"
											onclick={() => (pendingSsid = null)}
										>
											{localize('Άκυρο', 'Cancel')}
										</button>
										<button
											type="submit"
											class="min-h-11 rounded-md bg-(--win-accent) px-4 text-[0.9375rem] font-medium text-(--win-on-accent) hover:bg-(--win-accent-2)"
										>
											{localize('Σύνδεση', 'Connect')}
										</button>
									</div>
								</form>
							{/if}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="rounded-md bg-(--win-hover) p-3 text-sm text-(--win-text-2)">
					{localize(
						'Το Wi-Fi είναι κλειστό. Άνοιξε τον διακόπτη για να δεις τα δίκτυα.',
						'Wi-Fi is off. Turn it on to see available networks.'
					)}
				</p>
			{/if}
			<button
				type="button"
				class="mt-3 min-h-11 w-full rounded-md px-3 py-2 text-left text-[0.9375rem] text-(--win-accent) hover:bg-(--win-hover)"
				onclick={() => onOpenSettings('network')}
			>
				{localize('Περισσότερες ρυθμίσεις Wi-Fi', 'More Wi-Fi settings')}
			</button>
		{:else}
			<!-- Quick Toggles Grid: 3 × 2 like Windows 11 -->
			<div class="mb-3 grid grid-cols-3 gap-x-2 gap-y-3">
				{#each tiles as tile (tile.id)}
					<div class="flex flex-col items-start gap-1.5">
						<div class="flex w-full">
							<button
								type="button"
								role={tile.expands ? undefined : 'switch'}
								aria-checked={tile.expands ? undefined : tile.on}
								aria-expanded={tile.expands ? tile.on : undefined}
								aria-label={tile.name}
								class={cn(tileClass(tile.on && !tile.expands), !tile.more && 'rounded-r-md')}
								onclick={tile.toggle}
							>
								<tile.icon class="h-5 w-5" />
							</button>
							{#if tile.more}
								<button
									type="button"
									class={cn(
										'flex h-12 w-11 items-center justify-center rounded-r-md border border-l-0 transition-colors focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none',
										tile.on
											? 'border-(--win-accent) bg-(--win-accent) text-(--win-on-accent) hover:bg-(--win-accent-2)'
											: 'border-(--win-line) bg-(--win-field) text-(--win-text) hover:bg-(--win-hover)'
									)}
									onclick={tile.more}
									aria-label={localize('Διαθέσιμα δίκτυα Wi-Fi', 'Available Wi-Fi networks')}
									title={localize('Διαθέσιμα δίκτυα', 'Available networks')}
								>
									<ChevronRight class="h-4 w-4" />
								</button>
							{/if}
						</div>
						<span
							class="w-full text-center text-[0.8125rem] leading-tight break-words"
							data-tile-label>{tile.label}</span
						>
					</div>
				{/each}
			</div>

			{#if accessibilityOpen}
				<p class="mb-3 rounded-md bg-(--win-hover) p-3 text-sm text-(--win-text-2)">
					{localize(
						'Μεγεθυντής, Αφηγητής, Υψηλή αντίθεση: ρυθμίζονται στις Ρυθμίσεις → Προσβασιμότητα.',
						'Magnifier, Narrator, High contrast: adjust them in Settings → Accessibility.'
					)}
					<button
						type="button"
						class="block min-h-11 font-medium text-(--win-accent) underline underline-offset-2"
						onclick={() => onOpenSettings('accessibility')}
					>
						{localize('Άνοιγμα', 'Open')}
					</button>
				</p>
			{/if}

			<!-- Sliders: both start at the same line, with the filled part in blue -->
			<div class="space-y-1">
				{#each sliders as slider (slider.id)}
					<div class="flex items-center gap-2">
						{#if slider.id === 'volume'}
							<button
								type="button"
								class="flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
								onclick={() => (osState.muted = !osState.muted)}
								aria-pressed={osState.muted}
								aria-label={localize('Σίγαση', 'Mute')}
								title={osState.muted
									? localize('Κατάργηση σίγασης', 'Unmute')
									: localize('Σίγαση', 'Mute')}
							>
								{#if osState.muted}
									<VolumeX class="h-5 w-5 text-(--win-text-2)" />
								{:else}
									<Volume2 class="h-5 w-5" />
								{/if}
							</button>
						{:else}
							<span class="flex h-11 w-11 shrink-0 items-center justify-center" aria-hidden="true">
								<Sun class="h-5 w-5" />
							</span>
						{/if}
						<input
							type="range"
							min={slider.min}
							max="100"
							value={slider.value}
							oninput={(e) => slider.set(Number(e.currentTarget.value))}
							aria-label={slider.label}
							style:--fill="{((slider.value - slider.min) / (100 - slider.min)) * 100}%"
						/>
						<span class="w-11 shrink-0 text-right text-[0.8125rem] text-(--win-text-2) tabular-nums"
							>{slider.value}%</span
						>
					</div>
				{/each}
			</div>
		{/if}

		<!-- Footer -->
		<div class="mt-3 flex items-center justify-between border-t border-(--win-line) pt-2">
			<div class="flex items-center gap-2 pl-3 text-sm text-(--win-text-2)">
				<BatteryIcon percent={osState.batteryPercent} saver={osState.batterySaver} />
				<span>{osState.batteryPercent}%</span>
			</div>
			<div class="flex items-center gap-1">
				<button
					type="button"
					class="flex h-11 w-11 items-center justify-center rounded-md hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
					onclick={() => onOpenSettings('system')}
					title={localize('Όλες οι ρυθμίσεις', 'All settings')}
					aria-label={localize('Όλες οι ρυθμίσεις', 'All settings')}
				>
					<Settings class="h-5 w-5 text-(--win-text)" />
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	/* Windows slider: a thin track, blue up to the thumb, and a big ringed thumb.
	   The input itself is 44px tall, so the whole row can be grabbed. */
	input[type='range'] {
		--track: linear-gradient(to right, var(--win-accent) var(--fill), var(--win-track) var(--fill));
		width: 100%;
		min-width: 0;
		height: 2.75rem;
		appearance: none;
		background: none;
		cursor: pointer;
		border-radius: 0.375rem;
	}
	input[type='range']:focus-visible {
		outline: 2px solid var(--win-accent);
	}
	input[type='range']::-webkit-slider-runnable-track {
		height: 0.3125rem;
		border-radius: 999px;
		background: var(--track);
	}
	input[type='range']::-moz-range-track {
		height: 0.3125rem;
		border-radius: 999px;
		background: var(--track);
	}
	input[type='range']::-webkit-slider-thumb {
		appearance: none;
		width: 1.5rem;
		height: 1.5rem;
		margin-top: -0.59375rem;
		border: 0.375rem solid var(--win-thumb);
		border-radius: 50%;
		background: var(--win-accent);
		box-shadow: 0 0 0 1px var(--win-line-strong);
	}
	input[type='range']::-moz-range-thumb {
		box-sizing: border-box;
		width: 1.5rem;
		height: 1.5rem;
		border: 0.375rem solid var(--win-thumb);
		border-radius: 50%;
		background: var(--win-accent);
		box-shadow: 0 0 0 1px var(--win-line-strong);
	}
</style>
