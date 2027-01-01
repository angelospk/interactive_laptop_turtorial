<script lang="ts">
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { onDestroy, type Snippet } from 'svelte';
	import Plane from '@lucide/svelte/icons/plane';
	import Flashlight from '@lucide/svelte/icons/flashlight';
	import Moon from '@lucide/svelte/icons/moon';
	import Bluetooth from '@lucide/svelte/icons/bluetooth';
	import Vibrate from '@lucide/svelte/icons/vibrate';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import type { PhoneState } from './phoneState.svelte';
	import { phoneTime } from './phoneTime';
	import './phoneText.css';
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Phone-screen simulation frame — the mobile counterpart of Desktop.svelte.
	 * Draws the device (metal rim, bezel, side buttons, Dynamic Island or punch
	 * hole) and the system chrome (status bar, navigation) around the lesson
	 * content (ROADMAP Φάση 2.5). iPhone and stock Android navigate with the
	 * bottom line; Samsung and Xiaomi show their three buttons.
	 *
	 * The screen is edge to edge, like the real thing: content runs under the
	 * status bar and the navigation, and pads itself with the safe-area variables
	 * `--sat` / `--sab`. A screen with a dark top marks itself
	 * `data-chrome="light"` and the clock, icons and navigation turn white
	 * (`light-top`: only the status bar, for apps with just a coloured header).
	 *
	 * The chrome is presentational, except that when the lesson hands over its
	 * `phone` state the status bar reflects it (Wi-Fi off, airplane mode, torch,
	 * battery) and the screen follows the brightness slider and the night light.
	 * Reading settings reach every app from here: text marked `phone-text` follows
	 * the letter size and bold text, the home grid follows easy mode.
	 */
	let {
		flat = false,
		coachHome,
		coachChord,
		coachRecents,
		coachPull,
		children,
		variant = 'android',
		time = phoneTime(new Date()),
		phone,
		onHome,
		onRecents,
		showSystemButtons = false,
		onSystemChord,
		onPullDown,
		class: className
	}: {
		/** A learner already holding a phone needs room for the app, not a second bezel. */
		flat?: boolean;
		coachHome?: boolean;
		coachChord?: string;
		coachRecents?: boolean;
		coachPull?: boolean;
		children?: Snippet;
		/** Which phone is drawn. */
		variant?: MobileVariant;
		/** Status-bar clock text. */
		time?: string;
		/** Host-owned phone state; the status bar and the dim layer read it. */
		phone?: PhoneState;
		/**
		 * When provided, the navigation works: "go home", and on Samsung/Xiaomi
		 * also "back". Otherwise it stays decorative.
		 */
		onHome?: () => void;
		/** When provided, the «recent apps» button is there and works. */
		onRecents?: () => void;
		/** Show the physical Power/Volume buttons on the bezel (screenshot lesson). */
		showSystemButtons?: boolean;
		/**
		 * Emitted when two hardware buttons are pressed "together" (canonical
		 * sorted `a+b` id, e.g. `power+volume-down`). MobileFrame stays
		 * presentational: it knows nothing about goals — the lesson decides what a
		 * chord means for the current platform.
		 */
		onSystemChord?: (chord: string) => void;
		/**
		 * When provided, the status bar becomes the «pull down» handle for quick
		 * settings: a downward swipe or a plain tap (senior-friendly) opens them.
		 */
		onPullDown?: () => void;
		class?: string;
	} = $props();

	const isIos = $derived(variant === 'ios');
	const isSamsung = $derived(variant === 'samsung');
	const isXiaomi = $derived(variant === 'xiaomi');

	// Senior-friendly chord: pressing one button "arms" it for a short window;
	// pressing a *different* button while armed counts as pressing both together.
	// This teaches the combination without demanding true simultaneous multitouch
	// on tiny bezel controls, and works with a keyboard (they are real buttons).
	const CHORD_WINDOW_MS = 1500;
	let armed: string | null = $state(null);
	let armTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(armTimer));

	function pressButton(id: string) {
		if (armed && armed !== id) {
			const chord = [armed, id].sort().join('+');
			clearTimeout(armTimer);
			armed = null;
			onSystemChord?.(chord);
			return;
		}
		// (Re-)arm this button and start the window.
		armed = id;
		clearTimeout(armTimer);
		armTimer = setTimeout(() => (armed = null), CHORD_WINDOW_MS);
	}

	const nextButton = $derived(
		coachChord &&
			(!armed
				? 'power'
				: coachChord
						.split('+')
						.find((key) => key !== armed && coachChord.split('+').includes(armed ?? '')))
	);
	const BUTTON_LABEL = $derived<Record<string, string>>({
		power: isIos
			? localize('Πλαϊνό κουμπί', 'Side button')
			: localize('Κουμπί λειτουργίας', 'Power button'),
		'volume-up': localize('Ένταση πάνω', 'Volume up'),
		'volume-down': localize('Ένταση κάτω', 'Volume down')
	});

	// The three-button order both brands ship with: recents, home, back.
	const threeButtons = $derived(isSamsung || isXiaomi);
	let screenEl: HTMLDivElement | undefined = $state();

	/** System «back»: the open screen's own back control if it has one, else home. */
	function goBack() {
		const own = screenEl?.querySelector<HTMLElement>('[data-phone-back]');
		if (own) own.click();
		else onHome?.();
	}

	// Below this width icons and keys would overlap, so the whole screen zooms out.
	const MIN_LAYOUT_WIDTH = 324;
	let frameWidth = $state(0);
	const fit = $derived(frameWidth ? Math.min(1, frameWidth / MIN_LAYOUT_WIDTH) : 1);

	let pullStartY: number | null = null;
	// A swipe already opened the panel; swallow the click that follows the pointerup.
	let swiped = false;

	// Status bar truth from the phone state (defaults: everything on, battery full).
	const wifiOn = $derived(phone ? phone.wifiOn : true);
	const airplane = $derived(phone ? phone.airplaneMode : false);
	const torch = $derived(phone ? phone.torchOn : false);
	const battery = $derived(phone ? phone.batteryPercent : 100);
	const dim = $derived(phone ? Math.min(0.75, (100 - phone.brightness) / 100) : 0);
	const warm = $derived(phone ? phone.nightMode : false);
	// One icon at most: do not disturb says more than a silent ringer.
	const quiet = $derived(
		!phone
			? null
			: phone.doNotDisturb
				? { id: 'dnd', icon: Moon }
				: phone.ringMode === 'vibrate'
					? { id: 'vibrate', icon: Vibrate }
					: phone.ringMode === 'silent'
						? { id: 'silent', icon: VolumeX }
						: null
	);
	const showPercent = $derived(phone ? phone.batteryPercentShown : true);
	const pullLabel = $derived(
		isIos
			? localize('Κέντρο ελέγχου', 'Control Center')
			: localize('Γρήγορες ρυθμίσεις', 'Quick Settings')
	);
