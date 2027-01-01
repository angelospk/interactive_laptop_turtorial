<script lang="ts">
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { FOCUS } from './kit';

	/** A 0–100 bar. The − and + do the same job for anyone who finds dragging hard. */
	let {
		label,
		value,
		min = 0,
		onset
	}: { label: string; value: number; min?: number; onset: (v: number) => void } = $props();

	const step = (by: number) => onset(Math.min(100, Math.max(min, value + by)));
	const button =
		'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--s-soft)] text-[var(--s-ink)] disabled:opacity-40';
</script>

<div class="px-4 py-3">
	<p class="flex items-center justify-between gap-3 text-[var(--s-ink)]">
		<span class="phone-text leading-tight [--phone-text-size:17px]">{label}</span>
		<span class="phone-text text-[var(--s-muted)] tabular-nums">{value}%</span>
	</p>
	<div class="mt-2 flex items-center gap-3">
		<button
			type="button"
			onclick={() => step(-10)}
			disabled={value <= min}
			aria-label={`${localize('Λιγότερο', 'Less')}: ${label}`}
			class={cn(button, FOCUS)}><Minus class="h-5 w-5" aria-hidden="true" /></button
		>
		<input
			type="range"
			{min}
			max="100"
			{value}
			oninput={(e) => onset(Number(e.currentTarget.value))}
			aria-label={label}
			class="h-11 min-w-0 flex-1 cursor-pointer accent-[var(--s-accent)]"
		/>
		<button
			type="button"
			onclick={() => step(10)}
			disabled={value >= 100}
			aria-label={`${localize('Περισσότερο', 'More')}: ${label}`}
			class={cn(button, FOCUS)}><Plus class="h-5 w-5" aria-hidden="true" /></button
		>
	</div>
</div>
