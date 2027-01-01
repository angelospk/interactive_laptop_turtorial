<script lang="ts">
	import type { MobileSimConfig } from '$lib/lessons/mobileSim';
	import Check from '@lucide/svelte/icons/check';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import Search from '@lucide/svelte/icons/search';
	import CircleUser from '@lucide/svelte/icons/circle-user';
	import { AppIcon } from '$lib/components/ui/app-icon';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { onDestroy } from 'svelte';
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Official app-store mini-app (Play Store / App Store) for the "update an app"
	 * lesson (CURRICULUM_PLAN §4γ). The header stresses that updates come from the
	 * OFFICIAL store — the anti-scam framing. Semantic events:
	 *   mobile-app-updated { appId }
	 *   mobile-app-installed { appId }   (install-app lesson)
	 * Apps you don't have yet (`installed: false`) only appear when you search,
	 * like in the real stores.
	 */
	export interface StoreAppItem {
		id: string;
		label: string;
		icon: string;
		hasUpdate?: boolean;
		installed?: boolean;
		developer?: string;
	}

	let {
		coach,
		onEvent,
		items = [],
		storeName = 'Play Store',
		variant = 'android'
	}: {
		coach?: MobileSimConfig;
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		items?: StoreAppItem[];
		storeName?: string;
		variant?: MobileVariant;
	} = $props();

	const isIos = $derived(variant === 'ios');
	// Google's store looks the same on every Android brand; Apple's uses grey capsules.
	const actionClass = $derived(
		isIos
			? 'bg-[#e9e9eb] text-[#0064d6] active:bg-[#d8d8dc]'
			: 'bg-[#01794f] text-white active:bg-[#015f3e]'
	);
	// Progress feel: an update/install takes a moment, like the real store.
	let busy = $state<string[]>([]);
	const BUSY_MS = 900;
	// Never fire into an unmounted lesson.
	const timers: ReturnType<typeof setTimeout>[] = [];
	onDestroy(() => timers.forEach((t) => clearTimeout(t)));
	function later(fn: () => void) {
		const t = setTimeout(() => {
			fn();
		}, BUSY_MS);
		timers.push(t);
	}
	let notice = $state('');
	const RATING = (id: string) => (4 + (id.length % 10) / 10).toFixed(1);

	let updated = $state<string[]>([]);
	let installedNow = $state<string[]>([]);
	let query = $state('');

	const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
	const visible = $derived(
		query.trim()
			? items.filter((app) => fold(app.label).includes(fold(query.trim())))
			: items.filter((app) => app.installed !== false || installedNow.includes(app.id))
	);

	const wanted = $derived(
		items.find((app) => app.id === (coach?.targetInstallId ?? coach?.targetUpdateId))
	);
	function install(id: string) {
		if (installedNow.includes(id) || busy.includes(id)) return;
		busy = [...busy, id];
		later(() => {
			busy = busy.filter((b) => b !== id);
			installedNow = [...installedNow, id];
			onEvent('mobile-app-installed', { appId: id });
		});
	}

	function update(id: string) {
		if (updated.includes(id) || busy.includes(id)) return;
		busy = [...busy, id];
		later(() => {
			busy = busy.filter((b) => b !== id);
			updated = [...updated, id];
			onEvent('mobile-app-updated', { appId: id });
		});
	}
</script>

<div
	data-testid="store-app"
	data-variant={variant}
	class="flex h-full flex-col bg-white pb-[var(--sab)]"
