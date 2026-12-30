<script lang="ts">
	/** Clock, signal and battery on top of a phone. Scenery only: hidden from screen readers. */
	import { BatteryFull, Signal, Wifi } from 'lucide-svelte';

	let { time, class: className = '' }: { time: string; class?: string } = $props();
</script>

<div
	class="flex items-center justify-between px-5 pt-2 pb-1 text-base font-semibold tabular-nums {className}"
	aria-hidden="true"
>
	<span>{time}</span>
	<span class="flex items-center gap-1.5">
		<Signal class="size-4" />
		<Wifi class="size-4" />
		<BatteryFull class="size-5" />
	</span>
</div>
