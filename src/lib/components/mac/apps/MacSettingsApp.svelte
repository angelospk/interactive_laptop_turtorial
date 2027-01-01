<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import Wifi from '@lucide/svelte/icons/wifi';
	import Bluetooth from '@lucide/svelte/icons/bluetooth';
	import Globe from '@lucide/svelte/icons/globe';
	import Bell from '@lucide/svelte/icons/bell';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Settings from '@lucide/svelte/icons/settings';
	import Contrast from '@lucide/svelte/icons/contrast';
	import Accessibility from '@lucide/svelte/icons/accessibility';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Image from '@lucide/svelte/icons/image';
	import Hand from '@lucide/svelte/icons/hand';
	import Check from '@lucide/svelte/icons/check';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { MacState, type MacSize, type MacWallpaper } from '../macState.svelte';
	import { publishMacApp } from '../macShell.svelte';
	import MacSwitch from '../MacSwitch.svelte';

	/**
	 * macOS System Settings: the sidebar of panes on the left, the selected pane
	 * on the right. Accessibility (the pane the lessons use) has the text-size and
	 * pointer-size controls; picking a size emits
	 * `mac-size-changed{setting:'text'|'pointer', size}` — the only lesson event
	 * here. Every pane works on the machine state the whole desktop reads, so a
	 * change shows at once; where a real Mac does more than the exercise, the pane
	 * says so.
	 */
	let {
		coachSetting,
		coachSize,
		onEvent,
		machine = new MacState()
	} = $props<{
		coachSetting?: string;
		coachSize?: string;
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		machine?: MacState;
	}>();

	const SIZES: { id: MacSize; label: string; px: string }[] = [
		{ id: 'small', label: localize('Μικρά', 'Small'), px: 'text-sm' },
		{ id: 'medium', label: localize('Κανονικά', 'Normal'), px: 'text-base' },
		{ id: 'large', label: localize('Μεγάλα', 'Large'), px: 'text-2xl' }
	];

	const POINTER_SIZES: { id: MacSize; label: string; px: number }[] = [
		{ id: 'small', label: localize('Μικρός', 'Small'), px: 20 },
		{ id: 'medium', label: localize('Κανονικός', 'Normal'), px: 28 },
		{ id: 'large', label: localize('Μεγάλος', 'Large'), px: 44 }
	];

	function pick(size: MacSize) {
		machine.textSize = size;
		onEvent('mac-size-changed', { setting: 'text', size });
	}

	function pickPointer(size: MacSize) {
		machine.pointerSize = size;
		onEvent('mac-size-changed', { setting: 'pointer', size });
	}

	const pointerPx = $derived(POINTER_SIZES.find((s) => s.id === machine.pointerSize)?.px ?? 28);

	// Sidebar in the real order (abridged).
	const PANES: { id: string; label: string; Icon: typeof Wifi; tint: string }[] = [
		{ id: 'wifi', label: 'Wi-Fi', Icon: Wifi, tint: 'bg-blue-500' },
		{ id: 'bluetooth', label: 'Bluetooth', Icon: Bluetooth, tint: 'bg-blue-500' },
		{ id: 'network', label: localize('Δίκτυο', 'Network'), Icon: Globe, tint: 'bg-blue-500' },
		{
			id: 'notifications',
			label: localize('Γνωστοποιήσεις', 'Notifications'),
			Icon: Bell,
			tint: 'bg-red-600'
		},
		{
			id: 'sound',
			label: localize('Ήχος', 'Sound'),
			Icon: Volume2,
			tint: 'bg-red-600'
		},
		{ id: 'general', label: localize('Γενικά', 'General'), Icon: Settings, tint: 'bg-neutral-500' },
		{
			id: 'appearance',
			label: localize('Εμφάνιση', 'Appearance'),
			Icon: Contrast,
			tint: 'bg-neutral-800'
		},
		{
			id: 'accessibility',
			label: localize('Προσβασιμότητα', 'Accessibility'),
			Icon: Accessibility,
			tint: 'bg-blue-600'
		},
		{
			id: 'displays',
			label: localize('Οθόνες', 'Displays'),
			Icon: Monitor,
			tint: 'bg-sky-500'
		},
		{
			id: 'wallpaper',
			label: localize('Ταπετσαρία', 'Wallpaper'),
			Icon: Image,
			tint: 'bg-cyan-500'
		},
		{
			id: 'privacy',
			label: localize('Απόρρητο & Ασφάλεια', 'Privacy & Security'),
			Icon: Hand,
			tint: 'bg-blue-600'
		}
	];

	let query = $state('');
	const fold = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
	const visiblePanes = $derived(
		query.trim() ? PANES.filter((p) => fold(p.label).includes(fold(query.trim()))) : PANES
	);
	const current = $derived(PANES.find((p) => p.id === machine.settingsSection) ?? PANES[7]);

	let paneBox: HTMLElement;
	function show(id: string) {
		machine.settingsSection = id;
		sampleNotice = '';
		updateChecked = false;
		paneBox?.scrollTo?.({ top: 0 });
	}

	let sampleNotice = $state('');
	let updateChecked = $state(false);

	const WALLPAPERS: { id: MacWallpaper; label: string; css: string }[] = [
		{
			id: 'hills',
			label: localize('Λόφοι', 'Hills'),
			css: 'linear-gradient(#1f5fae, #f3b58e 45%, #6a4fb0 70%, #1d7fae)'
		},
		{
			id: 'sea',
			label: localize('Θάλασσα', 'Sea'),
			css: 'linear-gradient(#14507f, #bfe3ee 45%, #2476a3 70%, #c9a870)'
		},
		{
			id: 'olive',
			label: localize('Ελαιώνας', 'Olive grove'),
			css: 'linear-gradient(#3f6274, #e9d9a8 45%, #637745 70%, #2a3d26)'
		}
	];

	const PERMISSIONS: { id: 'location' | 'camera' | 'microphone'; label: string; hint: string }[] = [
		{
			id: 'location',
			label: localize('Τοποθεσία', 'Location'),
			hint: localize('Πού βρίσκεσαι', 'Where you are')
		},
		{
			id: 'camera',
			label: localize('Κάμερα', 'Camera'),
			hint: localize('Για βιντεοκλήσεις', 'For video calls')
		},
		{
			id: 'microphone',
			label: localize('Μικρόφωνο', 'Microphone'),
			hint: localize('Για να σε ακούνε', 'So that others hear you')
		}
	];

	publishMacApp({
		get menus() {
			return [
				{
					id: 'view',
					label: localize('Προβολή', 'View'),
					items: PANES.map((p) => ({
						label: p.label,
						checked: current.id === p.id,
						run: () => show(p.id)
					}))
				}
			];
		},
		get help() {
			return localize(
				'Διάλεξε μια κατηγορία. Κάθε αλλαγή ισχύει αμέσως, δεν υπάρχει κουμπί «Αποθήκευση». Για μεγαλύτερα γράμματα: Προσβασιμότητα.',
				'Choose a category. Every change applies at once; there is no “Save” button. For larger text: Accessibility.'
			);
		}
	});

	const row =
		'flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0a60ff]';
	const card = 'rounded-xl border border-black/10 bg-white';
	const hint = 'block text-[13px] leading-snug text-neutral-600';
	const button =
		'min-h-11 shrink-0 rounded-[8px] bg-white px-4 font-medium ring-1 ring-black/25 ring-inset hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none';
	const slider = 'h-11 w-full cursor-pointer accent-[#0a60ff]';
