<script lang="ts">
	import { Plane, Wifi, WifiOff, WifiZero } from 'lucide-svelte';
	import { osState } from '$lib/osState.svelte';
	import { cn } from '$lib/utils';

	/**
	 * The network glyph, in the tray's four states: airplane mode, Wi-Fi off,
	 * Wi-Fi on without a network (faint waves) and connected (full waves). A
	 * learner sees the waves fill in at the moment the connection succeeds.
	 */
	let { class: className = 'h-5 w-5' } = $props<{ class?: string }>();
</script>

{#if osState.airplaneMode}
	<Plane class={className} />
{:else if !osState.wifiEnabled}
	<WifiOff class={cn(className, 'text-(--win-text-2)')} />
{:else if osState.connectedNetwork}
	<Wifi class={className} />
{:else}
	<span class="relative inline-flex">
		<Wifi class={cn(className, 'opacity-40')} />
		<WifiZero class={cn(className, 'absolute inset-0')} />
	</span>
{/if}
