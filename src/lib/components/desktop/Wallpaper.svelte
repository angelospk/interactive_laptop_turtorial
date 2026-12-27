<script lang="ts">
	/**
	 * A folded-ribbon flower in the spirit of the Windows 11 wallpaper, drawn as
	 * SVG (no network image) so every lesson looks the same offline and in tests.
	 */
	let { theme = 'bloom' } = $props<{ theme?: 'bloom' | 'dark' | 'sunset' }>();

	const PALETTES = {
		bloom: { sky: ['#0d56b3', '#4f9fe6', '#1b66c4'], petal: ['#d4efff', '#3f9bf5', '#0a3fae'] },
		dark: { sky: ['#05070d', '#101a30', '#070b16'], petal: ['#7db8ff', '#1f5fd6', '#081a4f'] },
		sunset: { sky: ['#4a2a63', '#c96f7d', '#7a3f6e'], petal: ['#ffe3bd', '#f08a6c', '#8a2f66'] }
	};
	const palette = $derived(PALETTES[theme as keyof typeof PALETTES]);
	const uid = $props.id();

	// Back to front: long outer petals first, short bright ones on top.
	const PETALS = [
		...[-78, 78, -52, 52, -26, 26, 0].map((angle) => ({ angle, scale: 1 })),
		...[-64, 64, -38, 38, -13, 13].map((angle) => ({ angle, scale: 0.74 })),
		...[-48, 48, -22, 22, 0].map((angle) => ({ angle, scale: 0.48 }))
	];
</script>

<svg
	class="pointer-events-none absolute inset-0 h-full w-full"
	viewBox="0 0 1600 900"
	preserveAspectRatio="xMidYMax slice"
	aria-hidden="true"
	data-wallpaper={theme}
>
	<defs>
		<linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stop-color={palette.sky[0]} />
			<stop offset=".55" stop-color={palette.sky[1]} />
			<stop offset="1" stop-color={palette.sky[2]} />
		</linearGradient>
		<linearGradient id={`${uid}-petal`} x1="0" y1="0" x2="1" y2=".9">
			<stop offset="0" stop-color={palette.petal[0]} />
			<stop offset=".42" stop-color={palette.petal[1]} />
			<stop offset="1" stop-color={palette.petal[2]} />
		</linearGradient>
		<linearGradient id={`${uid}-fold`} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#fff" stop-opacity=".6" />
			<stop offset="1" stop-color="#fff" stop-opacity="0" />
		</linearGradient>
		<radialGradient id={`${uid}-glow`}>
			<stop offset="0" stop-color={palette.petal[0]} stop-opacity=".55" />
			<stop offset="1" stop-color={palette.petal[0]} stop-opacity="0" />
		</radialGradient>
	</defs>
	<rect width="1600" height="900" fill={`url(#${uid}-sky)`} />
	<ellipse cx="800" cy="640" rx="760" ry="560" fill={`url(#${uid}-glow)`} />
	{#each PETALS as petal, i (i)}
		<g transform={`translate(800 900) rotate(${petal.angle}) scale(${petal.scale})`}>
			<path
				d="M0 40C-70-120-190-330-120-520-80-640 60-690 130-590 210-470 120-190 0 40Z"
				fill={`url(#${uid}-petal)`}
			/>
			<path
				d="M0 40C-30-150-80-360-20-520 10-600 80-640 130-590 60-600 20-540 8-450-10-300 10-120 0 40Z"
				fill={`url(#${uid}-fold)`}
			/>
		</g>
	{/each}
</svg>
