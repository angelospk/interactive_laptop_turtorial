<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { createMacShell } from './macShell.svelte';
	import type { MacSize, MacWallpaper } from './macState.svelte';

	/**
	 * The Mac desktop shell: wallpaper + screen bezel. The menu bar, Dock, windows
	 * and Spotlight are placed inside by the lesson (MacSimLesson), the same way
	 * Desktop.svelte hosts the Windows chrome. `brightness` (from the host-owned
	 * machine state) dims the whole screen like the real brightness keys do.
	 */
	let {
		coaching,
		children,
		brightness = 100,
		dark = false,
		class: className
	} = $props<{
		coaching?: boolean;
		children?: Snippet;
		/** 10–100; anything below 100 draws a dim layer over the screen. */
		brightness?: number;
		/** System appearance: tints the wallpaper darker. */
		dark?: boolean;
		class?: string;
	}>();

	const uid = $props.id();
	// The menu bar hands over the machine; the desktop then shows its settings.
	const shell = createMacShell();
	const machine = $derived(shell.machine);

	const HILLS = [
		'M0 470C260 330 470 400 720 500S1240 640 1600 400V900H0z',
		'M0 610C300 700 520 480 860 560S1360 760 1600 580V900H0z',
		'M0 700C240 620 480 800 800 740S1380 640 1600 760V900H0z',
		'M0 850C360 740 620 900 980 840S1420 800 1600 850V900H0z'
	];
	/** Top and bottom colour of the sky, then of each hill from back to front. */
	const WALLPAPERS: Record<MacWallpaper, string[][]> = {
		hills: [
			['#1f5fae', '#f3b58e'],
			['#e58f86', '#b9639a'],
			['#a15aa8', '#6a4fb0'],
			['#5a57b8', '#3567c0'],
			['#2b4d9f', '#1d7fae']
		],
		sea: [
			['#14507f', '#bfe3ee'],
			['#6fb7cf', '#4a9abd'],
			['#3a8bb3', '#2476a3'],
			['#1f6a97', '#175784'],
			['#e2c99a', '#c9a870']
		],
		olive: [
			['#3f6274', '#e9d9a8'],
			['#a3ad7c', '#879562'],
			['#7c8d57', '#637745'],
			['#57703f', '#455d35'],
			['#3a5030', '#2a3d26']
		]
	};
	const NIGHT = [
		['#070b1f', '#2b2a5e'],
		['#2d2f6e', '#51306f'],
		['#1f2a63', '#3d2a66'],
		['#152150', '#2a2257'],
		['#0c1536', '#1b1940']
	];
	const layers = $derived(dark ? NIGHT : WALLPAPERS[machine?.wallpaper ?? 'hills']);

	/** The pointer really changes size on this screen; «Κανονικός» is the computer's own. */
	const POINTER_PX: Partial<Record<MacSize, number>> = { small: 14, large: 48 };
	const pointer = $derived.by(() => {
		const px = machine && POINTER_PX[machine.pointerSize];
		if (!px) return undefined;
		const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${px}' height='${px}' viewBox='4 2 17 19'><path d='M5 3l14 10-6 1 3 6-3 1.5-3-6-5 4z' fill='black' stroke='white' stroke-width='1.2' stroke-linejoin='round'/></svg>`;
		return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 2 2, default`;
	});

	const screenTime = () =>
		new Date().toLocaleTimeString(localize('el-GR', 'en-US'), {
			hour: '2-digit',
			minute: '2-digit',
			hour12: false
		});

	let desktop: HTMLElement;
	function closeScreen() {
		shell.screen = null;
		requestAnimationFrame(() =>
			desktop?.querySelector<HTMLElement>('[data-guide="mac-apple-menu"]')?.focus()
		);
	}
	const focusNow = (node: HTMLElement) => node.focus();

	const dim = $derived(Math.min(0.75, (100 - brightness) / 100));
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && shell.screen) closeScreen();
	}}
/>

<div
	bind:this={desktop}
	class={cn(
		// Sized by its container, not by a fixed 600px: the lesson shell now hands the
		// simulation whatever height the screen has, and a hardcoded height either
		// wasted it or pushed the Dock below the fold.
		'mac-desktop relative h-full max-h-full min-h-[18rem] w-full overflow-hidden rounded-[14px] border-[6px] border-[#1c1c1e] bg-[#1b1b3a] [font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif] shadow-2xl select-none',
		className
	)}
	data-mac-desktop
	data-guide="mac-desktop"
	data-contrast={machine?.increaseContrast || undefined}
	data-opaque={machine?.reduceTransparency || undefined}
	data-still={machine?.reduceMotion || undefined}
	data-pointer={pointer ? machine?.pointerSize : undefined}
	style:--mac-pointer={pointer}
>
	<!-- Wallpaper: a sky behind layered hills; dark at the top so the white menu bar text reads. -->
	<svg
		class="pointer-events-none absolute inset-0 h-full w-full"
		viewBox="0 0 1600 900"
		preserveAspectRatio="xMidYMid slice"
		aria-hidden="true"
	>
		<defs>
			{#each layers as stops, i (i)}
				<linearGradient id={`${uid}-${i}`} x1="0" y1="0" x2={i === 0 ? 0 : 1} y2="1">
					<stop offset="0" stop-color={stops[0]} />
					<stop offset="1" stop-color={stops[1]} />
				</linearGradient>
			{/each}
		</defs>
		<rect width="1600" height="900" fill={`url(#${uid}-0)`} />
		{#each HILLS as d, i (d)}
			<path {d} fill={`url(#${uid}-${i + 1})`} />
		{/each}
	</svg>

	<div class="contents" inert={shell.screen !== null}>
		{@render children?.()}
	</div>

	{#if shell.screen?.kind === 'about'}
		{@const app = shell.screen.app}
		<div class="absolute inset-0 z-50 flex items-center justify-center bg-black/25 p-3">
			<div
				class="max-h-full w-full max-w-sm overflow-y-auto rounded-[14px] bg-[#f4f4f6] p-5 text-center text-neutral-900 shadow-2xl"
				role="dialog"
				aria-modal="true"
				aria-labelledby={`${uid}-about`}
			>
				<h3 id={`${uid}-about`} class="text-lg font-bold">
					{app ?? localize('Mac εξάσκησης', 'Practice Mac')}
				</h3>
				<p class="mt-2 text-base leading-relaxed">
					{app
						? localize(
								'Σε πραγματικό Mac, εδώ γράφει την έκδοση του προγράμματος.',
								'On a real Mac, this shows the version of the app.'
							)
						: localize(
								'Σε πραγματικό Mac, εδώ γράφει το μοντέλο, τη μνήμη και την έκδοση του macOS. Αυτά ζητά συνήθως ο τεχνικός.',
								'On a real Mac, this shows the model, the memory and the macOS version. A technician usually asks for these.'
							)}
				</p>
				<button
					type="button"
					class="mt-4 min-h-11 w-full rounded-[8px] bg-[#0a60ff] px-4 text-base font-medium text-white focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:ring-offset-2 focus-visible:outline-none"
					data-coach={coaching
						? localize('Πατήστε για επιστροφή στο Mac.', 'Click to return to the Mac.')
						: undefined}
					onclick={closeScreen}
					{@attach focusNow}>{localize('Εντάξει', 'OK')}</button
				>
			</div>
		</div>
	{:else if shell.screen?.kind === 'sleep'}
		<button
			type="button"
			class="absolute inset-0 z-50 flex items-center justify-center bg-black p-6 text-center text-lg text-neutral-300"
			data-coach={coaching
				? localize('Πατήστε για επιστροφή στο Mac.', 'Click to return to the Mac.')
				: undefined}
			onclick={closeScreen}
			{@attach focusNow}
		>
			{localize(
				'Το Mac κοιμάται. Πάτησε οπουδήποτε για να ξυπνήσει.',
				'The Mac is asleep. Click anywhere to wake it.'
			)}
		</button>
	{:else if shell.screen?.kind === 'lock'}
		<div
			class="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/55 p-6 text-center text-white backdrop-blur-xl"
			role="dialog"
			aria-modal="true"
			aria-label={localize('Κλειδωμένη οθόνη', 'Locked screen')}
		>
			<p class="text-6xl font-semibold tabular-nums">{screenTime()}</p>
			<p class="max-w-sm text-base">
				{localize(
					'Σε πραγματικό Mac, εδώ γράφεις τον κωδικό του υπολογιστή σου. Στην εξάσκηση δεν χρειάζεται.',
					'On a real Mac, you type your computer password here. The exercise does not need one.'
				)}
			</p>
			<button
				type="button"
				class="min-h-11 rounded-full bg-white px-6 text-base font-semibold text-neutral-900 focus-visible:ring-4 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
				data-coach={coaching
					? localize('Πατήστε για επιστροφή στο Mac.', 'Click to return to the Mac.')
					: undefined}
				onclick={closeScreen}
				{@attach focusNow}>{localize('Ξεκλείδωμα', 'Unlock')}</button
			>
		</div>
	{/if}

	{#if machine?.nightShift}
		<div
			class="pointer-events-none absolute inset-0 z-[59] bg-[#ffb35c] opacity-35 mix-blend-multiply"
			data-night-shift
			aria-hidden="true"
		></div>
	{/if}

	{#if dim > 0}
		<div
			class="pointer-events-none absolute inset-0 z-[60] bg-black"
			style:opacity={dim}
			data-brightness-dim
			aria-hidden="true"
		></div>
	{/if}
</div>

<style>
	/* A size container, so a menu knows how tall the screen is and scrolls inside it. */
	.mac-desktop {
		container-type: size;
	}
	.mac-desktop[data-pointer],
	.mac-desktop[data-pointer] :global(:not(input, textarea)) {
		cursor: var(--mac-pointer) !important;
	}
	/* Accessibility → Display */
	.mac-desktop[data-contrast] :global([data-mac-window] :is(button, input, textarea, select)) {
		outline: 1px solid rgb(0 0 0 / 0.65);
		outline-offset: -1px;
	}
	.mac-desktop[data-contrast] :global([data-mac-window]) {
		box-shadow: 0 0 0 2px black;
	}
	.mac-desktop[data-opaque] :global([data-mac-glass]) {
		background-color: #55585f;
		backdrop-filter: none;
	}
	.mac-desktop[data-still] :global(*) {
		transition: none !important;
		animation: none !important;
	}
</style>
