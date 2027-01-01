<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { AppIcon } from '$lib/components/ui/app-icon';
	import type { MobileSimApp, MobileVariant } from '$lib/lessons/mobileSim';
	import PhoneWallpaper from './PhoneWallpaper.svelte';

	/**
	 * "Recent apps" system layer — the card carousel a learner opens to close an
	 * app that has frozen (CURRICULUM_PLAN §4γ «Όταν κάτι κόλλησε»). Semantic
	 * event (the one place an appId is carried, by design):
	 *   mobile-app-force-closed { appId }
	 *
	 * Dismissal works two ways that emit the SAME event: an accessible «Κλείσιμο»
	 * button (primary, senior-friendly) and swiping the card upward.
	 *
	 * iPhone, Samsung and stock Android line the cards up side by side; Xiaomi
	 * shows them two per row, as its phones do.
	 */
	let {
		coaching,
		apps,
		recentAppIds,
		frozenAppId = null,
		variant = 'android',
		onOpen,
		onDismiss,
		onClose
	}: {
		coaching?: boolean;
		apps: MobileSimApp[];
		recentAppIds: string[];
		/** App shown as «Δεν ανταποκρίνεται» (the one to close). */
		frozenAppId?: string | null;
		variant?: MobileVariant;
		/** Tapping a card's preview returns to that app. */
		onOpen: (appId: string) => void;
		onDismiss: (appId: string) => void;
		onClose: () => void;
	} = $props();

	// Cards still on screen (dismissing removes locally so the UI reacts).
	let visibleIds = $state<string[]>([...recentAppIds]);
	const cards = $derived(
		visibleIds
			.map((id) => apps.find((a) => a.id === id))
			.filter((a): a is MobileSimApp => Boolean(a))
	);

	// Swipe-up tracking per card. Deliberately NO pointer capture — capturing
	// the pointer on the card swallows the «Κλείσιμο» button's click.
	let dragId: string | null = $state(null);
	let startY = $state(0);
	let dragDy = $state(0);
	const SWIPE_THRESHOLD = 60;
	const isXiaomi = $derived(variant === 'xiaomi');

	function dismiss(appId: string) {
		visibleIds = visibleIds.filter((id) => id !== appId);
		onDismiss(appId);
	}

	function pointerDown(appId: string, e: PointerEvent) {
		dragId = appId;
		startY = e.clientY;
		dragDy = 0;
	}
	function pointerMove(e: PointerEvent) {
		if (dragId === null) return;
		dragDy = e.clientY - startY;
	}
	function pointerCancel() {
		// Gesture interrupted (e.g. system scroll takeover): reset, never dismiss.
		dragId = null;
		dragDy = 0;
	}
	function pointerUp(appId: string) {
		if (dragId === appId && dragDy < -SWIPE_THRESHOLD) dismiss(appId);
		dragId = null;
		dragDy = 0;
	}
</script>

<div
	data-testid="recent-apps"
	data-chrome="light"
	class="absolute inset-0 isolate z-10 flex flex-col overflow-hidden pt-[var(--sat)] pb-[var(--sab)] text-white"
