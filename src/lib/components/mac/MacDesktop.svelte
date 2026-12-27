<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	/**
	 * The Mac desktop shell: wallpaper + screen bezel. The menu bar, Dock, windows
	 * and Spotlight are placed inside by the lesson (MacSimLesson), the same way
	 * Desktop.svelte hosts the Windows chrome. `brightness` (from the host-owned
	 * machine state) dims the whole screen like the real brightness keys do.
	 */
	let {
		children,
		brightness = 100,
		dark = false,
		class: className
	} = $props<{
		children?: Snippet;
		/** 10–100; anything below 100 draws a dim layer over the screen. */
		brightness?: number;
		/** System appearance: tints the wallpaper darker. */
		dark?: boolean;
		class?: string;
	}>();

	const uid = $props.id();
	const HILLS = [
		'M0 470C260 330 470 400 720 500S1240 640 1600 400V900H0z',
		'M0 610C300 700 520 480 860 560S1360 760 1600 580V900H0z',
		'M0 700C240 620 480 800 800 740S1380 640 1600 760V900H0z',
		'M0 850C360 740 620 900 980 840S1420 800 1600 850V900H0z'
	];
	/** Top and bottom colour of the sky, then of each hill from back to front. */
	const layers = $derived(
		dark
			? [
					['#070b1f', '#2b2a5e'],
					['#2d2f6e', '#51306f'],
					['#1f2a63', '#3d2a66'],
					['#152150', '#2a2257'],
					['#0c1536', '#1b1940']
				]
			: [
					['#1f5fae', '#f3b58e'],
					['#e58f86', '#b9639a'],
					['#a15aa8', '#6a4fb0'],
					['#5a57b8', '#3567c0'],
					['#2b4d9f', '#1d7fae']
				]
	);

	const dim = $derived(Math.min(0.75, (100 - brightness) / 100));
</script>

<div
	class={cn(
		// Sized by its container, not by a fixed 600px: the lesson shell now hands the
		// simulation whatever height the screen has, and a hardcoded height either
		// wasted it or pushed the Dock below the fold.
		'relative h-full max-h-full min-h-[18rem] w-full overflow-hidden rounded-[14px] border-[6px] border-[#1c1c1e] bg-[#1b1b3a] [font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif] shadow-2xl select-none',
		className
	)}
	data-mac-desktop
	data-guide="mac-desktop"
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

	{@render children?.()}

	{#if dim > 0}
		<div
			class="pointer-events-none absolute inset-0 z-[60] bg-black"
			style:opacity={dim}
			data-brightness-dim
			aria-hidden="true"
		></div>
	{/if}
</div>
