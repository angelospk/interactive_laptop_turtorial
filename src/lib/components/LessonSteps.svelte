<script lang="ts">
	// Progress as things that can be counted: one block per lesson, instead of a
	// percentage. The words next to it carry the meaning for screen readers.
	let { done, total }: { done: number; total: number } = $props();
</script>

<div class="flex h-2 gap-[3px]" aria-hidden="true">
	{#each { length: total }, i (i)}
		<span
			class="min-w-0 flex-1 rounded-[2px] {i < done
				? done === total
					? 'bg-success'
					: 'bg-brand'
				: 'bg-foreground/12'}"
		></span>
	{/each}
</div>
