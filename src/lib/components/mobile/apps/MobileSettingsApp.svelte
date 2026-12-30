<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Wifi from '@lucide/svelte/icons/wifi';
	import Type from '@lucide/svelte/icons/type';
	import Check from '@lucide/svelte/icons/check';
	import Moon from '@lucide/svelte/icons/moon';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import Bluetooth from '@lucide/svelte/icons/bluetooth';
	import Bell from '@lucide/svelte/icons/bell';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Sun from '@lucide/svelte/icons/sun';
	import Search from '@lucide/svelte/icons/search';
	import Lock from '@lucide/svelte/icons/lock';
	import CircleUser from '@lucide/svelte/icons/circle-user';
	import Smartphone from '@lucide/svelte/icons/smartphone';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { PhoneState, type PhoneFontSize } from '../phoneState.svelte';
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Settings mini-app: font size + Wi-Fi + night light + find-device (the
	 * highest-value senior settings per the curricula research), plus the
	 * everyday rows a real Settings app has (Bluetooth, sound, display,
	 * notifications…) so the list looks like the phone in the learner's pocket.
	 * Android: a search bar and a flat list with coloured icons. iPhone: grouped
	 * inset lists under the account card. Samsung: tall centred title and white
	 * cards. Xiaomi: large light title, «Σχετικά με το τηλέφωνο» first. Semantic events (unchanged):
	 *   mobile-font-size-set   { size: 'small'|'medium'|'large' }
	 *   mobile-wifi-connected  { ssid }
	 *   mobile-night-mode-set  { on }
	 *   mobile-find-device-set { on }
	 * Values live in the host-owned phone state so they survive leaving the app.
	 */
	let {
		onEvent,
		wifiNetworks = [],
		variant = 'android',
		phone = new PhoneState()
	}: {
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		wifiNetworks?: string[];
		variant?: MobileVariant;
		phone?: PhoneState;
	} = $props();

	const isIos = $derived(variant === 'ios');
	const isSamsung = $derived(variant === 'samsung');
	const isXiaomi = $derived(variant === 'xiaomi');
	const androidAccent = $derived(
		isSamsung ? 'bg-[#2f6bf0]' : isXiaomi ? 'bg-[#3482ff]' : 'bg-[#0b57d0]'
	);

	type SettingsPage =
		| 'root'
		| 'font'
		| 'wifi'
		| 'night'
		| 'find'
		| 'bluetooth'
		| 'sound'
		| 'display'
		| 'other';
	let page = $state<SettingsPage>('root');
	let otherTitle = $state('');

	const SIZES: { id: PhoneFontSize; label: string; sample: string }[] = [
		{ id: 'small', label: localize('Μικρά', 'Small'), sample: 'text-sm' },
		{ id: 'medium', label: localize('Μεσαία', 'Medium'), sample: 'text-base' },
		{ id: 'large', label: localize('Μεγάλα', 'Large'), sample: 'text-xl' }
	];

	const TITLES: Record<SettingsPage, string> = {
		root: localize('Ρυθμίσεις', 'Settings'),
		font: localize('Μέγεθος γραμμάτων', 'Text size'),
		wifi: 'Wi-Fi',
		night: localize('Νυχτερινή λειτουργία', 'Night mode'),
		find: localize('Εύρεση συσκευής', 'Find device'),
		bluetooth: 'Bluetooth',
		sound: localize('Ήχος και δόνηση', 'Sound & vibration'),
		display: localize('Οθόνη', 'Display'),
		other: ''
	};
	const title = $derived(page === 'other' ? otherTitle : TITLES[page]);

	function setSize(size: PhoneFontSize) {
		phone.fontSize = size;
		onEvent('mobile-font-size-set', { size });
	}

	function connect(ssid: string) {
		phone.connect(ssid);
		onEvent('mobile-wifi-connected', { ssid });
	}

	function toggleNight() {
		phone.nightMode = !phone.nightMode;
		onEvent('mobile-night-mode-set', { on: phone.nightMode });
	}

	function toggleFind() {
		phone.findDevice = !phone.findDevice;
		onEvent('mobile-find-device-set', { on: phone.findDevice });
	}

	function openOther(label: string) {
		otherTitle = label;
		page = 'other';
	}

	// Rows in the order a real phone lists them; `live` rows open a working page.
	const ROWS = $derived([
		{
			id: 'wifi',
			label: 'Wi-Fi',
			icon: Wifi,
			tint: 'bg-blue-500',
			value: phone.wifiOn
				? (phone.connectedSsid ?? localize('Χωρίς σύνδεση', 'Not connected'))
				: localize('Κλειστό', 'Off'),
			go: () => (page = 'wifi')
		},
		{
			id: 'bluetooth',
			label: 'Bluetooth',
			icon: Bluetooth,
			tint: 'bg-blue-600',
			value: phone.bluetoothOn ? localize('Ενεργό', 'On') : localize('Κλειστό', 'Off'),
			go: () => (page = 'bluetooth')
		},
		{
			id: 'sound',
			label: localize('Ήχος και δόνηση', 'Sound & vibration'),
			icon: Volume2,
			tint: 'bg-rose-500',
			value: `${phone.volume}%`,
			go: () => (page = 'sound')
		},
		{
			id: 'display',
			label: localize('Οθόνη', 'Display'),
			icon: Sun,
			tint: 'bg-sky-500',
			value: `${phone.brightness}%`,
			go: () => (page = 'display')
		},
		{
			id: 'font',
			label: localize('Μέγεθος γραμμάτων', 'Text size'),
			icon: Type,
			tint: 'bg-indigo-500',
			value: SIZES.find((s) => s.id === phone.fontSize)?.label ?? '',
			go: () => (page = 'font')
		},
		{
			id: 'night',
			label: localize('Νυχτερινή λειτουργία', 'Night mode'),
			icon: Moon,
			tint: 'bg-violet-600',
			value: phone.nightMode ? localize('Ανοιχτή', 'On') : localize('Κλειστή', 'Off'),
			go: () => (page = 'night')
		},
		{
			id: 'find',
			label: localize('Εύρεση συσκευής', 'Find device'),
			icon: MapPin,
			tint: 'bg-emerald-600',
			value: phone.findDevice ? localize('Ενεργή', 'On') : localize('Ανενεργή', 'Off'),
			go: () => (page = 'find')
		},
		{
			id: 'notifications',
			label: localize('Ειδοποιήσεις', 'Notifications'),
			icon: Bell,
			tint: 'bg-red-500',
			value: '',
			go: () => openOther(localize('Ειδοποιήσεις', 'Notifications'))
		},
		{
			id: 'security',
			label: localize('Ασφάλεια και απόρρητο', 'Security & privacy'),
			icon: Lock,
			tint: 'bg-slate-600',
			value: '',
			go: () => openOther(localize('Ασφάλεια και απόρρητο', 'Security & privacy'))
		}
	]);

	let query = $state('');
	const fold = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
	const visibleRows = $derived(
		query.trim() ? ROWS.filter((r) => fold(r.label).includes(fold(query.trim()))) : ROWS
	);

	// Each phone groups its settings differently; a search shows one flat list.
	const GROUPS: Record<MobileVariant, string[][]> = {
		ios: [
			['wifi', 'bluetooth'],
			['display', 'font', 'night'],
			['notifications', 'sound', 'security', 'find']
		],
		samsung: [
			['wifi', 'bluetooth'],
			['sound', 'notifications'],
			['display', 'font', 'night'],
			['security', 'find']
		],
		xiaomi: [
			['wifi', 'bluetooth'],
			['display', 'font', 'night', 'sound', 'notifications'],
			['security', 'find']
		],
		android: [
			[
				'wifi',
				'bluetooth',
				'sound',
				'display',
				'font',
				'night',
				'find',
				'notifications',
				'security'
			]
		]
	};
	const groups = $derived(
		query.trim()
			? [visibleRows]
			: GROUPS[variant].map((ids) => ids.flatMap((id) => ROWS.filter((r) => r.id === id)))
	);
	const topCard = $derived(
		isXiaomi
			? {
					label: localize('Σχετικά με το τηλέφωνο', 'About phone'),
					sub: localize('Μοντέλο, χώρος, έκδοση', 'Model, storage, version')
				}
			: {
					label: isIos
						? localize('Λογαριασμός Apple', 'Apple Account')
						: isSamsung
							? localize('Λογαριασμός Samsung', 'Samsung Account')
							: localize('Λογαριασμός Google', 'Google Account'),
					sub: localize('Αντίγραφα και συγχρονισμός', 'Backup & sync')
				}
	);

	// The chosen letter size is visible here too, not only in the sample.
	const labelSize = $derived(
		phone.fontSize === 'large' ? 'text-xl' : phone.fontSize === 'small' ? 'text-sm' : 'text-base'
	);
	const pageBg = $derived(isIos ? 'bg-[#f2f2f7]' : isXiaomi ? 'bg-[#f5f5f7]' : 'bg-[#f4f5f9]');
	/** The white card every group and sub-page sits on. */
	const card = $derived(
		cn(
			'overflow-hidden bg-white',
			isIos
				? 'mx-4 rounded-[14px]'
				: isSamsung
					? 'mx-3 rounded-[26px]'
					: isXiaomi
						? 'mx-3 rounded-[18px]'
						: 'mx-3 rounded-[22px]'
		)
	);
	const rowClass =
		'flex min-h-[54px] w-full items-center gap-3 px-4 py-2.5 text-left transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none focus-visible:ring-inset active:bg-slate-100';
	const switchClass = (on: boolean) =>
		cn(
			'relative h-8 w-14 shrink-0 rounded-full transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none',
			on ? (isIos ? 'bg-[#34c759]' : androidAccent) : 'bg-slate-300'
		);
	const knob = (on: boolean) =>
		cn(
			'absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all',
			on ? 'left-7' : 'left-1'
		);
