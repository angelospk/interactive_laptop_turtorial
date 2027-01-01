<script lang="ts">
	import type { MobileSimConfig } from '$lib/lessons/mobileSim';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Wifi from '@lucide/svelte/icons/wifi';
	import Type from '@lucide/svelte/icons/type';
	import Moon from '@lucide/svelte/icons/moon';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import Bluetooth from '@lucide/svelte/icons/bluetooth';
	import Bell from '@lucide/svelte/icons/bell';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import Sun from '@lucide/svelte/icons/sun';
	import Search from '@lucide/svelte/icons/search';
	import Lock from '@lucide/svelte/icons/lock';
	import CircleUser from '@lucide/svelte/icons/circle-user';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import Smartphone from '@lucide/svelte/icons/smartphone';
	import Plane from '@lucide/svelte/icons/plane';
	import Signal from '@lucide/svelte/icons/signal';
	import Accessibility from '@lucide/svelte/icons/accessibility';
	import Battery from '@lucide/svelte/icons/battery-medium';
	import HardDrive from '@lucide/svelte/icons/hard-drive';
	import Siren from '@lucide/svelte/icons/siren';
	import Cog from '@lucide/svelte/icons/cog';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import X from '@lucide/svelte/icons/x';
	import { tick } from 'svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { PhoneState } from '../phoneState.svelte';
	import '../phoneText.css';
	import type { MobileVariant } from '$lib/lessons/mobileSim';
	import SettingsPage from './settings/SettingsPage.svelte';
	import SettingsRow from './settings/SettingsRow.svelte';
	import SettingsSwitch from './settings/SettingsSwitch.svelte';
	import { CARD, FOCUS, NOTE, pageTitle, type SettingsPageId } from './settings/kit';

	/**
	 * Settings mini-app: the menus of a real phone, grouped and worded per device.
	 * This file is the first screen, the search and the way in and back; the pages
	 * live in `settings/SettingsPage.svelte`.
	 * iPhone: grouped inset lists under the account card, airplane mode on the first
	 * screen. Samsung: tall centred title, white cards, «Εύκολη λειτουργία». Xiaomi:
	 * large light title, «Σχετικά με το τηλέφωνο» first, «Απλή λειτουργία».
	 *
	 * The four settings lessons ask for (Wi-Fi, text size, night mode, find device)
	 * stay on the first screen of every phone. Semantic events (unchanged):
	 *   mobile-font-size-set   { size: 'small'|'medium'|'large' }
	 *   mobile-wifi-connected  { ssid }
	 *   mobile-night-mode-set  { on }
	 *   mobile-find-device-set { on }
	 * Everything else changes only the host-owned phone state, so it survives
	 * leaving the app and never counts as a lesson move.
	 */
	let {
		coach,
		onEvent,
		wifiNetworks = [],
		variant = 'android',
		phone = new PhoneState()
	}: {
		coach?: MobileSimConfig;
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		wifiNetworks?: string[];
		variant?: MobileVariant;
		phone?: PhoneState;
	} = $props();

	const isIos = $derived(variant === 'ios');
	const isSamsung = $derived(variant === 'samsung');
	const isXiaomi = $derived(variant === 'xiaomi');

	// The way here, so «back» climbs one level at a time and returns to the same spot.
	let trail = $state<{ id: SettingsPageId; from: number }[]>([]);
	const wantedPage = $derived(
		coach?.goal === 'mobile-change-font-size'
			? 'font'
			: coach?.goal === 'mobile-connect-wifi'
				? 'wifi'
				: coach?.goal === 'mobile-night-mode'
					? 'night'
					: coach?.goal === 'mobile-find-device'
						? 'find'
						: undefined
	);

	const page = $derived(trail.at(-1)?.id ?? null);
	const rootTitle = localize('Ρυθμίσεις', 'Settings');
	const title = $derived(page ? pageTitle(page, variant) : rootTitle);
	const parentTitle = $derived(
		trail.length > 1 ? pageTitle(trail[trail.length - 2].id, variant) : ''
	);
	let feedback = $state('');
	let scroller: HTMLElement | undefined = $state();
	let heading: HTMLElement | undefined = $state();

	async function go(id: SettingsPageId) {
		trail.push({ id, from: scroller?.scrollTop ?? 0 });
		feedback = '';
		await tick();
		if (scroller) scroller.scrollTop = 0;
		heading?.focus({ preventScroll: true });
	}

	async function back() {
		const left = trail.pop();
		feedback = '';
		await tick();
		if (!left || !scroller) return;
		scroller.scrollTop = left.from;
		scroller
			.querySelector<HTMLElement>(`[data-settings-row="${left.id}"]`)
			?.focus({ preventScroll: true });
	}

	type Row = { id: SettingsPageId; icon: typeof Wifi; tint: string; value: string };
	const onOff = (on: boolean) => (on ? localize('Ενεργό', 'On') : localize('Κλειστό', 'Off'));
	const ROWS = $derived<Row[]>([
		{
			id: 'wifi',
			icon: Wifi,
			tint: 'bg-blue-600',
			value: phone.wifiOn
				? (phone.connectedSsid ?? localize('Χωρίς σύνδεση', 'Not connected'))
				: localize('Κλειστό', 'Off')
		},
		{
			id: 'bluetooth',
			icon: Bluetooth,
			tint: 'bg-blue-700',
			value: onOff(phone.bluetoothOn)
		},
		{
			id: 'network',
			icon: Signal,
			tint: 'bg-green-700',
			value: isIos
				? ''
				: phone.airplaneMode
					? localize('Λειτουργία πτήσης', 'Airplane mode')
					: localize('Δεδομένα, πτήση', 'Data, airplane')
		},
		{
			id: 'font',
			icon: Type,
			tint: 'bg-indigo-600',
			value: {
				small: localize('Μικρά', 'Small'),
				medium: localize('Μεσαία', 'Medium'),
				large: localize('Μεγάλα', 'Large')
			}[phone.fontSize]
		},
		{
			id: 'night',
			icon: Moon,
			tint: 'bg-violet-700',
			value: phone.nightMode ? localize('Ανοιχτή', 'On') : localize('Κλειστή', 'Off')
		},
		{ id: 'display', icon: Sun, tint: 'bg-sky-700', value: `${phone.brightness}%` },
		{
			id: 'sound',
			icon: Volume2,
			tint: 'bg-rose-600',
			value: {
				sound: localize('Κουδουνίζει', 'Ring'),
				vibrate: localize('Μόνο δόνηση', 'Vibrate only'),
				silent: localize('Σίγαση', 'Silent')
			}[phone.ringMode]
		},
		{
			id: 'notifications',
			icon: Bell,
			tint: 'bg-red-600',
			value: phone.doNotDisturb ? localize('Μην ενοχλείτε', 'Do Not Disturb') : ''
		},
		{
			id: 'find',
			icon: MapPin,
			tint: 'bg-emerald-700',
			value: phone.findDevice ? localize('Ενεργή', 'On') : localize('Ανενεργή', 'Off')
		},
		{ id: 'security', icon: Lock, tint: 'bg-slate-600', value: '' },
		{ id: 'emergency', icon: Siren, tint: 'bg-red-700', value: '' },
		{ id: 'accessibility', icon: Accessibility, tint: 'bg-blue-600', value: '' },
		{
			id: 'easy',
			icon: LayoutGrid,
			tint: 'bg-teal-700',
			value: phone.easyMode ? localize('Ενεργή', 'On') : localize('Κλειστή', 'Off')
		},
		{ id: 'battery', icon: Battery, tint: 'bg-green-700', value: `${phone.batteryPercent}%` },
		{ id: 'storage', icon: HardDrive, tint: 'bg-slate-600', value: '' },
		{ id: 'account', icon: CircleUser, tint: 'bg-amber-700', value: '' },
		{ id: 'general', icon: Cog, tint: 'bg-slate-600', value: '' }
	]);

	// Each phone groups its settings its own way.
	const GROUPS: Record<MobileVariant, SettingsPageId[][]> = {
		ios: [
			['wifi', 'bluetooth', 'network'],
			['display', 'font', 'night'],
			['notifications', 'sound', 'find'],
			['general', 'accessibility', 'battery', 'storage'],
			['emergency', 'security']
		],
		samsung: [
			['wifi', 'bluetooth', 'network'],
			['sound', 'notifications'],
			['display', 'font', 'night', 'easy'],
			['find', 'security', 'emergency'],
			['battery', 'storage'],
			['accessibility', 'general']
		],
		xiaomi: [
			['wifi', 'bluetooth', 'network'],
			['display', 'font', 'night', 'sound', 'notifications'],
			['find', 'security', 'emergency'],
			['battery', 'storage'],
			['accessibility', 'easy', 'account', 'general']
		],
		android: [
			['wifi', 'bluetooth', 'network'],
			['font', 'night', 'display', 'sound', 'notifications'],
			['find', 'security', 'emergency'],
			['battery', 'storage'],
			['accessibility', 'general']
		]
	};
	const topCard = $derived<{ id: SettingsPageId; sub: string }>(
		isXiaomi
			? { id: 'about', sub: localize('Μοντέλο, χώρος, έκδοση', 'Model, storage, version') }
			: { id: 'account', sub: localize('Αντίγραφα και συγχρονισμός', 'Backup & sync') }
	);

	let query = $state('');
	const fold = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
	/** What people look for that has no line of its own on the first screen. */
	const INSIDE = $derived<{ label: string; id: SettingsPageId }[]>([
		{ label: localize('Φωτεινότητα', 'Brightness'), id: 'display' },
		{ label: localize('Αυτόματη περιστροφή', 'Auto-rotate'), id: 'display' },
		{ label: pageTitle('sleep', variant), id: 'sleep' },
		{ label: localize('Ένταση ήχου', 'Volume'), id: 'sound' },
		{ label: pageTitle('ringtone', variant), id: 'ringtone' },
		{ label: localize('Δεδομένα κινητής', 'Mobile data'), id: 'network' },
		{ label: localize('Μην ενοχλείτε', 'Do Not Disturb'), id: 'notifications' },
		{ label: localize('Έντονα γράμματα', 'Bold text'), id: 'accessibility' },
		{ label: localize('Έντονη αντίθεση', 'High contrast'), id: 'accessibility' },
		{ label: localize('Κλείδωμα οθόνης', 'Screen lock'), id: 'security' },
		{ label: pageTitle('location', variant), id: 'location' },
		{ label: pageTitle('update', variant), id: 'update' },
		{ label: pageTitle('about', variant), id: 'about' },
		{ label: pageTitle('reset', variant), id: 'reset' }
	]);
	const rowIds = $derived(new Set([topCard.id, ...GROUPS[variant].flat()]));
	const found = $derived.by(() => {
		const q = fold(query.trim());
		if (!q) return [];
		return [
			...[...rowIds].map((id) => ({ label: pageTitle(id, variant), id, inside: '' })),
			...INSIDE.filter((i) => !(rowIds.has(i.id) && pageTitle(i.id, variant) === i.label)).map(
				(i) => ({ ...i, inside: pageTitle(i.id, variant) })
			)
		].filter((r) => fold(r.label).includes(q));
	});
