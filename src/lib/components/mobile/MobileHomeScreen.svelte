<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import Mic from '@lucide/svelte/icons/mic';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { AppIcon } from '$lib/components/ui/app-icon';
	import CloudSun from '@lucide/svelte/icons/cloud-sun';
	import type { MobileSimApp, MobileVariant } from '$lib/lessons/mobileSim';
	import PhoneWallpaper from './PhoneWallpaper.svelte';
	import { phoneTime } from './phoneTime';

	/**
	 * Phone home screen rendered inside MobileFrame, laid out like each phone:
	 * - iPhone: weather and calendar widgets, labelled squircles, the «Αναζήτηση»
	 *   pill and a frosted dock.
	 * - Samsung: clock/weather widget and Google bar on top, apps within thumb
	 *   reach at the bottom, bare dock icons.
	 * - Xiaomi: big thin clock, labelled rounded squares, bare dock icons.
	 * - Stock Android: «at a glance», round icons, Google bar above the dock.
	 * Icons come from AppIcon: vector glyphs in native colours for the known apps,
	 * the config emoji otherwise — recognisable placement, no brand assets
	 * (CURRICULUM_PLAN §4). Tapping an icon is the only lesson event; the search
	 * pill explains itself inline and the widgets are scenery.
	 */
	let {
		coachApp,
		variant = 'android',
		apps,
		dockAppIds = [],
		onOpenApp,
		highlightAppId = null,
		disabled = false,
		now = new Date()
	}: {
		coachApp?: string;
		variant?: MobileVariant;
		apps: MobileSimApp[];
		dockAppIds?: string[];
		onOpenApp: (appId: string) => void;
		/** App to visually hint at (after repeated wrong taps). */
		highlightAppId?: string | null;
		disabled?: boolean;
		/** Clock widgets show this moment; pass the one the status bar shows. */
		now?: Date;
	} = $props();

	const isIos = $derived(variant === 'ios');
	const isSamsung = $derived(variant === 'samsung');
	const isXiaomi = $derived(variant === 'xiaomi');
	const dockApps = $derived(apps.filter((a) => dockAppIds.includes(a.id)));
	const gridApps = $derived(apps.filter((a) => !dockAppIds.includes(a.id)));
	const iconShape = $derived(
		isIos
			? 'h-[58px] w-[58px] rounded-[14px]'
			: isSamsung
				? 'h-14 w-14 rounded-[21px]'
				: isXiaomi
					? 'h-14 w-14 rounded-[17px]'
					: 'h-14 w-14 rounded-full'
	);

	const clock = $derived(phoneTime(now));
	const weekday = $derived.by(() => {
		const day = now.toLocaleDateString(localize('el-GR', 'en-US'), { weekday: 'long' });
		return day[0].toUpperCase() + day.slice(1);
	});
	const date = $derived(
		now.toLocaleDateString(localize('el-GR', 'en-US'), { day: 'numeric', month: 'long' })
	);

	let searchNotice = $state('');
</script>