</script>

{#snippet searchField()}
	<label
		class={cn(
			'my-2 flex h-11 shrink-0 items-center gap-2 px-4',
			isIos ? 'mx-4 rounded-xl bg-[#e3e3e8]' : 'mx-3 rounded-full bg-[#e6e9f1]'
		)}
	>
		<Search class="h-4 w-4 text-slate-600" aria-hidden="true" />
		<input
			type="search"
			bind:value={query}
			placeholder={localize('Αναζήτηση ρυθμίσεων', 'Search settings')}
			aria-label={localize('Αναζήτηση ρυθμίσεων', 'Search settings')}
			class="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-600"
		/>
	</label>
{/snippet}

<div
	data-testid="mobile-settings-app"
	data-variant={variant}
	class={cn('flex h-full flex-col pt-[var(--sat)] pb-[var(--sab)]', pageBg)}
>
	{#if page === 'root'}
		<div class="min-h-0 flex-1 space-y-3 overflow-y-auto pb-3">
			<h2
				class={cn(
					'text-slate-900',
					isIos
						? 'px-4 pt-3 text-[32px] leading-tight font-bold'
						: isSamsung
							? 'pt-9 pb-7 text-center text-[30px] font-medium'
							: isXiaomi
								? 'px-5 pt-6 text-[32px] leading-tight font-light'
								: 'px-4 pt-5 text-[28px] leading-tight'
				)}
			>
				{localize('Ρυθμίσεις', 'Settings')}
			</h2>
			{@render searchField()}
			{#if !query.trim()}
				<button
					type="button"
					onclick={() => openOther(topCard.label)}
					class={cn(rowClass, card, 'min-h-[72px] w-auto self-stretch')}
					style="width: calc(100% - {isIos ? '2rem' : '1.5rem'})"
				>
					{#if isXiaomi}
						<Smartphone class="h-9 w-9 text-[#3482ff]" strokeWidth={1.4} aria-hidden="true" />
					{:else}
						<CircleUser class="h-12 w-12 text-slate-400" strokeWidth={1.2} aria-hidden="true" />
					{/if}
					<span class="flex-1">
						<span class="block text-[17px] font-semibold text-slate-900">{topCard.label}</span>
						<span class="block text-[13px] text-slate-600">{topCard.sub}</span>
					</span>
					<ChevronRight class="h-5 w-5 text-slate-400" aria-hidden="true" />
				</button>
			{/if}
			{#each groups as rows, g (g)}
				<ul class={card}>
					{#each rows as r (r.id)}
						<li class="border-t border-slate-200/80 first:border-t-0">
							<button type="button" onclick={r.go} class={rowClass}>
								<span
									class={cn(
										'flex h-8 w-8 shrink-0 items-center justify-center text-white',
										r.tint,
										isIos ? 'rounded-[8px]' : isXiaomi ? 'rounded-[10px]' : 'rounded-full'
									)}
								>
									<r.icon class="h-[18px] w-[18px]" aria-hidden="true" />
								</span>
								<span class={cn('min-w-0 flex-1 leading-tight text-slate-900', labelSize)}
									>{r.label}</span
								>
								{#if r.value}<span class="max-w-[42%] shrink-0 truncate text-[14px] text-slate-600"
										>{r.value}</span
									>{/if}
								{#if !isSamsung}
									<ChevronRight class="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
								{/if}
							</button>
						</li>
					{:else}
						<li class="px-4 py-6 text-center text-base text-slate-600">
							{localize(
								`Καμία ρύθμιση για «${query.trim()}».`,
								`No settings for “${query.trim()}”.`
							)}
						</li>
					{/each}
				</ul>
			{/each}
		</div>
	{:else}
		<header class="flex min-h-12 shrink-0 items-center px-1 text-slate-900">
			<button
				type="button"
				onclick={() => (page = 'root')}
				aria-label={localize('Πίσω στις Ρυθμίσεις', 'Back to Settings')}
				data-phone-back
				class={cn(
					'flex h-11 min-w-11 items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-black/5',
					isIos && 'text-[#007aff]'
				)}
			>
				<ChevronLeft class="h-6 w-6" aria-hidden="true" />
			</button>
			<h2
				class={cn(
					'min-w-0 flex-1',
					isIos ? 'pr-11 text-center text-[17px] font-semibold' : 'text-[20px] font-medium'
				)}
			>
				{title}
			</h2>
		</header>
		<div class="min-h-0 flex-1 overflow-y-auto pb-3">{@render subPage()}</div>
	{/if}
</div>

{#snippet subPage()}
	{#if page === 'font'}
		<div class={cn(card, 'mt-2 space-y-2 p-4')}>
			<p
				class={cn(
					'rounded-lg bg-slate-100 p-3 text-slate-700',
					SIZES.find((s) => s.id === phone.fontSize)?.sample
				)}
			>
				{localize('Έτσι θα φαίνονται τα γράμματα.', 'This is how the text will look.')}
			</p>
			{#each SIZES as size (size.id)}
				<button
					type="button"
					onclick={() => setSize(size.id)}
					aria-pressed={phone.fontSize === size.id}
					class={cn(
						'flex min-h-[52px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none',
						phone.fontSize === size.id
							? 'border-blue-600 bg-blue-50 text-blue-800'
							: 'border-slate-200 bg-white text-slate-900'
					)}
				>
					<span class={cn('font-medium', size.sample)}>{size.label}</span>
					{#if phone.fontSize === size.id}<Check
							class="h-5 w-5 text-blue-700"
							aria-hidden="true"
						/>{/if}
				</button>
			{/each}
		</div>
	{:else if page === 'wifi'}
		<div class="mt-2 space-y-3">
			<div class={cn(card, 'flex items-center justify-between px-4 py-3')}>
				<span class="text-base font-medium text-slate-900">Wi-Fi</span>
				<button
					type="button"
					role="switch"
					aria-checked={phone.wifiOn}
					aria-label={localize('Wi-Fi ενεργό', 'Wi-Fi on')}
					onclick={() => phone.setWifi(!phone.wifiOn)}
					class={switchClass(phone.wifiOn)}><span class={knob(phone.wifiOn)}></span></button
				>
			</div>
			{#if phone.wifiOn}
				<p class="px-7 pt-1 text-[14px] font-medium text-slate-600">
					{localize('Διαθέσιμα δίκτυα', 'Available networks')}
				</p>
				<ul class={cn(card, 'divide-y divide-slate-200')}>
					{#each wifiNetworks as ssid (ssid)}
						<li>
							<button
								type="button"
								onclick={() => connect(ssid)}
								aria-label={`${localize('Σύνδεση στο δίκτυο', 'Connect to')} ${ssid}`}
								class="flex min-h-[52px] w-full items-center gap-3 px-4 py-3 text-left transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-slate-50"
							>
								{#if phone.connectedSsid === ssid}<Check
										class="h-5 w-5 text-[#0a84ff]"
										aria-hidden="true"
									/>{:else}<span class="w-5"></span>{/if}
								<span class="flex-1 text-base font-medium text-slate-900">{ssid}</span>
								<Lock class="h-4 w-4 text-slate-400" aria-hidden="true" />
								<Wifi class="h-5 w-5 text-slate-500" aria-hidden="true" />
								{#if phone.connectedSsid === ssid}
									<span class="sr-only">{localize('Συνδέθηκε', 'Connected')}</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
				{#if phone.connectedSsid}
					<p class="px-7 text-[15px] text-emerald-800" role="status">
						{localize(
							`Συνδέθηκε στο «${phone.connectedSsid}».`,
							`Connected to “${phone.connectedSsid}”.`
						)}
					</p>
				{/if}
			{:else}
				<p class="px-7 text-[15px] text-slate-600">
					{localize(
						'Το Wi-Fi είναι κλειστό. Άνοιξε τον διακόπτη για να δεις τα δίκτυα.',
						'Wi-Fi is off. Turn on the switch to see the networks.'
					)}
				</p>
			{/if}
		</div>
	{:else if page === 'night'}
		{@render togglePage(
			localize('Νυχτερινή λειτουργία', 'Night mode'),
			localize(
				'Ζεσταίνει τα χρώματα το βράδυ για να ξεκουράζονται τα μάτια σου.',
				'Warms the colours at night so your eyes can rest.'
			),
			phone.nightMode,
			toggleNight
		)}
	{:else if page === 'find'}
		{@render togglePage(
			localize('Εύρεση συσκευής', 'Find device'),
			localize(
				'Αν χαθεί το κινητό, μπορείς να το βρεις από άλλη συσκευή. Καλό είναι να είναι ενεργή.',
				'If you lose your phone, you can find it from another device. It is best to keep it on.'
			),
			phone.findDevice,
			toggleFind
		)}
	{:else if page === 'bluetooth'}
		{@render togglePage(
			'Bluetooth',
			localize(
				'Συνδέει ασύρματα ακουστικά, ηχεία και το αυτοκίνητο. Δεν χρειάζεται σε αυτό το μάθημα.',
				'Connects wireless headphones, speakers and your car. Not needed in this lesson.'
			),
			phone.bluetoothOn,
			() => (phone.bluetoothOn = !phone.bluetoothOn)
		)}
	{:else if page === 'sound'}
		{@render sliderPage(
			localize('Ένταση ήχου', 'Volume'),
			phone.volume,
			(v) => (phone.volume = v),
			0
		)}
	{:else if page === 'display'}
		{@render sliderPage(
			localize('Φωτεινότητα', 'Brightness'),
			phone.brightness,
			(v) => (phone.brightness = v),
			10
		)}
	{:else}
		<div class={cn(card, 'mt-2 p-4 text-slate-600')}>
			<p class="text-base font-medium text-slate-900">{otherTitle}</p>
			<p class="mt-1 text-sm">
				{localize(
					'Αυτή η ρύθμιση υπάρχει σε κάθε κινητό, αλλά δεν χρειάζεται σε αυτό το μάθημα.',
					'This setting exists on every phone, but it is not needed in this lesson.'
				)}
			</p>
		</div>
	{/if}
{/snippet}

{#snippet togglePage(label: string, desc: string, on: boolean, toggle: () => void)}
	<div class={cn(card, 'mt-2 space-y-3 p-4')}>
		<div class="flex items-center justify-between gap-3">
			<span class="text-base font-medium text-slate-900">{label}</span>
			<button
				type="button"
				role="switch"
				aria-checked={on}
				aria-label={label}
				onclick={toggle}
				class={switchClass(on)}
			>
				<span class={knob(on)}></span>
			</button>
		</div>
		<p class="text-[15px] text-slate-600">{desc}</p>
	</div>
{/snippet}

{#snippet sliderPage(label: string, value: number, set: (v: number) => void, min: number)}
	<div class={cn(card, 'mt-2 space-y-3 p-4')}>
		<label class="block">
			<span class="flex items-center justify-between text-base font-medium text-slate-900"
				><span>{label}</span><span class="text-slate-500 tabular-nums">{value}%</span></span
			>
			<input
				type="range"
				{min}
				max="100"
				{value}
				oninput={(e) => set(Number(e.currentTarget.value))}
				aria-label={label}
				class="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[#007aff]"
			/>
		</label>
		<p class="text-[15px] text-slate-600">
			{localize(
				'Σύρε τη μπάρα δεξιά ή αριστερά. Η αλλαγή φαίνεται αμέσως.',
				'Slide the bar right or left. The change is shown immediately.'
			)}
		</p>
	</div>
{/snippet}
