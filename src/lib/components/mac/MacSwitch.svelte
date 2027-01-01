<script lang="ts">
	import { cn } from '$lib/utils';

	/** The macOS switch. The drawn switch is small; the area that answers a click is 44px high. */
	let { on, label, onToggle } = $props<{ on: boolean; label: string; onToggle: () => void }>();
</script>

<button
	type="button"
	role="switch"
	aria-checked={on}
	aria-label={label}
	class="flex h-11 w-14 shrink-0 items-center justify-center rounded-[8px] focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
	onclick={onToggle}
>
	<span
		class={cn(
			'relative h-6 w-11 rounded-full ring-1 ring-black/20 transition-colors ring-inset',
			on ? 'bg-[#0a60ff]' : 'bg-neutral-400'
		)}
		aria-hidden="true"
	>
		<span
			class={cn(
				'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left]',
				on ? 'left-[22px]' : 'left-0.5'
			)}
		></span>
	</span>
</button>