{#snippet appIcon(app: MobileSimApp, labelled = true)}
	<button
		type="button"
		onclick={() => onOpenApp(app.id)}
		{disabled}
		aria-label={`${localize('Άνοιγμα', 'Open')} ${app.label}`}
		data-coach={coachApp === app.id
			? localize(`Ανοίξτε «${app.label}».`, `Open ${app.label}.`)
			: undefined}
		data-guide={`app-${app.id}`}
		class="flex flex-col items-center justify-start gap-1 rounded-2xl p-1 transition focus-visible:ring-4 focus-visible:ring-white/80 focus-visible:outline-none active:scale-95 active:brightness-75 disabled:opacity-60"
	>
		<AppIcon
			id={app.id}
			kind={app.kind}
			emoji={app.icon}
			platform={variant}
			fallbackClass={app.color ?? 'bg-white/90'}
			class={cn(
				'text-[28px] shadow-[0_2px_6px_rgba(0,0,0,0.22)]',
				iconShape,
				highlightAppId === app.id && 'animate-pulse ring-4 ring-emerald-400'
			)}
		/>
		{#if labelled}
			<span
				class="line-clamp-2 max-w-[5rem] text-center text-[12px] leading-[14px] font-medium text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.6)]"
			>
				{app.label}
			</span>
		{/if}
	</button>
{/snippet}

{#snippet searchNote()}
	{#if searchNotice}
		<p
			class="mx-2 rounded-xl bg-black/75 px-3 py-2 text-center text-[15px] leading-snug text-white"
			role="status"
			aria-live="polite"
		>
			{searchNotice}
		</p>
	{/if}
{/snippet}

{#snippet googleBar()}
	<button
		type="button"
		{disabled}
		onclick={() =>
			(searchNotice = localize(
				'Η αναζήτηση Google: γράφεις ή λες τι ψάχνεις. Δεν χρειάζεται σε αυτό το μάθημα.',
				'Google search: type or say what you are looking for. Not needed in this lesson.'
			))}
		aria-label={localize('Αναζήτηση Google', 'Google search')}
		class="mx-1 flex h-12 w-[calc(100%-0.5rem)] items-center gap-3 rounded-full bg-white/95 px-4 text-base text-slate-700 shadow-md focus-visible:ring-4 focus-visible:ring-white/80 focus-visible:outline-none"
	>
		<span class="text-lg font-bold text-[#4285f4]" aria-hidden="true">G</span>
		<span class="flex-1 text-left">{localize('Αναζήτηση', 'Search')}</span>
		<Mic class="h-5 w-5 text-[#ea4335]" aria-hidden="true" />
	</button>
	{@render searchNote()}
{/snippet}

{#snippet grid()}
	<div data-home-grid class="grid grid-cols-4 gap-x-1 gap-y-3">
		{#each gridApps as app (app.id)}
			{@render appIcon(app)}
		{/each}
	</div>
{/snippet}

{#snippet pageDots()}
	<div class="flex items-center justify-center gap-1.5" aria-hidden="true">
		<span class="h-1.5 w-1.5 rounded-full bg-white"></span>
		<span class="h-1.5 w-1.5 rounded-full bg-white/40"></span>
	</div>
{/snippet}

<div
	data-testid="mobile-homescreen"
	data-variant={variant}
	data-chrome="light"
	class="relative isolate flex min-h-full flex-col justify-between gap-3 px-3 pt-[calc(var(--sat)+0.5rem)] pb-[var(--sab)] text-white"
>
	<div class="absolute inset-0 -z-10"><PhoneWallpaper {variant} /></div>

	{#if isIos}
		<div class="space-y-4">
			<div class="grid grid-cols-2 gap-4 px-1.5" data-testid="mobile-widgets" aria-hidden="true">
				<div
					class="flex h-[132px] flex-col justify-between rounded-[22px] bg-gradient-to-b from-[#3f8fe0] to-[#7cbcf0] p-3.5 shadow-md"
				>
					<div>
						<p class="text-[15px] leading-tight font-semibold">
							{localize('Αθήνα', 'Athens')}
						</p>
						<p class="text-[40px] leading-none font-light">18°</p>
					</div>
					<div class="text-[12px] leading-tight font-medium">
						<CloudSun class="mb-1 h-5 w-5" />
						{localize('Λίγα σύννεφα', 'Partly cloudy')}
					</div>
				</div>
				<div class="flex h-[132px] flex-col rounded-[22px] bg-white p-3.5 text-slate-900 shadow-md">
					<p class="text-[12px] font-semibold text-[#d70015]">{weekday}</p>
					<p class="text-[40px] leading-none">{now.getDate()}</p>
					<p class="mt-auto text-[12px] leading-tight text-slate-500">
						{localize('Κανένα συμβάν σήμερα', 'No events today')}
					</p>
				</div>
			</div>
			{@render grid()}
		</div>

		<div class="space-y-3">
			{@render searchNote()}
			<button
				type="button"
				{disabled}
				onclick={() =>
					(searchNotice = localize(
						'Η αναζήτηση του iPhone βρίσκει εφαρμογές και επαφές. Δεν χρειάζεται σε αυτό το μάθημα.',
						'iPhone search finds apps and contacts. Not needed in this lesson.'
					))}
				class="mx-auto flex h-11 items-center rounded-full focus-visible:ring-4 focus-visible:ring-white/80 focus-visible:outline-none"
			>
				<span
					class="flex h-8 items-center gap-1 rounded-full bg-white/25 px-3.5 text-[13px] font-medium backdrop-blur-md"
				>
					<Search class="h-3.5 w-3.5" aria-hidden="true" />
					{localize('Αναζήτηση', 'Search')}
				</span>
			</button>
			{@render dock('rounded-[30px] bg-white/25 py-3 backdrop-blur-xl -mb-4')}
		</div>
	{:else if isSamsung}
		<div class="space-y-4">
			<div class="flex items-end justify-between px-3" data-testid="mobile-widgets">
				<div>
					<p class="text-[52px] leading-none font-semibold tracking-tight tabular-nums">{clock}</p>
					<p class="mt-1.5 text-[15px] font-medium">{weekday}, {date}</p>
				</div>
				<div class="flex flex-col items-end pb-0.5" aria-hidden="true">
					<CloudSun class="h-7 w-7" />
					<p class="mt-1 text-[15px] font-medium">18° {localize('Αθήνα', 'Athens')}</p>
				</div>
			</div>
			{@render googleBar()}
		</div>
		<div class="space-y-4">
			{@render grid()}
			{@render pageDots()}
			{@render dock('')}
		</div>
	{:else if isXiaomi}
		<div class="space-y-6">
			<div class="px-3 pt-3" data-testid="mobile-widgets">
				<p class="text-[72px] leading-none font-extralight tracking-tight tabular-nums">{clock}</p>
				<p class="mt-2 text-[15px]">
					{weekday}, {date}
					<span aria-hidden="true">| 18°</span>
				</p>
			</div>
			{@render grid()}
		</div>
		<div class="space-y-4">
			{@render googleBar()}
			{@render pageDots()}
			{@render dock('')}
		</div>
	{:else}
		<div class="space-y-5">
			<div class="px-3" data-testid="mobile-widgets">
				<p class="text-[44px] leading-none font-light tabular-nums">{clock}</p>
				<p class="mt-1.5 flex items-center gap-1.5 text-[15px]">
					{weekday}, {date}
					<CloudSun class="ml-1 h-4 w-4" aria-hidden="true" />
					<span aria-hidden="true">18°</span>
				</p>
			</div>
			{@render grid()}
		</div>
		<div class="space-y-3">
			{@render dock('')}
			{@render googleBar()}
		</div>
	{/if}
</div>

{#snippet dock(surface: string)}
	{#if dockApps.length}
		<div
			data-testid="mobile-dock"
			class={cn('grid', surface)}
			style:grid-template-columns={`repeat(${Math.min(dockApps.length, 4)}, minmax(0, 1fr))`}
		>
			{#each dockApps as app (app.id)}
				{@render appIcon(app, variant === 'android')}
			{/each}
		</div>
	{/if}
{/snippet}