>
	<div class="absolute -inset-6 -z-10 blur-lg brightness-[.45]"><PhoneWallpaper {variant} /></div>
	<div class="flex shrink-0 items-center justify-between px-4 pt-1">
		<h2 class="text-base font-semibold">{localize('Πρόσφατες εφαρμογές', 'Recent apps')}</h2>
		<button
			type="button"
			data-coach={coaching && !frozenAppId
				? localize('Κλείστε τις πρόσφατες εφαρμογές.', 'Close recent apps.')
				: undefined}
			onclick={onClose}
			aria-label={localize('Κλείσιμο πρόσφατων', 'Close recents')}
			data-phone-back
			class="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
		>
			<X class="h-5 w-5" aria-hidden="true" />
		</button>
	</div>

	{#if cards.length === 0}
		<p class="m-auto px-8 text-center text-base text-white/80">
			{localize('Καμία πρόσφατη εφαρμογή.', 'No recent apps.')}
		</p>
	{:else}
		<div
			class={cn(
				'min-h-0 flex-1',
				isXiaomi
					? 'grid grid-cols-2 content-start gap-x-3 gap-y-4 overflow-y-auto px-4 pt-3'
					: 'flex snap-x items-center gap-2.5 overflow-x-auto px-4'
			)}
		>
			{#each cards as app (app.id)}
				{@const frozen = app.id === frozenAppId}
				<!-- pan-x / no vertical pan: the upward swipe belongs to the card. -->
				<div
					data-testid={`recent-card-${app.id}`}
					class={cn(
						'flex shrink-0 flex-col gap-2',
						isXiaomi ? 'touch-pan-down' : 'w-[43%] touch-pan-x snap-center',
						dragId === app.id && 'opacity-70'
					)}
					style={dragId === app.id ? `transform: translateY(${Math.min(dragDy, 0)}px)` : ''}
					role="group"
					aria-label={app.label}
					onpointerdown={(e) => pointerDown(app.id, e)}
					onpointermove={pointerMove}
					onpointerup={() => pointerUp(app.id)}
					onpointercancel={pointerCancel}
				>
					<div class="flex min-h-10 items-center gap-2">
						<AppIcon
							id={app.id}
							kind={app.kind}
							emoji={app.icon}
							platform={variant}
							fallbackClass={app.color}
							class={cn(
								'h-8 w-8 shrink-0 text-lg',
								variant === 'android' ? 'rounded-full' : 'rounded-[10px]'
							)}
						/>
						<span class="min-w-0 truncate text-[15px] font-semibold">{app.label}</span>
					</div>
					<button
						type="button"
						aria-label={`${localize('Επιστροφή στην εφαρμογή', 'Return to')} ${app.label}`}
						onclick={() => onOpen(app.id)}
						class={cn(
							'relative block w-full overflow-hidden rounded-[22px] bg-[#f4f5f8] p-3.5 text-left shadow-xl focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none',
							isXiaomi ? 'h-36' : 'aspect-[9/15]'
						)}
					>
						<!-- Miniature of the app's screen -->
						<span class="block h-3 w-1/2 rounded-full bg-slate-300" aria-hidden="true"></span>
						{#each [0, 1, 2, 3, 4] as i (i)}
							<span class="mt-3 flex items-center gap-2" aria-hidden="true">
								<span class="h-6 w-6 shrink-0 rounded-full bg-slate-200"></span>
								<span class="h-2 flex-1 rounded-full bg-slate-200"></span>
							</span>
						{/each}
						{#if frozen}
							<span class="absolute inset-0 flex items-center justify-center bg-white/75 p-2">
								<span
									class="rounded-xl bg-white px-3 py-2 text-center text-sm font-semibold text-red-700 shadow-md"
									>{localize('Δεν ανταποκρίνεται', 'Not responding')}</span
								>
							</span>
						{/if}
					</button>
					<button
						type="button"
						data-coach={coaching && app.id === frozenAppId
							? localize('Κλείστε την εφαρμογή που κόλλησε.', 'Close the frozen app.')
							: undefined}
						onclick={() => dismiss(app.id)}
						aria-label={`${localize('Κλείσιμο', 'Close')} ${app.label}`}
						class="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-white/20 text-[15px] font-medium transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-white/30"
					>
						<X class="h-4 w-4" aria-hidden="true" />
						{localize('Κλείσιμο', 'Close')}
					</button>
				</div>
			{/each}
		</div>
		<p class="shrink-0 px-6 pt-2 text-center text-[15px] leading-snug text-white/90">
			{localize(
				'Σύρε μια κάρτα προς τα πάνω ή πάτησε «Κλείσιμο».',
				'Swipe a card up or tap “Close”.'
			)}
		</p>
	{/if}
</div>
