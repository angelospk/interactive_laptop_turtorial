<script lang="ts">
	import type { MacSimFolderItem } from '$lib/lessons/macSim';

	/** Finder's file and folder pictures, drawn as SVG so they look the same on every system. */
	let { kind, class: className = 'h-5 w-5' } = $props<{
		kind: MacSimFolderItem['kind'];
		class?: string;
	}>();

	const uid = $props.id();
	const BADGE: Partial<Record<MacSimFolderItem['kind'], { text: string; fill: string }>> = {
		pdf: { text: 'PDF', fill: '#e0342b' },
		archive: { text: 'ZIP', fill: '#7d7d85' }
	};
	const badge = $derived(BADGE[kind as MacSimFolderItem['kind']]);
</script>

<svg viewBox="0 0 48 48" class={className} aria-hidden="true">
	{#if kind === 'folder'}
		<defs>
			<linearGradient id={`${uid}-front`} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#7fd0fb" />
				<stop offset="1" stop-color="#3fa9ee" />
			</linearGradient>
		</defs>
		<path d="M3 13a4 4 0 0 1 4-4h11l5 5h18a4 4 0 0 1 4 4v8H3z" fill="#2f93d8" />
		<rect x="3" y="17" width="42" height="24" rx="4" fill={`url(#${uid}-front)`} />
		<path d="M5 18.5h38" stroke="#fff" stroke-opacity=".45" />
	{:else}
		<path
			d="M10 4h19l10 10v28a2.5 2.5 0 0 1-2.5 2.5h-26A2.5 2.5 0 0 1 8 42V6.500A2.5 2.5 0 0 1 10.5 4z"
			fill="#fff"
			stroke="#b9b9c0"
		/>
		<path d="M29 4v7.500a2.5 2.5 0 0 0 2.5 2.500H39z" fill="#e4e4e9" stroke="#b9b9c0" />
		{#if kind === 'image'}
			<rect x="12" y="18" width="23" height="19" rx="1.5" fill="#8fd0f7" />
			<circle cx="29" cy="23" r="2.6" fill="#ffd84d" />
			<path
				d="M12 33l7-7 6 6 3-3 7 6.500a1.5 1.5 0 0 1-1.5 1.500h-20A1.5 1.5 0 0 1 12 35.500z"
				fill="#4aa564"
			/>
		{:else if kind === 'sheet'}
			<rect x="12.5" y="19" width="22" height="18" fill="#fff" stroke="#2fa84f" />
			<rect x="12.5" y="19" width="22" height="4.5" fill="#2fa84f" />
			<path
				d="M12.5 28h22M12.5 32.500h22M20 23.500V37M27.5 23.500V37"
				stroke="#2fa84f"
				stroke-width=".9"
			/>
		{:else}
			<path
				d="M13.5 19h20M13.5 23h20M13.5 27h13"
				stroke="#b4b4bc"
				stroke-width="1.6"
				stroke-linecap="round"
			/>
		{/if}
		{#if badge}
			<rect x="8.5" y="31" width="30" height="10" fill={badge.fill} />
			<text
				x="23.5"
				y="38.8"
				text-anchor="middle"
				font-size="8"
				font-weight="700"
				font-family="system-ui, sans-serif"
				fill="#fff">{badge.text}</text
			>
		{/if}
	{/if}
</svg>
