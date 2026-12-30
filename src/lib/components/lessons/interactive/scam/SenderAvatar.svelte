<script lang="ts">
	/** The round picture next to a sender: first letter of a name, or a figure for a bare number. */
	import { UserRound } from 'lucide-svelte';

	let { name, class: className = '' }: { name: string; class?: string } = $props();

	const letter = $derived(/^\p{L}/u.test(name) ? name[0].toUpperCase() : null);
</script>

<span
	class="flex shrink-0 items-center justify-center rounded-full font-semibold {className}"
	aria-hidden="true"
>
	{#if letter}{letter}{:else}<UserRound class="size-1/2" />{/if}
</span>