</script>

{#snippet toggle(label: string, on: boolean, set: (on: boolean) => void, text?: string)}
	<div class={row}>
		<span class="min-w-0"
			><span class="block font-medium">{label}</span>{#if text}<span class={hint}>{text}</span
				>{/if}</span
		>
		<MacSwitch {on} {label} onToggle={() => set(!on)} />
	</div>
{/snippet}

<div
	class="@container h-full [font-family:-apple-system,system-ui,sans-serif] text-[14px] text-neutral-900"
	data-testid="mac-settings"
>
	<div class="flex min-h-full flex-col @lg:h-full @lg:min-h-64 @lg:flex-row">
		<!-- Sidebar; in a narrow window the categories are a row on top that slides sideways -->
		<nav
			class="flex shrink-0 flex-col border-b border-black/10 bg-[#ebebee] @lg:w-48 @lg:border-r @lg:border-b-0"
			aria-label={localize('Κατηγορίες ρυθμίσεων', 'Settings categories')}
		>
			<label
				class="mx-2 mb-2 flex h-11 shrink-0 items-center gap-1.5 rounded-md border border-black/10 bg-white px-2 focus-within:ring-2 focus-within:ring-[#0a60ff]"
			>
				<Search class="h-3.5 w-3.5 text-neutral-600" aria-hidden="true" />
				<input
					type="search"
					data-coach={coachSetting &&
					current.id !== 'accessibility' &&
					!visiblePanes.some((p) => p.id === 'accessibility')
						? localize('Καθαρίστε την αναζήτηση.', 'Clear the search.')
						: undefined}
					data-coach-action="type"
					bind:value={query}
					placeholder={localize('Αναζήτηση', 'Search')}
					aria-label={localize('Αναζήτηση ρυθμίσεων', 'Search settings')}
					class="w-full min-w-0 border-0 bg-transparent p-0 text-[14px] outline-none placeholder:text-neutral-600 focus:ring-0"
				/>
			</label>
			<div class="hidden items-center gap-2 px-3 py-2 @lg:flex">
				<span
					class="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-b from-[#a3a3aa] to-[#74747b] font-semibold text-white"
					aria-hidden="true">{localize('Μ', 'S')}</span
				>
				<span class="min-w-0"
					><span class="block truncate font-semibold">{localize('Μαθητής', 'Student')}</span><span
						class="block text-[13px] text-neutral-600"
						>{localize('Λογαριασμός Apple', 'Apple Account')}</span
					></span
				>
			</div>
			<ul
				class="flex min-h-0 flex-1 gap-1 overflow-x-auto px-2 pb-2 @lg:block @lg:space-y-0.5 @lg:overflow-x-hidden @lg:overflow-y-auto"
			>
				{#each visiblePanes as pane (pane.id)}
					<li class="shrink-0">
						<button
							type="button"
							data-guide={`settings-pane-${pane.id}`}
							class={cn(
								'flex min-h-11 w-full items-center gap-2 rounded-[6px] px-2 py-1 text-left hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
								machine.settingsSection === pane.id && 'bg-[#0a60ff] text-white hover:bg-[#0a60ff]'
							)}
							aria-current={machine.settingsSection === pane.id ? 'page' : undefined}
							data-coach={coachSetting &&
							current.id !== 'accessibility' &&
							pane.id === 'accessibility'
								? localize('Ανοίξτε την Προσβασιμότητα.', 'Open Accessibility.')
								: undefined}
							onclick={() => show(pane.id)}
						>
							<span
								class={cn(
									'flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] text-white',
									pane.tint
								)}
								aria-hidden="true"><pane.Icon class="h-3.5 w-3.5" /></span
							>
							<span class="whitespace-nowrap @lg:whitespace-normal">{pane.label}</span>
						</button>
					</li>
				{:else}
					<li class="px-2 py-3 text-[13px] text-neutral-600">
						{localize(`Καμία ρύθμιση για «${query.trim()}».`, `No settings for “${query.trim()}”.`)}
					</li>
				{/each}
			</ul>
		</nav>

		<!-- Pane -->
		<section
			bind:this={paneBox}
			class="min-w-0 flex-1 bg-[#f6f6f6] @lg:min-h-0 @lg:overflow-y-auto"
			aria-labelledby="mac-pane-title"
		>
			<h3 id="mac-pane-title" class="px-4 py-3 text-lg font-bold text-neutral-800">
				{current.label}
			</h3>

			{#if current.id === 'accessibility'}
				<div class="space-y-4 px-4 pb-6">
					<div class="rounded-xl border border-black/10 bg-white">
						<p class="px-4 pt-3 text-[13px] font-semibold text-neutral-600">
							{localize('Οθόνη · Μέγεθος κειμένου', 'Display · Text size')}
						</p>
						<p class="px-4 pb-1 text-[13px] text-neutral-600">
							{localize(
								'Διάλεξε πόσο μεγάλα θα φαίνονται τα γράμματα.',
								'Choose how large the text appears.'
							)}
						</p>
						<fieldset class="divide-y divide-black/5">
							<legend class="sr-only">{localize('Μέγεθος κειμένου', 'Text size')}</legend>
							{#each SIZES as size (size.id)}
								<button
									type="button"
									data-guide={`text-size-${size.id}`}
									class={row}
									aria-pressed={machine.textSize === size.id}
									data-coach={coachSetting === 'text' && size.id === coachSize
										? localize('Επιλέξτε το μέγεθος κειμένου.', 'Choose this text size.')
										: undefined}
									onclick={() => pick(size.id)}
								>
									<span class={cn(size.px, 'font-medium text-neutral-800')}>{size.label}</span>
									{#if machine.textSize === size.id}<Check
											class="h-4 w-4 text-[#0a60ff]"
											aria-hidden="true"
										/>{/if}
								</button>
							{/each}
						</fieldset>
						<p
							class={cn(
								'm-4 rounded-lg bg-neutral-100 p-3 text-neutral-700',
								SIZES.find((s) => s.id === machine.textSize)?.px
							)}
						>
							{localize(
								'Παράδειγμα: Καλημέρα! Έτσι θα φαίνονται τα γράμματα.',
								'Example: Good morning! This is how the text will look.'
							)}
						</p>
					</div>

					<div class="rounded-xl border border-black/10 bg-white">
						<p class="px-4 pt-3 text-[13px] font-semibold text-neutral-600">
							{localize('Δείκτης · Μέγεθος δείκτη (ποντικιού)', 'Pointer · Pointer size')}
						</p>
						<p class="px-4 pb-1 text-[13px] text-neutral-600">
							{localize(
								'Διάλεξε πόσο μεγάλο θα είναι το βελάκι του ποντικιού.',
								'Choose how large the mouse pointer will be.'
							)}
						</p>
						<fieldset class="divide-y divide-black/5">
							<legend class="sr-only">
								{localize('Μέγεθος δείκτη ποντικιού', 'Mouse pointer size')}
							</legend>
							{#each POINTER_SIZES as size (size.id)}
								<button
									type="button"
									class={row}
									aria-pressed={machine.pointerSize === size.id}
									data-coach={coachSetting === 'pointer' && size.id === coachSize
										? localize('Επιλέξτε το μέγεθος δείκτη.', 'Choose this pointer size.')
										: undefined}
									onclick={() => pickPointer(size.id)}
								>
									<span class="flex items-center gap-3 font-medium text-neutral-800">
										<svg
											viewBox="0 0 24 24"
											width={size.px}
											height={size.px}
											aria-hidden="true"
											class="shrink-0"
										>
											<path
												d="M5 3l14 10-6 1 3 6-3 1.5-3-6-5 4z"
												fill="white"
												stroke="black"
												stroke-width="1.5"
												stroke-linejoin="round"
											/>
										</svg>
										{size.label}
									</span>
									{#if machine.pointerSize === size.id}<Check
											class="h-4 w-4 text-[#0a60ff]"
											aria-hidden="true"
										/>{/if}
								</button>
							{/each}
						</fieldset>
						<div class="m-4 flex items-center gap-3 rounded-lg bg-neutral-100 p-3 text-neutral-700">
							<svg
								viewBox="0 0 24 24"
								width={pointerPx}
								height={pointerPx}
								aria-hidden="true"
								class="shrink-0 transition-all"
							>
								<path
									d="M5 3l14 10-6 1 3 6-3 1.5-3-6-5 4z"
									fill="white"
									stroke="black"
									stroke-width="1.5"
									stroke-linejoin="round"
								/>
							</svg>
							<span>
								{localize(
									'Έτσι θα φαίνεται ο δείκτης του ποντικιού.',
									'This is how the mouse pointer will look.'
								)}
							</span>
						</div>
					</div>

					<div class={cn(card, 'divide-y divide-black/5')}>
						<p class="px-4 pt-3 pb-1 text-[13px] font-semibold text-neutral-600">
							{localize('Οθόνη · Πιο ξεκάθαρη εικόνα', 'Display · Clearer picture')}
						</p>
						{@render toggle(
							localize('Αύξηση αντίθεσης', 'Increase contrast'),
							machine.increaseContrast,
							(on) => (machine.increaseContrast = on),
							localize(
								'Σκούρο περίγραμμα γύρω από τα κουμπιά.',
								'A dark outline around the buttons.'
							)
						)}
						{@render toggle(
							localize('Μείωση διαφάνειας', 'Reduce transparency'),
							machine.reduceTransparency,
							(on) => (machine.reduceTransparency = on),
							localize(
								'Η πάνω γραμμή και το Dock γίνονται συμπαγή.',
								'The top bar and the Dock become solid.'
							)
						)}
						{@render toggle(
							localize('Μείωση κίνησης', 'Reduce motion'),
							machine.reduceMotion,
							(on) => (machine.reduceMotion = on),
							localize('Τα εικονίδια δεν κινούνται.', 'The icons do not move.')
						)}
					</div>
				</div>
			{:else if current.id === 'wifi'}
				<div class="space-y-4 px-4 pb-6">
					<div class="rounded-xl border border-black/10 bg-white">
						<div class={row}>
							<span class="font-medium">Wi-Fi</span>
							<MacSwitch
								on={machine.wifiOn}
								label={localize('Wi-Fi ενεργό', 'Wi-Fi on')}
								onToggle={() => machine.setWifi(!machine.wifiOn)}
							/>
						</div>
					</div>
					{#if machine.wifiOn}
						<div class="rounded-xl border border-black/10 bg-white">
							<p class="px-4 pt-3 text-[13px] font-semibold text-neutral-600">
								{localize('Γνωστά δίκτυα', 'Known networks')}
							</p>
							<ul class="divide-y divide-black/5">
								{#each machine.networks as ssid (ssid)}
									{@const on = machine.connectedSsid === ssid}
									<li>
										<button
											type="button"
											class={row}
											onclick={() => machine.connect(ssid)}
											aria-label={on
												? `${ssid} (${localize('συνδεδεμένο', 'connected')})`
												: `${localize('Σύνδεση στο δίκτυο', 'Connect to')} ${ssid}`}
										>
											<span class="flex items-center gap-2"
												><Wifi class="h-4 w-4" aria-hidden="true" />{ssid}</span
											>
											{#if on}<span class="flex items-center gap-1 text-[13px] text-[#0a60ff]"
													><Check class="h-4 w-4" aria-hidden="true" />
													{localize('Συνδεδεμένο', 'Connected')}</span
												>{/if}
										</button>
									</li>
								{/each}
							</ul>
						</div>
					{:else}
						<p class="text-[13px] text-neutral-600">
							{localize(
								'Το Wi-Fi είναι κλειστό. Άνοιξέ το για να δεις τα δίκτυα.',
								'Wi-Fi is off. Turn it on to see the networks.'
							)}
						</p>
					{/if}
				</div>
			{:else if current.id === 'bluetooth'}
				<div class="px-4 pb-6">
					<div class="rounded-xl border border-black/10 bg-white">
						<div class={row}>
							<span
								><span class="block font-medium">Bluetooth</span><span
									class="block text-[13px] text-neutral-600"
									>{machine.bluetoothOn
										? localize('Ενεργό · Ορατό ως «Mac Μαθητή»', 'On · Visible as “Student’s Mac”')
										: localize('Κλειστό', 'Off')}</span
								></span
							>
							<MacSwitch
								on={machine.bluetoothOn}
								label="Bluetooth"
								onToggle={() => (machine.bluetoothOn = !machine.bluetoothOn)}
							/>
						</div>
					</div>
					{#if machine.bluetoothOn}
						<div class={cn(card, 'mt-4')}>
							<p class="px-4 pt-3 text-[13px] font-semibold text-neutral-600">
								{localize('Οι συσκευές μου', 'My devices')}
							</p>
							<div class={row}>
								<span
									><span class="block font-medium"
										>{localize('Ασύρματο ποντίκι', 'Wireless mouse')}</span
									><span class={hint} role="status"
										>{machine.mouseConnected
											? localize('Συνδεδεμένο', 'Connected')
											: localize('Χωρίς σύνδεση', 'Not connected')}</span
									></span
								>
								<button
									type="button"
									class={button}
									onclick={() => (machine.mouseConnected = !machine.mouseConnected)}
									>{machine.mouseConnected
										? localize('Αποσύνδεση', 'Disconnect')
										: localize('Σύνδεση', 'Connect')}</button
								>
							</div>
						</div>
					{/if}
				</div>
			{:else if current.id === 'displays'}
				<div class="px-4 pb-6">
					<label class="block rounded-xl border border-black/10 bg-white px-4 py-3">
						<span class="flex items-center justify-between font-medium"
							><span>{localize('Φωτεινότητα', 'Brightness')}</span><span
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
							class={slider}
						/>
						<span class="mt-1 block text-[13px] text-neutral-600"
							>{localize(
								'Σύρε προς τα αριστερά για πιο σκούρα οθόνη.',
								'Drag to the left for a darker screen.'
							)}</span
						>
					</label>
					<div class={cn(card, 'mt-4')}>
						{@render toggle(
							'Night Shift',
							machine.nightShift,
							(on) => (machine.nightShift = on),
							localize(
								'Πιο ζεστά χρώματα, πιο ξεκούραστα το βράδυ.',
								'Warmer colours, easier on the eyes in the evening.'
							)
						)}
					</div>
				</div>
			{:else if current.id === 'sound'}
				<div class="px-4 pb-6">
					<label class="block rounded-xl border border-black/10 bg-white px-4 py-3">
						<span class="flex items-center justify-between font-medium"
							><span>{localize('Ένταση εξόδου', 'Output volume')}</span><span
								class="text-neutral-600 tabular-nums">{machine.volume}%</span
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
							class={slider}
						/>
					</label>
					<div class={cn(card, 'mt-4')}>
						{@render toggle(
							localize('Σίγαση', 'Mute'),
							machine.muted,
							(on) => (machine.muted = on),
							machine.muted
								? localize(
										'Δεν ακούγεται τίποτα, όσο κι αν είναι η ένταση.',
										'Nothing is heard, whatever the volume.'
									)
								: localize('Κόβει όλους τους ήχους.', 'Turns off all sounds.')
						)}
					</div>
				</div>
			{:else if current.id === 'appearance'}
				<div class="px-4 pb-6">
					<div class="rounded-xl border border-black/10 bg-white p-4">
						<p class="mb-3 font-medium">{localize('Εμφάνιση', 'Appearance')}</p>
						<div
							class="grid grid-cols-2 gap-3"
							role="radiogroup"
							aria-label={localize('Εμφάνιση', 'Appearance')}
						>
							{#each [{ id: 'light', label: localize('Φωτεινή', 'Light'), bg: 'bg-white' }, { id: 'dark', label: localize('Σκοτεινή', 'Dark'), bg: 'bg-neutral-800' }] as opt (opt.id)}
								<button
									type="button"
									role="radio"
									aria-checked={machine.appearance === opt.id}
									class={cn(
										'flex flex-col items-center gap-2 rounded-lg border-2 p-3 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
										machine.appearance === opt.id ? 'border-[#0a60ff]' : 'border-black/10'
									)}
									onclick={() => (machine.appearance = opt.id as 'light' | 'dark')}
								>
									<span
										class={cn('h-12 w-20 rounded-md border border-black/10', opt.bg)}
										aria-hidden="true"
									></span>
									<span class="text-[13px]">{opt.label}</span>
								</button>
							{/each}
						</div>
						<p class="mt-3 text-[13px] text-neutral-600">
							{localize(
								'Εδώ αλλάζει η επιφάνεια εργασίας. Σε πραγματικό Mac σκουραίνουν και τα παράθυρα.',
								'Here the desktop changes. On a real Mac the windows turn dark too.'
							)}
						</p>
					</div>
				</div>
			{:else if current.id === 'network'}
				<div class="px-4 pb-6">
					<div class={cn(card, row)}>
						<span
							><span class="block font-medium">Wi-Fi</span><span class={hint}
								>{machine.connectedSsid
									? `${localize('Συνδεδεμένο:', 'Connected:')} ${machine.connectedSsid}`
									: localize('Χωρίς σύνδεση στο διαδίκτυο', 'Not connected to the internet')}</span
							></span
						>
						<button type="button" class={button} onclick={() => show('wifi')}
							>{localize('Αλλαγή δικτύου…', 'Change network…')}</button
						>
					</div>
				</div>
			{:else if current.id === 'notifications'}
				<div class="space-y-4 px-4 pb-6">
					<div class={card}>
						{@render toggle(
							localize('Μην ενοχλείτε', 'Do Not Disturb'),
							machine.focusOn,
							(on) => {
								machine.focusOn = on;
								sampleNotice = '';
							},
							localize(
								'Οι γνωστοποιήσεις μαζεύονται αθόρυβα και τις βλέπεις όταν θες.',
								'Notifications collect quietly and you see them when you want.'
							)
						)}
					</div>
					<div class={cn(card, 'p-4')}>
						<button
							type="button"
							class={button}
							onclick={() =>
								(sampleNotice = machine.focusOn
									? localize(
											'Ήρθε μήνυμα, αλλά δεν εμφανίστηκε: το «Μην ενοχλείτε» είναι ανοιχτό.',
											'A message arrived but did not appear: “Do Not Disturb” is on.'
										)
									: localize(
											'Mail · Μαρία: Κυριακάτικο τραπέζι. Έτσι μοιάζει μια γνωστοποίηση.',
											'Mail · Maria: Sunday lunch. This is what a notification looks like.'
										))}>{localize('Δείξε μου ένα παράδειγμα', 'Show me an example')}</button
						>
						<p
							class={cn('text-[15px]', sampleNotice && 'mt-3 rounded-xl bg-neutral-100 p-3')}
							role="status"
						>
							{sampleNotice}
						</p>
					</div>
				</div>
			{:else if current.id === 'general'}
				<div class="space-y-4 px-4 pb-6">
					<div class={cn(card, 'divide-y divide-black/5')}>
						<p class={row}>
							<span class="font-medium">{localize('Όνομα', 'Name')}</span>
							<span class="text-neutral-600">{localize('Mac Μαθητή', 'Student’s Mac')}</span>
						</p>
						<p class={row}>
							<span class="font-medium">{localize('Χώρος αποθήκευσης', 'Storage')}</span>
							<span class="text-neutral-600">{localize('Αρκετός ελεύθερος', 'Plenty free')}</span>
						</p>
					</div>
					<div class={card}>
						<div class={cn(row, 'flex-wrap')}>
							<span class="font-medium">{localize('Ενημέρωση λογισμικού', 'Software Update')}</span>
							<button type="button" class={button} onclick={() => (updateChecked = true)}
								>{localize('Έλεγχος τώρα', 'Check now')}</button
							>
						</div>
						<p class={cn('px-4 text-[15px]', updateChecked && 'pb-3')} role="status">
							{updateChecked
								? localize(
										'Το Mac εξάσκησης είναι ενημερωμένο. Σε πραγματικό Mac, οι ενημερώσεις έρχονται από εδώ και όχι από μηνύματα ή ιστοσελίδες.',
										'The practice Mac is up to date. On a real Mac, updates come from here, not from messages or websites.'
									)
								: ''}
						</p>
					</div>
				</div>
			{:else if current.id === 'wallpaper'}
				<div class="px-4 pb-6">
					<div
						class={cn(card, 'grid grid-cols-2 gap-3 p-4 @2xl:grid-cols-3')}
						role="group"
						aria-label={localize('Ταπετσαρία', 'Wallpaper')}
					>
						{#each WALLPAPERS as w (w.id)}
							<button
								type="button"
								aria-pressed={machine.wallpaper === w.id}
								class={cn(
									'flex flex-col items-center gap-2 rounded-lg border-2 p-2 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
									machine.wallpaper === w.id ? 'border-[#0a60ff]' : 'border-black/10'
								)}
								onclick={() => (machine.wallpaper = w.id)}
							>
								<span class="h-14 w-full rounded-md" style:background={w.css} aria-hidden="true"
								></span>
								<span>{w.label}</span>
							</button>
						{/each}
					</div>
					{#if machine.appearance === 'dark'}
						<p class="mt-3 text-[14px] text-neutral-600">
							{localize(
								'Η σκοτεινή εμφάνιση κρύβει την ταπετσαρία. Θα τη δεις με τη φωτεινή.',
								'Dark appearance hides the wallpaper. You will see it with the light one.'
							)}
							<button type="button" class={button} onclick={() => show('appearance')}
								>{localize('Αλλαγή εμφάνισης', 'Change appearance')}</button
							>
						</p>
					{/if}
				</div>
			{:else if current.id === 'privacy'}
				<div class="space-y-3 px-4 pb-6">
					<p class="text-[15px]">
						{localize(
							'Τι επιτρέπεις στο Safari να χρησιμοποιεί; Αν δεν είσαι σίγουρος, άφησέ το κλειστό. Το ανοίγεις όποτε χρειαστεί.',
							'What may Safari use? If you are not sure, leave it off. You can turn it on when you need it.'
						)}
					</p>
					<div class={cn(card, 'divide-y divide-black/5')}>
						{#each PERMISSIONS as p (p.id)}
							{@render toggle(
								p.label,
								machine.safariPermissions[p.id],
								(on) => (machine.safariPermissions[p.id] = on),
								p.hint
							)}
						{/each}
					</div>
				</div>
			{/if}
		</section>
	</div>
</div>
