<script lang="ts">
	import { onMount } from 'svelte';
	import { isLargeText, setLargeText } from '$lib/textSize';
	import * as m from '$lib/paraglide/messages.js';

	// Read after mount: the server cannot know, and app.html has already applied it.
	let large = $state(false);
	onMount(() => {
		large = isLargeText();
	});

	function toggle() {
		large = !large;
		setLargeText(large);
	}
</script>

<button
	type="button"
	onclick={toggle}
	aria-pressed={large}
	class="key text-size-key inline-flex min-h-12 items-center justify-center gap-2 px-4 text-base font-medium"
>
	<span aria-hidden="true" class="font-semibold">A<span class="text-xl">A</span></span>
	{m.text_larger()}
</button>

<style>
	/* Held down while larger text is on. */
	.text-size-key[aria-pressed='true'] {
		--key-face: oklch(0.94 0.03 259);
		--key-edge: transparent;
		--key-border: var(--brand);
	}
</style>
