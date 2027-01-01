<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { cn } from '$lib/utils';
	import type { Component } from 'svelte';
	import type { MobileVariant } from '$lib/lessons/mobileSim';
	import { FOCUS } from './kit';

	/** One line of a menu: it opens another page. iPhone writes the value on the right, Android under the name. */
	let {
		coachHint,
		id,
		label,
		value = '',
		variant,
		icon: Icon,
		tint = '',
		onclick
	}: {
		coachHint?: string;
		id: string;
		label: string;
		value?: string;
		variant: MobileVariant;
		icon?: Component<{ class?: string; 'aria-hidden'?: 'true' }>;
		tint?: string;
		onclick: () => void;
	} = $props();

	const isIos = $derived(variant === 'ios');
</script>

<button
	type="button"
	data-coach={coachHint}
	{onclick}
	data-settings-row={id}
	data-guide={`phone-settings-${id}`}
	class={cn(
		'flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-left transition active:bg-[var(--s-soft)]',
		FOCUS
	)}
>
	{#if Icon}
		<span
			class={cn(
				'flex h-8 w-8 shrink-0 items-center justify-center text-white',
				tint,
				isIos ? 'rounded-[8px]' : variant === 'xiaomi' ? 'rounded-[10px]' : 'rounded-full'
			)}
		>
			<Icon class="h-[18px] w-[18px]" aria-hidden="true" />
		</span>
	{/if}
	<!-- iPhone: the value drops to its own line when both do not fit. -->
	<span
		class={cn(
			'min-w-0 flex-1',
			isIos && 'flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5'
		)}
	>
		<span class="phone-text block leading-tight text-[var(--s-ink)] [--phone-text-size:17px]"
			>{label}</span
		>
		{#if value}<span
				class="phone-text block leading-tight text-[var(--s-muted)] [--phone-text-size:15px]"
				>{value}</span
			>{/if}
	</span>
	{#if variant !== 'samsung'}
		<ChevronRight class="h-5 w-5 shrink-0 text-[var(--s-muted)]" aria-hidden="true" />
	{/if}
</button>
