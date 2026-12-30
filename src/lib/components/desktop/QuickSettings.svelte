<script lang="ts">
	import {
		Wifi,
		Volume2,
		VolumeX,
		Sun,
		Battery,
		Bluetooth,
		Plane,
		Settings,
		Moon,
		Leaf,
		Accessibility,
		ChevronRight,
		ChevronLeft,
		Check,
		Pencil
	} from 'lucide-svelte';
	import { osState } from '$lib/osState.svelte';
	import { slide } from 'svelte/transition';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';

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
	let pendingSsid = $state<string | null>(null);
	let password = $state('');
	let passwordError = $state('');

	function pickNetwork(ssid: string) {
		if (!osState.wifiEnabled) return;
		if (osState.connectedNetwork === ssid) return;
		if (SECURED.includes(ssid) || (wifiConfig.targetSsid && ssid === wifiConfig.targetSsid)) {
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
			label: localize('Εξοικονόμηση μπαταρίας', 'Battery saver'),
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
			label: localize('Προσβασιμότητα', 'Accessibility'),
			name: localize('Προσβασιμότητα', 'Accessibility'),
			icon: Accessibility,
			on: accessibilityOpen,
			toggle: () => (accessibilityOpen = !accessibilityOpen)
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
		class="absolute right-2 bottom-14 z-50 w-[22rem] max-w-[calc(100%-1rem)] rounded-xl border border-(--win-line) bg-(--win-flyout) p-4 [font-family:Segoe_UI,system-ui,sans-serif] text-(--win-text) shadow-2xl backdrop-blur-xl"
		transition:slide={{ duration: 200, axis: 'y' }}
		onclick={(e) => e.stopPropagation()}
		role="dialog"
		aria-label={localize('Γρήγορες ρυθμίσεις', 'Quick settings')}
		tabindex="-1"
		data-testid="quick-settings"
	>
		{#if pane === 'wifi'}
			<!-- Network list, as behind the Wi-Fi arrow on Windows -->
			<div class="mb-3 flex items-center gap-2">
				<button
					type="button"
					class="flex h-9 w-9 items-center justify-center rounded-md hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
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
						'relative ml-auto h-5 w-10 rounded-full transition-colors',
						osState.wifiEnabled ? 'bg-(--win-accent)' : 'bg-(--win-press)'
					)}
					onclick={() => osState.toggleWifi(!osState.wifiEnabled)}
				>
					<span
						class={cn(
							'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all',
							osState.wifiEnabled ? 'left-5' : 'left-0.5'
						)}
					></span>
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
									'flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none',
									(connected || pendingSsid === ssid) && 'bg-(--win-hover)'
								)}
								onclick={() => pickNetwork(ssid)}
								aria-label={connected
									? localize(`${ssid} (συνδεδεμένο)`, `${ssid} (connected)`)
									: localize(`Σύνδεση στο δίκτυο ${ssid}`, `Connect to ${ssid}`)}
							>
								<Wifi class="h-4 w-4" />
								<span class="flex-1">
									{ssid}
									<span class="block text-xs text-(--win-text-2)">
										{connected
											? localize('Συνδεδεμένο, ασφαλές', 'Connected, secured')
											: localize('Ασφαλές', 'Secured')}
									</span>
								</span>
								{#if connected}<Check class="h-4 w-4 text-(--win-accent)" />{/if}
							</button>
							{#if pendingSsid === ssid}
								<form
									class="mt-1 space-y-2 rounded-md bg-(--win-hover) p-3"
									onsubmit={submitPassword}
								>
									<label class="block text-xs text-(--win-text-2)" for="qs-wifi-password">
										{localize(`Κωδικός δικτύου «${ssid}»`, `Network password for "${ssid}"`)}
									</label>
									<!-- svelte-ignore a11y_autofocus -->
									<input
										id="qs-wifi-password"
										type="password"
										bind:value={password}
										autofocus
										class="w-full rounded-md border border-(--win-line) bg-(--win-field) px-3 py-2 text-sm text-(--win-text) outline-none focus:ring-2 focus:ring-(--win-accent)"
									/>
									{#if passwordError}
										<p class="text-xs text-(--win-error)" role="alert">{passwordError}</p>
									{/if}
									<div class="flex justify-end gap-2">
										<button
											type="button"
											class="rounded-md px-3 py-1.5 text-sm hover:bg-(--win-hover)"
											onclick={() => (pendingSsid = null)}
										>
											{localize('Άκυρο', 'Cancel')}
										</button>
										<button
											type="submit"
											class="rounded-md bg-(--win-accent) px-3 py-1.5 text-sm font-medium text-(--win-on-accent) hover:bg-(--win-accent-2)"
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
				class="mt-3 w-full rounded-md px-3 py-2 text-left text-sm text-(--win-accent) hover:bg-(--win-hover)"
				onclick={() => onOpenSettings('network')}
			>
				{localize('Περισσότερες ρυθμίσεις Wi-Fi', 'More Wi-Fi settings')}
			</button>
		{:else}
			<!-- Quick Toggles Grid: 3 × 2 like Windows 11 -->
			<div class="mb-5 grid grid-cols-3 gap-x-3 gap-y-4">
				{#each tiles as tile (tile.id)}
					<div class="flex flex-col items-start gap-1.5">
						<div class="flex w-full">
							<button
								type="button"
								role="switch"
								aria-checked={tile.on}
								aria-label={tile.name}
								class={cn(tileClass(tile.on), !tile.more && 'rounded-r-md')}
								onclick={tile.toggle}
							>
								<tile.icon class="h-5 w-5" />
							</button>
							{#if tile.more}
								<button
									type="button"
									class={cn(
										'flex h-12 w-8 items-center justify-center rounded-r-md border border-l-0 transition-colors focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none',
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
						<span class="w-full truncate text-xs text-(--win-text)">{tile.label}</span>
					</div>
				{/each}
			</div>

			{#if accessibilityOpen}
				<p class="mb-4 rounded-md bg-(--win-hover) p-3 text-xs text-(--win-text-2)">
					{localize(
						'Μεγεθυντής, Αφηγητής, Υψηλή αντίθεση: ρυθμίζονται στις Ρυθμίσεις → Προσβασιμότητα.',
						'Magnifier, Narrator, High contrast: adjust them in Settings → Accessibility.'
					)}
					<button
						type="button"
						class="ml-1 text-(--win-accent) underline-offset-2 hover:underline"
						onclick={() => onOpenSettings('accessibility')}
					>
						{localize('Άνοιγμα', 'Open')}
					</button>
				</p>
			{/if}

			<!-- Sliders -->
			<div class="space-y-4 px-1">
				<!-- Brightness -->
				<div class="flex items-center gap-3">
					<Sun class="h-5 w-5 shrink-0 text-(--win-text)" aria-hidden="true" />
					<input
						type="range"
						min="10"
						max="100"
						value={osState.brightness}
						oninput={(e) => osState.setBrightness(Number(e.currentTarget.value))}
						aria-label={localize('Φωτεινότητα', 'Brightness')}
						class="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-(--win-press) accent-(--win-accent)"
					/>
					<span class="w-9 text-right text-xs text-(--win-text-2) tabular-nums"
						>{osState.brightness}%</span
					>
				</div>

				<!-- Volume -->
				<div class="flex items-center gap-3">
					<button
						type="button"
						class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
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
							<Volume2 class="h-5 w-5 text-(--win-text)" />
						{/if}
					</button>
					<input
						type="range"
						min="0"
						max="100"
						value={osState.muted ? 0 : osState.volume}
						oninput={(e) => osState.setVolume(Number(e.currentTarget.value))}
						aria-label={localize('Ένταση ήχου', 'Volume')}
						class="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-(--win-press) accent-(--win-accent)"
					/>
					<span class="w-9 text-right text-xs text-(--win-text-2) tabular-nums">
						{osState.muted ? '0%' : `${osState.volume}%`}
					</span>
				</div>
			</div>
		{/if}

		<!-- Footer -->
		<div class="mt-5 flex items-center justify-between border-t border-(--win-line) pt-3">
			<div class="flex items-center gap-2 text-xs text-(--win-text-2)">
				<Battery class="h-4 w-4" />
				<span>{osState.batteryPercent}%</span>
			</div>
			<div class="flex items-center gap-1">
				<span
					class="flex h-8 w-8 items-center justify-center rounded-md text-(--win-text-2)"
					title={localize(
						'Επεξεργασία πλακιδίων (δεν χρειάζεται στο μάθημα)',
						'Edit tiles (not needed for the lesson)'
					)}
					aria-hidden="true"
				>
					<Pencil class="h-4 w-4" />
				</span>
				<button
					type="button"
					class="flex h-8 w-8 items-center justify-center rounded-md hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
					onclick={() => onOpenSettings('system')}
					title={localize('Όλες οι ρυθμίσεις', 'All settings')}
					aria-label={localize('Όλες οι ρυθμίσεις', 'All settings')}
				>
					<Settings class="h-4 w-4 text-(--win-text)" />
				</button>
			</div>
		</div>
	</div>
{/if}