>
	<header class="shrink-0 px-4 pt-[calc(var(--sat)+0.5rem)] pb-2">
		<div class="flex items-center justify-between">
			<p
				class={cn(
					'font-semibold text-slate-900',
					isIos ? 'text-[32px] leading-tight font-bold' : 'text-[22px]'
				)}
			>
				{#if !isIos}<span
						class="mr-1.5 inline-block h-5 w-5 bg-gradient-to-br from-[#00d7fe] via-[#00f076] to-[#ffce00] align-[-3px] [clip-path:polygon(0_0,100%_50%,0_100%)]"
						aria-hidden="true"
					></span>{/if}{storeName}
			</p>
			<span
				class={isIos ? 'text-[#007aff]' : 'text-slate-600'}
				aria-label={localize('Λογαριασμός', 'Account')}
				role="img"><CircleUser class="h-8 w-8" strokeWidth={1.5} aria-hidden="true" /></span
			>
		</div>
		<p class="mt-1 flex items-center gap-1 text-[14px] text-emerald-800">
			<ShieldCheck class="h-3.5 w-3.5" aria-hidden="true" />
			{localize('Επίσημο κατάστημα εφαρμογών', 'Official app store')}
		</p>
		<label
			class={cn(
				'mt-3 flex min-h-11 items-center gap-2 px-4 py-2',
				isIos ? 'rounded-xl bg-[#e9e9ec]' : 'rounded-full bg-[#eef1f6]'
			)}
		>
			<Search class="h-4 w-4 text-slate-500" aria-hidden="true" />
			<input
				data-coach={wanted && !visible.includes(wanted)
					? localize(`Γράψτε «${wanted.label}».`, `Type “${wanted.label}”.`)
					: undefined}
				data-coach-action="type"
				bind:value={query}
				aria-label={localize('Αναζήτηση εφαρμογών', 'Search apps')}
				placeholder={isIos
					? localize('Παιχνίδια, εφαρμογές, ιστορίες…', 'Games, apps, stories…')
					: localize('Αναζήτηση εφαρμογών και παιχνιδιών', 'Search apps and games')}
				class="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-500"
			/>
		</label>
	</header>
	<p class="px-4 pt-3 pb-1 text-lg font-bold text-slate-900">
		{query.trim()
			? localize(`Αποτελέσματα για «${query.trim()}»`, `Results for “${query.trim()}”`)
			: localize('Οι εφαρμογές σου', 'Your apps')}
	</p>
	<ul class="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
		{#each visible as app (app.id)}
			{@const isUpdated = updated.includes(app.id)}
			{@const notInstalled = app.installed === false && !installedNow.includes(app.id)}
			{@const isBusy = busy.includes(app.id)}
			<li class="flex items-center gap-3 px-4 py-3">
				<AppIcon
					id={app.id}
					emoji={app.icon}
					platform={isIos ? 'ios' : 'android'}
					fallbackClass="bg-slate-100"
					class={cn(
						'h-14 w-14 shrink-0 text-3xl ring-1 ring-black/5',
						isIos ? 'rounded-[13px]' : 'rounded-[15px]'
					)}
				/>
				<span class="flex min-w-0 flex-1 flex-col">
					<span class="phone-text leading-tight font-medium text-slate-900">{app.label}</span>
					{#if app.developer}
						<span class="text-[13px] leading-tight text-slate-600">{app.developer}</span>
					{/if}
					<span class="text-[13px] text-slate-600"
						>★ {RATING(app.id)} · {app.installed === false
							? '12 MB'
							: localize('Εγκατεστημένη', 'Installed')}</span
					>
				</span>
				{#if isBusy}
					<span
						class="flex min-h-11 items-center gap-2 text-sm text-slate-500"
						role="status"
						aria-live="polite"
					>
						<span
							class="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600"
							aria-hidden="true"
						></span>
						{notInstalled
							? localize('Εγκατάσταση…', 'Installing…')
							: localize('Ενημέρωση…', 'Updating…')}
					</span>
				{:else if notInstalled}
					<button
						type="button"
						data-coach={coach?.targetInstallId === app.id
							? localize('Εγκαταστήστε την επίσημη εφαρμογή.', 'Install the official app.')
							: undefined}
						onclick={() => install(app.id)}
						aria-label={`${localize('Εγκατάσταση', 'Install')} ${app.label}`}
						class={cn(
							'min-h-11 rounded-full px-4 text-sm font-semibold transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none',
							actionClass
						)}
					>
						{localize('Εγκατάσταση', 'Install')}
					</button>
				{:else if app.installed === false}
					<span class="flex items-center gap-1 text-sm font-medium text-emerald-700">
						<Check class="h-4 w-4" aria-hidden="true" />
						{localize('Εγκαταστάθηκε', 'Installed')}
					</span>
				{:else if isUpdated}
					<span class="flex items-center gap-1 text-sm font-medium text-emerald-700">
						<Check class="h-4 w-4" aria-hidden="true" />
						{localize('Ενημερώθηκε', 'Updated')}
					</span>
				{:else if app.hasUpdate}
					<button
						type="button"
						data-coach={coach?.targetUpdateId === app.id
							? localize('Ενημερώστε αυτή την εφαρμογή.', 'Update this app.')
							: undefined}
						onclick={() => update(app.id)}
						aria-label={`${localize('Ενημέρωση', 'Update')} ${app.label}`}
						class={cn(
							'min-h-11 rounded-full px-4 text-sm font-semibold transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none',
							actionClass
						)}
					>
						{localize('Ενημέρωση', 'Update')}
					</button>
				{:else}
					<button
						type="button"
						onclick={() =>
							(notice = localize(
								`«${app.label}» είναι ήδη στην τελευταία έκδοση. Πατώντας «Άνοιγμα» θα άνοιγε η εφαρμογή.`,
								`“${app.label}” is already up to date. Tapping “Open” would launch the app.`
							))}
						class="min-h-11 rounded-full bg-slate-100 px-4 text-sm font-semibold text-emerald-800 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
						>{localize('Άνοιγμα', 'Open')}</button
					>
				{/if}
			</li>
		{:else}
			<li class="px-4 py-6 text-center text-base text-slate-600">
				{localize(
					`Δεν βρέθηκε εφαρμογή για «${query.trim()}».`,
					`No app found for “${query.trim()}”.`
				)}
			</li>
		{/each}
	</ul>
	{#if notice}
		<p
			class="shrink-0 bg-slate-900 px-4 py-2 text-center text-[15px] leading-snug text-white"
			role="status"
			aria-live="polite"
		>
			{notice}
		</p>
	{/if}
</div>