</script>

{#snippet hardware(id: string, place: string)}
	{#if showSystemButtons}
		<!-- Screenshot lesson: real buttons. The visible key is slim, the hit area is not. -->
		<button
			type="button"
			data-testid={`bezel-${id}`}
			data-guide={`bezel-${id}`}
			data-armed={armed === id}
			data-coach={id === nextButton
				? localize(`Πατήστε ${BUTTON_LABEL[id]}.`, `Press ${BUTTON_LABEL[id]}.`)
				: undefined}
			onclick={() => pressButton(id)}
			aria-label={BUTTON_LABEL[id]}
			aria-pressed={armed === id}
			class={cn(
				'group absolute z-20 flex w-7 rounded-md focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none',
				place,
				place.includes('left') ? '-ml-3 justify-start' : '-mr-3 justify-end'
			)}
		>
			<span
				aria-hidden="true"
				class={cn(
					'h-full w-3 rounded-[4px] bg-slate-600 shadow-md ring-1 ring-slate-800 transition group-hover:bg-slate-500',
					armed === id && 'bg-emerald-400 ring-2 ring-emerald-500'
				)}
			></span>
		</button>
	{:else}
		<span
			aria-hidden="true"
			class={cn(
				'key absolute w-[5px] rounded-[2px]',
				place,
				place.includes('left') ? '-ml-[3px]' : '-mr-[3px]'
			)}
		></span>
	{/if}
{/snippet}

{#snippet statusContent()}
	<span
		class={cn('tabular-nums', isIos ? 'pl-4 text-[16px] font-semibold' : 'text-[13px] font-medium')}
		>{time}{#if isIos && quiet}{@render quietGlyph('ml-1 mb-0.5 inline h-3.5 w-3.5')}{/if}</span
	>
	<span
		class={cn('flex items-center', isIos ? 'gap-[5px] pr-1' : 'gap-1')}
		data-testid="mobile-status-icons"
	>
		{#if torch}
			<Flashlight class="h-3.5 w-3.5 text-amber-500" aria-hidden="true" data-status="torch" />
		{/if}
		{#if quiet && !isIos}{@render quietGlyph('h-3.5 w-3.5')}{/if}
		{#if phone?.bluetoothOn && !isIos}
			<Bluetooth class="h-3.5 w-3.5" aria-hidden="true" data-status="bluetooth" />
		{/if}
		{#if airplane}
			<Plane class="h-3.5 w-3.5" aria-hidden="true" data-status="airplane" />
		{:else}
			{#if wifiOn && !isIos}{@render wifiGlyph()}{/if}
			<svg viewBox="0 0 18 12" class="h-[11px]" fill="currentColor" aria-hidden="true">
				<rect x="0" y="8" width="3" height="4" rx="1" />
				<rect x="5" y="5.5" width="3" height="6.5" rx="1" />
				<rect x="10" y="3" width="3" height="9" rx="1" />
				<rect x="15" y="0" width="3" height="12" rx="1" opacity=".35" />
			</svg>
			{#if wifiOn && isIos}{@render wifiGlyph()}{/if}
		{/if}
		{#if variant === 'android' && showPercent}
			<span class="text-[12px] tabular-nums" aria-hidden="true">{battery}%</span>
		{/if}
		{#if isIos || threeButtons}
			<!-- iOS, One UI and HyperOS write the percentage inside the battery. -->
			<span
				role="img"
				aria-label={`${localize('Μπαταρία', 'Battery')} ${battery}%`}
				class={cn(
					'relative ml-px flex h-[14px] w-[27px] items-center justify-center overflow-hidden text-[10.5px] leading-none font-bold tabular-nums',
					isXiaomi ? 'rounded-[4px]' : isSamsung ? 'rounded-full' : 'rounded-[4.5px]'
				)}
			>
				<span class="absolute inset-0 bg-current opacity-40"></span>
				<span
					class={cn('absolute inset-y-0 left-0', battery < 20 ? 'bg-red-500' : 'bg-current')}
					style:width={`${battery}%`}
				></span>
				{#if showPercent}<span class="battery-text relative">{battery}</span>{/if}
			</span>
		{:else}
			<span
				role="img"
				aria-label={`${localize('Μπαταρία', 'Battery')} ${battery}%`}
				class="relative inline-block h-[14px] w-[9px] rounded-[2px] border border-current"
			>
				<span
					class={cn('absolute inset-x-0 bottom-0', battery < 20 ? 'bg-red-500' : 'bg-current')}
					style:height={`${battery}%`}
				></span>
			</span>
		{/if}
	</span>
{/snippet}

{#snippet quietGlyph(size: string)}
	{#if quiet}<quiet.icon class={size} aria-hidden="true" data-status={quiet.id} />{/if}
{/snippet}

{#snippet wifiGlyph()}
	<svg
		viewBox="0 0 18 13"
		class="h-[11.5px]"
		fill="currentColor"
		aria-hidden="true"
		data-status="wifi"
	>
		<path
			d="M9 2.4c2.5 0 4.8 1 6.5 2.6l1.3-1.4A11.3 11.3 0 0 0 9 .5 11.3 11.3 0 0 0 1.2 3.6L2.5 5A9.4 9.4 0 0 1 9 2.4z"
		/>
		<path d="M9 6.5c1.4 0 2.7.5 3.7 1.4L14 6.5a7.4 7.4 0 0 0-10 0l1.3 1.4c1-.9 2.3-1.4 3.7-1.4z" />
		<path d="M9 9.3c-.9 0-1.7.3-2.3.9L9 12.6l2.3-2.4c-.6-.6-1.4-.9-2.3-.9z" />
	</svg>
{/snippet}

{#snippet recentsGlyph()}
	{#if isSamsung}
		<span class="flex gap-[5px]" aria-hidden="true">
			{#each [0, 1, 2] as i (i)}<span class="h-[15px] w-[2px] rounded-full bg-current"
				></span>{/each}
		</span>
	{:else}
		<span class="h-[14px] w-[14px] rounded-[3px] border-2 border-current" aria-hidden="true"></span>
	{/if}
{/snippet}

{#snippet homeGlyph()}
	<span
		data-testid="mobile-home-indicator"
		aria-hidden="true"
		class={cn(
			isSamsung
				? 'h-[17px] w-[17px] rounded-[6px] border-2 border-current'
				: isXiaomi
					? 'h-[16px] w-[16px] rounded-full border-2 border-current'
					: cn('mb-2 self-end rounded-full bg-current', isIos ? 'h-[5px] w-[134px]' : 'h-1 w-28')
		)}
	></span>
{/snippet}

{#snippet backGlyph()}
	<svg viewBox="0 0 16 16" class="h-4 w-4" aria-hidden="true">
		{#if isSamsung}
			<path
				d="M11 2 5 8l6 6"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		{:else}
			<path
				d="M12.5 2.5v11L3 8z"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linejoin="round"
			/>
		{/if}
	</svg>
{/snippet}

<div
	bind:clientWidth={frameWidth}
	data-testid="mobile-frame"
	class:flat
	class:app-only={flat && !onPullDown}
	data-variant={variant}
	data-bold={phone?.boldText || undefined}
	data-easy={phone?.easyMode || undefined}
	data-still={phone?.reduceMotion || undefined}
	style:--phone-text={phone?.textScale}
	class={cn(
		'phone relative mx-auto aspect-[9/19.5] w-[calc(100%-1.25rem)] max-w-[22rem] select-none',
		isIos
			? '[font-family:-apple-system,BlinkMacSystemFont,Inter,system-ui,sans-serif]'
			: '[font-family:Roboto,system-ui,sans-serif]',
		className
	)}
	role="group"
	aria-label={isIos
		? localize('Προσομοίωση οθόνης iPhone', 'iPhone screen simulation')
		: isSamsung
			? localize('Προσομοίωση οθόνης Samsung', 'Samsung screen simulation')
			: isXiaomi
				? localize('Προσομοίωση οθόνης Xiaomi', 'Xiaomi screen simulation')
				: localize('Προσομοίωση οθόνης Android', 'Android screen simulation')}
>
	<!-- Side keys where each phone has them: iPhone (and the shipped Android
	     lesson's wording) volume left, Samsung and Xiaomi everything right. -->
	{#if threeButtons}
		{@render hardware('volume-up', 'right-0 top-[19%] h-[7%]')}
		{@render hardware('volume-down', 'right-0 top-[27%] h-[7%]')}
		{@render hardware('power', 'right-0 top-[37%] h-[8%]')}
	{:else}
		{#if isIos}
			<span
				class="key absolute top-[15%] left-0 -ml-[3px] h-[4%] w-[5px] rounded-[2px]"
				aria-hidden="true"
			></span>
		{/if}
		{@render hardware('volume-up', 'left-0 top-[22%] h-[7.5%]')}
		{@render hardware('volume-down', 'left-0 top-[31%] h-[7.5%]')}
		{@render hardware('power', 'right-0 top-[25%] h-[11%]')}
	{/if}

	<div class="rim absolute inset-0" style:zoom={fit}>
		<div class="glass relative h-full overflow-hidden bg-white">
			<!-- z-0 keeps app layers below the system chrome. -->
			<div
				bind:this={screenEl}
				data-testid="mobile-screen"
				data-guide="phone-screen"
				class="absolute inset-0 z-0 overflow-y-auto"
				style:filter={phone?.highContrast ? 'contrast(1.35)' : undefined}
			>
				{@render children?.()}
			</div>

			{#if onPullDown}
				<!-- The status bar is also the quick-settings pull-down handle. -->
				<button
					type="button"
					aria-label={pullLabel}
					data-coach={coachPull
						? localize('Πατήστε την επάνω γραμμή.', 'Tap the status bar.')
						: undefined}
					data-guide="phone-statusbar"
					data-testid="mobile-statusbar"
					onclick={() => {
						if (swiped) {
							swiped = false;
							return;
						}
						onPullDown?.();
					}}
					onpointerdown={(e) => {
						// Capture so the release still reaches us after the finger slides down off the bar.
						e.currentTarget.setPointerCapture(e.pointerId);
						pullStartY = e.clientY;
					}}
					onpointerup={(e) => {
						swiped = pullStartY !== null && e.clientY - pullStartY > 20;
						if (swiped) onPullDown?.();
						pullStartY = null;
					}}
					class="chrome status absolute inset-x-0 z-10 cursor-grab touch-none focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none focus-visible:ring-inset"
					title={isIos
						? localize('Σύρε προς τα κάτω για το Κέντρο ελέγχου', 'Swipe down for Control Center')
						: localize(
								'Σύρε προς τα κάτω για τις γρήγορες ρυθμίσεις',
								'Swipe down for Quick Settings'
							)}
				>
					{@render statusContent()}
				</button>
			{:else}
				<div
					data-testid="mobile-statusbar"
					class="chrome status pointer-events-none absolute inset-x-0 z-10"
				>
					{@render statusContent()}
				</div>
			{/if}

			<!-- Front camera: Dynamic Island or punch hole -->
			<span
				aria-hidden="true"
				data-testid="mobile-front-camera"
				class={cn(
					'pointer-events-none absolute left-1/2 z-20 flex -translate-x-1/2 items-center justify-end rounded-full bg-black',
					isIos
						? 'top-[11px] h-[29px] w-[98px] pr-2'
						: isXiaomi
							? 'top-[11px] h-3 w-3'
							: 'top-[9px] h-4 w-4'
				)}
			>
				<span
					class={cn(
						'rounded-full bg-[radial-gradient(circle_at_40%_35%,#3d4c78,#0b0f1c_70%)]',
						isIos ? 'h-3 w-3' : 'm-auto h-1/2 w-1/2'
					)}
				></span>
			</span>

			{#if threeButtons}
				<div
					class="chrome nav absolute inset-x-0 z-10 grid grid-cols-3"
					data-testid="mobile-nav-buttons"
				>
					{#if onRecents}
						<button
							type="button"
							data-testid="mobile-recents-button"
							data-coach={coachRecents
								? localize('Ανοίξτε τις πρόσφατες εφαρμογές.', 'Open recent apps.')
								: undefined}
							onclick={onRecents}
							aria-label={localize('Πρόσφατες εφαρμογές', 'Recent apps')}
							class="nav-button">{@render recentsGlyph()}</button
						>
					{:else}
						<span class="nav-button">{@render recentsGlyph()}</span>
					{/if}
					{#if onHome}
						<button
							type="button"
							data-coach-clip="common.coach.home"
							data-coach={coachHome
								? localize('Γυρίστε στην αρχική οθόνη.', 'Return to the home screen.')
								: undefined}
							onclick={onHome}
							aria-label={localize('Αρχική οθόνη', 'Home screen')}
							data-guide="phone-home"
							class="nav-button">{@render homeGlyph()}</button
						>
						<button
							type="button"
							onclick={goBack}
							aria-label={localize('Πίσω', 'Back')}
							class="nav-button">{@render backGlyph()}</button
						>
					{:else}
						<span class="nav-button">{@render homeGlyph()}</span>
						<span class="nav-button">{@render backGlyph()}</span>
					{/if}
				</div>
			{:else}
				<div
					class="chrome nav pointer-events-none absolute inset-x-0 z-10 flex items-end justify-center"
				>
					{#if onHome}
						<button
							type="button"
							data-coach-clip="common.coach.home"
							data-coach={coachHome
								? localize('Γυρίστε στην αρχική οθόνη.', 'Return to the home screen.')
								: undefined}
							onclick={onHome}
							aria-label={localize('Αρχική οθόνη', 'Home screen')}
							data-guide="phone-home"
							class="pointer-events-auto flex h-11 justify-center rounded-xl px-6 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
							>{@render homeGlyph()}</button
						>
					{:else}
						<span class="flex h-11 px-6">{@render homeGlyph()}</span>
					{/if}
					{#if onRecents}
						<button
							type="button"
							data-testid="mobile-recents-button"
							data-coach={coachRecents
								? localize('Ανοίξτε τις πρόσφατες εφαρμογές.', 'Open recent apps.')
								: undefined}
							onclick={onRecents}
							aria-label={localize('Πρόσφατες εφαρμογές', 'Recent apps')}
							class="pointer-events-auto absolute right-3 bottom-0 flex h-11 w-11 items-center justify-center rounded-xl focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
							>{@render recentsGlyph()}</button
						>
					{/if}
				</div>
			{/if}

			{#if warm}
				<div
					class="pointer-events-none absolute inset-0 z-30 bg-[#ff9d2e] mix-blend-multiply"
					style:opacity={(phone?.warmth ?? 50) / 250}
					data-night-light
					aria-hidden="true"
				></div>
			{/if}
			<!-- Brightness: dims everything inside the bezel, never blocks taps. -->
			{#if dim > 0}
				<div
					class="pointer-events-none absolute inset-0 z-40 bg-black"
					style:opacity={dim}
					data-brightness-dim
					aria-hidden="true"
				></div>
			{/if}
		</div>
	</div>
</div>

<style>
	.phone {
		--radius: 2.4rem;
		--rim: linear-gradient(135deg, #6f737b, #2b2d32 30%, #191a1d 70%, #5c6068);
		--key: #3a3c42;
		--bezel: 8px;
		--sat: 36px;
		--sab: 40px;
		--chrome-fg: #101318;
		--chrome-bg: #fff;
	}
	.phone[data-variant='ios'] {
		--radius: 3.5rem;
		--rim: linear-gradient(135deg, #d9d2c7, #8f887d 28%, #6d675e 70%, #c9c1b4);
		--key: #8f887d;
		--sat: 52px;
	}
	.phone[data-variant='samsung'] {
		--radius: 2.25rem;
		--rim: linear-gradient(135deg, #cfd4de, #7f8796 28%, #5b6270 70%, #bcc3cf);
		--key: #7f8796;
		--bezel: 6px;
		--sab: 48px;
	}
	.phone[data-variant='xiaomi'] {
		--radius: 2.75rem;
		--rim: linear-gradient(135deg, #4d5157, #202226 30%, #121315 70%, #44484e);
		--key: #2a2c31;
		--bezel: 7px;
		--sab: 48px;
	}
	/* A dark screen asks for white system icons; `light-top` for the status bar only. */
	.phone:has(:global([data-chrome='light'])) {
		--chrome-fg: #fff;
		--chrome-bg: #101318;
	}
	.phone:has(:global([data-chrome='light-top'])) .status {
		--chrome-fg: #fff;
		--chrome-bg: #101318;
	}
	.phone[data-easy] :global([data-home-grid]) {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		row-gap: 1rem;
	}
	.phone[data-easy] :global([data-home-grid] [data-app-icon]) {
		zoom: 1.25;
	}
	.phone[data-still] :global(*) {
		transition: none !important;
		animation: none !important;
	}
	.rim {
		padding: 3px;
		border-radius: var(--radius);
		background: var(--rim);
		box-shadow:
			0 24px 48px -16px rgb(15 23 42 / 0.45),
			0 6px 14px rgb(15 23 42 / 0.18);
	}
	.phone.flat {
		--bezel: 0px;
		--radius: 0.8rem;
		--sat: 32px;
		width: 100%;
		max-width: 32rem;
		aspect-ratio: auto;
		flex: 1;
		min-height: 340px;
		margin-block: 0;
	}
	/* Keep the entire hit area of the home button separate from the app.
	   Otherwise a short screen can send a tap on a highlighted answer home. */
	.flat .nav {
		height: max(48px, 2.75rem);
		background: var(--chrome-bg);
	}
	.flat [data-testid='mobile-screen'] {
		bottom: max(48px, 2.75rem);
		--sab: 0px;
	}
	.flat .rim {
		padding: 0;
		box-shadow: 0 0 0 1px #bfc9d7;
	}
	/* A physical phone already has a clock and battery reading. Keep a second
	   status bar only when opening quick settings is the action being taught. */
	.phone.app-only {
		--sat: 0px;
	}
	.app-only .status {
		display: none;
	}
	.flat .key,
	.flat [data-testid='mobile-front-camera'] {
		display: none;
	}
	.glass {
		box-sizing: border-box;
		border: var(--bezel) solid #050506;
		border-radius: calc(var(--radius) - 3px);
	}
	.key {
		background: var(--key);
	}
	.chrome {
		color: var(--chrome-fg);
	}
	.status {
		top: 0;
		height: var(--sat);
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-inline: 18px;
	}
	.nav {
		bottom: 0;
		height: var(--sab);
	}
	.nav-button {
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 12px;
	}
	.nav-button:focus-visible {
		outline: 3px solid #60a5fa;
		outline-offset: -4px;
	}
	button.nav-button:active {
		background: rgb(127 127 127 / 0.25);
	}
	.battery-text {
		color: var(--chrome-bg);
	}
</style>
