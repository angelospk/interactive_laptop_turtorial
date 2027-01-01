<script lang="ts">
	import { cn } from '$lib/utils';
	import { FOCUS, NOTE } from './kit';
	import type { Snippet } from 'svelte';

	/** An on/off setting. The whole line is the switch, so the target is as wide as the phone. */
	let {
		coachHint,
		label,
		name = label,
		note = '',
		on,
		onflip,
		lead
	}: {
		coachHint?: string;
		label: string;
		/** Spoken name, when it differs from the visible one. */
		name?: string;
		note?: string;
		on: boolean;
		onflip: (on: boolean) => void;
		lead?: Snippet;
	} = $props();

	const noteId = $props.id();
</script>

<button
	type="button"
	role="switch"
	aria-checked={on}
	aria-label={name}
	aria-describedby={note ? noteId : undefined}
	data-coach={coachHint}
	onclick={() => onflip(!on)}
	class={cn(
		'flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-left active:bg-[var(--s-soft)]',
		FOCUS
	)}
>
	{@render lead?.()}
	<span class="min-w-0 flex-1">
		<span class="phone-text block leading-tight text-[var(--s-ink)] [--phone-text-size:17px]"
			>{label}</span
		>
		{#if note}<span id={noteId} class={cn(NOTE, 'mt-0.5 block')}>{note}</span>{/if}
	</span>
	<span
		class={cn(
			'relative h-8 w-14 shrink-0 rounded-full transition-colors',
			on ? 'bg-[var(--s-on)]' : 'bg-[var(--s-off)]'
		)}
		aria-hidden="true"
	>
		<span
			class={cn(
				'absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-[left]',
				on ? 'left-7' : 'left-1'
			)}
		></span>
	</span>
</button>
