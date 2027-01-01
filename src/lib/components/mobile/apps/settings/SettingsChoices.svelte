<script lang="ts" generics="T extends string | number">
	import { localize } from '$lib/i18n/ui';
	import Check from '@lucide/svelte/icons/check';
	import { cn } from '$lib/utils';
	import { CARD, FOCUS } from './kit';

	/** Pick one of a few; the chosen line is ticked. */
	let {
		coachId,
		heading = '',
		options,
		value,
		onpick
	}: {
		coachId?: string;
		heading?: string;
		options: { id: T; label: string; class?: string }[];
		value: T;
		onpick: (id: T) => void;
	} = $props();
</script>

{#if heading}
	<h3
		class="phone-text px-[calc(var(--s-gap)+1rem)] pt-2 font-medium text-[var(--s-muted)] [--phone-text-size:15px]"
	>
		{heading}
	</h3>
{/if}
<div class={CARD} role="group" aria-label={heading || undefined}>
	{#each options as o (o.id)}
		<button
			type="button"
			aria-pressed={value === o.id}
			data-coach={coachId === o.id
				? localize(`Επιλέξτε «${o.label}».`, `Choose ${o.label}.`)
				: undefined}
			onclick={() => onpick(o.id)}
			class={cn(
				'flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left active:bg-[var(--s-soft)]',
				FOCUS
			)}
		>
			<span
				class={cn(
					'leading-tight text-[var(--s-ink)]',
					o.class ?? 'phone-text [--phone-text-size:17px]',
					value === o.id && 'font-semibold'
				)}>{o.label}</span
			>
			{#if value === o.id}<Check
					class="h-6 w-6 shrink-0 text-[var(--s-link)]"
					aria-hidden="true"
				/>{/if}
		</button>
	{/each}
</div>
