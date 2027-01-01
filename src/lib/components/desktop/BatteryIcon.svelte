<script lang="ts">
	/** A battery filled to the real charge; green while battery saver is on. */
	let {
		percent,
		saver = false,
		class: className = 'h-5 w-5'
	} = $props<{ percent: number; saver?: boolean; class?: string }>();

	const fill = $derived(Math.max(1, (Math.min(100, percent) / 100) * 13));
</script>

<svg
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.75"
	class={className}
	aria-hidden="true"
	data-battery-level={percent}
>
	<rect x="2" y="7" width="17" height="10" rx="2.5" />
	<path d="M21.5 10.5v3" stroke-linecap="round" />
	<rect
		x="4"
		y="9"
		width={fill}
		height="6"
		rx="1"
		stroke="none"
		fill={saver ? 'var(--win-good, #0f7b3f)' : 'currentColor'}
	/>
</svg>
