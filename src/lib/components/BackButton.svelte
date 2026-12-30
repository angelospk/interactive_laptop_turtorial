<script lang="ts">
	import { onMount } from 'svelte';
	import { ArrowLeft } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';

	let {
		fallbackHref = resolve('/'),
		fallbackLabel = localize('Πίσω στην αρχική', 'Back to home')
	}: {
		fallbackHref?: string;
		fallbackLabel?: string;
	} = $props();

	let canGoBack = $state(false);

	onMount(() => {
		try {
			const hasHistory = window.history.length > 1;
			const sameOriginReferrer =
				!document.referrer || new URL(document.referrer).origin === window.location.origin;
			canGoBack = hasHistory && sameOriginReferrer;
		} catch {
			canGoBack = false;
		}
	});

	function handleClick(event: MouseEvent) {
		if (!canGoBack) return;
		event.preventDefault();
		window.history.back();
	}
</script>

<Button
	variant="outline"
	href={fallbackHref}
	onclick={handleClick}
	class="shadow-soft h-12 gap-2 rounded-full px-5 text-base"
>
	<ArrowLeft class="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
	{canGoBack ? localize('Πίσω', 'Back') : fallbackLabel}
</Button>
