<script lang="ts">
	/**
	 * The inside of a window, drawn small: the layout a learner knows from each
	 * program (Word's page, Excel's grid, the mail list). Used for the Task View
	 * thumbnails. It is a drawing of the program, not of the learner's own work.
	 */
	let { id } = $props<{ id: string }>();

	const range = (n: number) => Array.from({ length: n }, (_, i) => i);
</script>

{#snippet line(x: number, y: number, w: number, color = '#c3cbd4', h = 4)}
	<rect {x} {y} width={w} height={h} rx={h / 2} fill={color} />
{/snippet}

<svg
	viewBox="0 0 320 176"
	preserveAspectRatio="xMidYMin slice"
	class="h-full w-full"
	aria-hidden="true"
	data-window-sketch={id}
>
	<rect width="320" height="176" fill="#fff" />
	{#if id === 'word'}
		<rect width="320" height="176" fill="#e6e8eb" />
		<rect width="320" height="16" fill="#2b579a" />
		<rect y="16" width="320" height="20" fill="#f5f6f7" />
		{#each range(7) as i (i)}{@render line(14 + i * 22, 23, 12, '#8d99a6', 6)}{/each}
		<rect x="70" y="48" width="180" height="140" fill="#fff" />
		{@render line(92, 66, 80, '#4a5563', 6)}
		{#each [136, 128, 136, 90, 132, 110] as w, i (i)}{@render line(92, 84 + i * 14, w)}{/each}
	{:else if id === 'excel'}
		<rect width="320" height="16" fill="#15834a" />
		<rect y="16" width="320" height="20" fill="#f5f6f7" />
		<rect y="36" width="320" height="14" fill="#e9ecef" />
		<rect y="36" width="28" height="140" fill="#e9ecef" />
		<path
			d="M28 36v140M86 36v140M144 36v140M202 36v140M260 36v140M0 50h320M0 68h320M0 86h320M0 104h320M0 122h320M0 140h320M0 158h320"
			stroke="#cfd5db"
		/>
		{#each range(5) as i (i)}
			{@render line(34, 57 + i * 18, 40, '#7d8894')}
			{@render line(104, 57 + i * 18, 32, '#a9b3bd')}
		{/each}
		<rect x="86" y="50" width="58" height="18" fill="none" stroke="#15834a" stroke-width="2.5" />
	{:else if id === 'explorer'}
		<rect width="320" height="26" fill="#f3f5f8" />
		<rect x="60" y="7" width="160" height="12" rx="3" fill="#fff" stroke="#d3d9df" />
		<rect y="26" width="78" height="150" fill="#f8fafc" />
		{#each ['#f9b91f', '#1683d8', '#2f9e6b', '#5f45c4', '#f9b91f'] as color, i (i)}
			<rect x="12" y={38 + i * 20} width="9" height="9" rx="2" fill={color} />
			{@render line(27, 41 + i * 20, 38)}
		{/each}
		{#each range(8) as i (i)}
			<g transform={`translate(${96 + (i % 4) * 54} ${40 + Math.floor(i / 4) * 60})`}>
				<path d="M0 4a3 3 0 0 1 3-3h9l4 4h14a3 3 0 0 1 3 3v4H0z" fill="#e39a12" />
				<rect y="8" width="33" height="20" rx="2.5" fill="#fbc93f" />
				{@render line(3, 36, 27)}
			</g>
		{/each}
	{:else if id === 'browser'}
		<rect width="320" height="36" fill="#e8ecf1" />
		<rect x="8" y="5" width="84" height="14" rx="4" fill="#fff" />
		<rect y="17" width="320" height="20" fill="#fff" />
		<rect x="44" y="20" width="232" height="13" rx="6.5" fill="#eef1f5" />
		<rect x="40" y="52" width="240" height="46" rx="5" fill="#cfe4f8" />
		{@render line(56, 66, 96, '#3f77ad', 7)}
		{@render line(56, 80, 64, '#7aa6cf')}
		{#each range(3) as i (i)}
			<rect x={40 + i * 84} y="110" width="72" height="34" rx="4" fill="#eef1f5" />
			{@render line(40 + i * 84, 151, 58)}
			{@render line(40 + i * 84, 160, 42)}
		{/each}
	{:else if id === 'email'}
		<rect width="320" height="20" fill="#1784dd" />
		<rect y="20" width="58" height="156" fill="#f3f5f8" />
		{#each range(4) as i (i)}{@render line(12, 36 + i * 18, 34)}{/each}
		<path d="M158 20v156" stroke="#dbe0e6" />
		<rect x="58" y="20" width="100" height="36" fill="#dcebf9" />
		{#each range(4) as i (i)}
			<circle
				cx="73"
				cy={38 + i * 36}
				r="7"
				fill={['#1784dd', '#2f9e6b', '#e08a3c', '#5f45c4'][i]}
			/>
			{@render line(86, 31 + i * 36, 52, '#6b7682')}
			{@render line(86, 41 + i * 36, 62)}
		{/each}
		{@render line(174, 36, 96, '#4a5563', 6)}
		{#each [124, 116, 126, 82] as w, i (i)}{@render line(174, 58 + i * 14, w)}{/each}
	{:else if id === 'settings'}
		<rect width="320" height="176" fill="#f5f7fa" />
		<circle cx="22" cy="22" r="9" fill="#2c8be0" />
		{@render line(38, 20, 40, '#6b7682')}
		{#each range(6) as i (i)}{@render line(16, 46 + i * 18, 62)}{/each}
		{@render line(106, 18, 80, '#4a5563', 7)}
		{#each range(4) as i (i)}
			<rect x="106" y={38 + i * 32} width="198" height="26" rx="4" fill="#fff" stroke="#e1e6eb" />
			{@render line(120, 49 + i * 32, 84)}
			<rect
				x="270"
				y={45 + i * 32}
				width="22"
				height="12"
				rx="6"
				fill={i % 2 ? '#b6bec7' : '#0067c0'}
			/>
			<circle cx={i % 2 ? 276 : 286} cy={51 + i * 32} r="4" fill="#fff" />
		{/each}
	{:else if id === 'viber' || id === 'meeting'}
		<rect width="320" height="176" fill={id === 'viber' ? '#3d2d86' : '#1f2937'} />
		<circle cx="160" cy="62" r="22" fill="#fff" opacity=".9" />
		<path d="M118 128c0-26 18-38 42-38s42 12 42 38z" fill="#fff" opacity=".9" />
		<rect x="244" y="14" width="62" height="40" rx="5" fill="#fff" opacity=".25" />
		<circle cx="132" cy="152" r="11" fill="#fff" opacity=".35" />
		<circle cx="160" cy="152" r="11" fill="#d13438" />
		<circle cx="188" cy="152" r="11" fill="#fff" opacity=".35" />
	{:else if id === 'taskmanager'}
		<rect width="320" height="24" fill="#f3f5f8" />
		{@render line(14, 10, 70, '#6b7682')}
		{#each range(7) as i (i)}
			<rect x="14" y={34 + i * 20} width="9" height="9" rx="2" fill="#2b6ea8" />
			{@render line(30, 37 + i * 20, 90)}
			<rect x="190" y={30 + i * 20} width="52" height="16" fill="#fff1c9" />
			<rect x="246" y={30 + i * 20} width="60" height="16" fill={i < 2 ? '#ffd98a' : '#fff1c9'} />
		{/each}
	{:else}
		<rect x="60" y="34" width="200" height="108" rx="6" fill="#f3f5f8" stroke="#dbe0e6" />
		{@render line(80, 54, 100, '#4a5563', 7)}
		{@render line(80, 74, 150)}
		<rect x="80" y="92" width="160" height="9" rx="4.5" fill="#dbe0e6" />
		<rect x="80" y="92" width="96" height="9" rx="4.5" fill="#0067c0" />
		<rect x="188" y="114" width="52" height="16" rx="3" fill="#0067c0" />
	{/if}
</svg>