</script>

<div
	data-testid="mobile-settings-app"
	data-variant={variant}
	data-dark={phone.darkMode || undefined}
	data-bold={phone.boldText || undefined}
	data-chrome={phone.darkMode ? 'light' : undefined}
	style:--phone-text={phone.textScale}
	class="settings flex h-full flex-col bg-[var(--s-bg)] pt-[var(--sat)] pb-[var(--sab)]"
>
	{#if page}
		<header class="flex min-h-12 shrink-0 items-center px-1 text-[var(--s-ink)]">
			<button
				type="button"
				data-coach={wantedPage && page !== wantedPage
					? localize('Γυρίστε στις Ρυθμίσεις.', 'Go back to Settings.')
					: undefined}
				onclick={back}
				aria-label={parentTitle
					? `${localize('Πίσω', 'Back to')}: ${parentTitle}`
					: localize('Πίσω στις Ρυθμίσεις', 'Back to Settings')}
				data-phone-back
				class={cn(
					'flex h-12 min-w-12 shrink-0 items-center justify-center rounded-full active:bg-[var(--s-soft)]',
					FOCUS,
					isIos && 'pr-3 text-[17px] text-[var(--s-link)]'
				)}
			>
				<ChevronLeft class="h-7 w-7" aria-hidden="true" />
				{#if isIos}{localize('Πίσω', 'Back')}{/if}
			</button>
			<h2
				bind:this={heading}
				tabindex="-1"
				data-settings-title
				class={cn(
					'min-w-0 flex-1 py-1 leading-tight outline-none',
					isIos
						? 'pr-16 text-center text-[17px] leading-tight font-semibold'
						: 'text-[20px] leading-tight font-medium'
				)}
			>
				{title}
			</h2>
		</header>
	{/if}
	<div bind:this={scroller} class="min-h-0 flex-1 overflow-y-auto pb-4">
		{#if page}
			<div data-settings-page={page} class="space-y-3 pt-2">
				<SettingsPage
					coach={page === wantedPage ? coach : undefined}
					{page}
					{variant}
					{phone}
					{wifiNetworks}
					{onEvent}
					{go}
					say={(text) => (feedback = text)}
				/>
			</div>
		{:else}
			<div class="space-y-3">
				<h2
					data-settings-title
					class={cn(
						'text-[var(--s-ink)]',
						isIos
							? 'px-4 pt-3 text-[32px] leading-tight font-bold'
							: isSamsung
								? 'pt-7 pb-4 text-center text-[30px] font-medium'
								: isXiaomi
									? 'px-5 pt-6 text-[32px] leading-tight font-light'
									: 'px-4 pt-5 text-[28px] leading-tight'
					)}
				>
					{rootTitle}
				</h2>
				{@render searchField()}
				{#if query.trim()}
					{@render results()}
				{:else}
					{@render menu()}
				{/if}
			</div>
		{/if}
	</div>
	<!-- Stays until the next change, so there is time to read it. -->
	<div role="status" aria-live="polite" data-settings-feedback class="shrink-0">
		{#if feedback}
			<p
				class="phone-text mx-3 mb-2 flex items-start gap-2 rounded-2xl bg-[#14532d] px-3 py-2.5 leading-snug text-white [--phone-text-size:15px]"
			>
				<CircleCheck class="mt-px h-5 w-5 shrink-0" aria-hidden="true" />
				{feedback}
			</p>
		{/if}
	</div>
</div>

{#snippet searchField()}
	<label
		class={cn(
			'mx-[var(--s-gap)] flex h-12 items-center gap-2 bg-[var(--s-soft)] pl-4 text-[var(--s-muted)] focus-within:ring-2 focus-within:ring-[var(--s-accent)]',
			isIos ? 'rounded-xl' : 'rounded-full'
		)}
	>
		<Search class="h-5 w-5 shrink-0" aria-hidden="true" />
		<input
			type="search"
			bind:value={query}
			placeholder={localize('Αναζήτηση ρυθμίσεων', 'Search settings')}
			aria-label={localize('Αναζήτηση ρυθμίσεων', 'Search settings')}
			class="h-full min-w-0 flex-1 bg-transparent text-base text-[var(--s-ink)] outline-none placeholder:text-[var(--s-muted)] [&::-webkit-search-cancel-button]:hidden"
		/>
		{#if query}
			<button
				type="button"
				data-coach={wantedPage && !found.some((r) => r.id === wantedPage)
					? localize('Καθαρίστε την αναζήτηση.', 'Clear the search.')
					: undefined}
				onclick={() => (query = '')}
				aria-label={localize('Σβήσιμο αναζήτησης', 'Clear search')}
				class={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-full', FOCUS)}
				><X class="h-5 w-5" aria-hidden="true" /></button
			>
		{/if}
	</label>
{/snippet}

{#snippet results()}
	<ul class={CARD}>
		{#each found as r (r.label)}
			<li>
				<SettingsRow
					id={r.id}
					label={r.label}
					value={r.inside && r.inside !== r.label
						? `${localize('Στη σελίδα', 'On page')}: ${r.inside}`
						: ''}
					{variant}
					coachHint={r.id === wantedPage
						? localize(`Ανοίξτε «${r.label}».`, `Open ${r.label}.`)
						: undefined}
					onclick={() => go(r.id)}
				/>
			</li>
		{:else}
			<li class={cn(NOTE, 'px-4 py-6 text-center')}>
				{localize(
					`Καμία ρύθμιση για «${query.trim()}». Δοκίμασε λιγότερα γράμματα.`,
					`No settings for “${query.trim()}”. Try fewer letters.`
				)}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet menu()}
	<div class={CARD}>
		<button
			type="button"
			onclick={() => go(topCard.id)}
			data-settings-row={topCard.id}
			data-guide={`phone-settings-${topCard.id}`}
			class={cn(
				'flex min-h-[72px] w-full items-center gap-3 px-4 py-2.5 text-left active:bg-[var(--s-soft)]',
				FOCUS
			)}
		>
			{#if isXiaomi}
				<Smartphone
					class="h-9 w-9 shrink-0 text-[var(--s-link)]"
					strokeWidth={1.4}
					aria-hidden="true"
				/>
			{:else}
				<CircleUser
					class="h-12 w-12 shrink-0 text-[var(--s-muted)]"
					strokeWidth={1.2}
					aria-hidden="true"
				/>
			{/if}
			<span class="min-w-0 flex-1">
				<span
					class="phone-text block leading-tight font-semibold text-[var(--s-ink)] [--phone-text-size:17px]"
					>{pageTitle(topCard.id, variant)}</span
				>
				<span class={cn(NOTE, 'block')}>{topCard.sub}</span>
			</span>
		</button>
	</div>
	{#each GROUPS[variant] as ids, g (g)}
		<div class={CARD}>
			{#if isIos && g === 0}
				<SettingsSwitch
					label={localize('Λειτουργία πτήσης', 'Airplane mode')}
					on={phone.airplaneMode}
					onflip={(v) => {
						phone.setAirplane(v);
						feedback = v
							? localize(
									'Λειτουργία πτήσης: χωρίς κλήσεις, Wi-Fi και Bluetooth.',
									'Airplane mode: no calls, Wi-Fi or Bluetooth.'
								)
							: localize(
									'Οι κλήσεις δουλεύουν ξανά. Άνοιξε το Wi-Fi αν το θέλεις.',
									'Calls work again. Turn Wi-Fi on if you want it.'
								);
					}}
				>
					{#snippet lead()}
						<span
							class="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-orange-600 text-white"
							><Plane class="h-[18px] w-[18px]" aria-hidden="true" /></span
						>
					{/snippet}
				</SettingsSwitch>
			{/if}
			{#each ids as id (id)}
				{@const row = ROWS.find((r) => r.id === id)!}
				<SettingsRow
					{id}
					label={pageTitle(id, variant)}
					value={row.value}
					icon={row.icon}
					tint={row.tint}
					{variant}
					coachHint={id === wantedPage
						? localize(`Ανοίξτε «${pageTitle(id, variant)}».`, `Open ${pageTitle(id, variant)}.`)
						: undefined}
					onclick={() => go(id)}
				/>
			{/each}
		</div>
	{/each}
{/snippet}

<style>
	.settings {
		--s-bg: #f4f5f9;
		--s-card: #fff;
		--s-ink: #0f172a;
		--s-muted: #475569;
		--s-line: #e2e5eb;
		--s-soft: #e4e7ef;
		--s-accent: #0b57d0;
		--s-link: #0062cc;
		--s-on: var(--s-accent);
		--s-off: #8b93a1;
		--s-gap: 0.75rem;
		--s-radius: 22px;
	}
	.settings[data-variant='ios'] {
		--s-bg: #f2f2f7;
		--s-accent: #0062cc;
		--s-on: #248a3d;
		--s-gap: 1rem;
		--s-radius: 14px;
	}
	.settings[data-variant='samsung'] {
		--s-accent: #2560d8;
		--s-radius: 26px;
	}
	.settings[data-variant='xiaomi'] {
		--s-bg: #f5f5f7;
		--s-accent: #1f66d6;
		--s-radius: 18px;
	}
	.settings[data-dark] {
		--s-bg: #000;
		--s-card: #1c1d20;
		--s-ink: #f5f6f8;
		--s-muted: #b9bfca;
		--s-line: #35373d;
		--s-soft: #303238;
		--s-link: #7ab4ff;
		--s-off: #6b7280;
	}
</style>
