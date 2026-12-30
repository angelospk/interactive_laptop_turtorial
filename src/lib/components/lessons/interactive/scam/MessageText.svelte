<script lang="ts">
	/**
	 * A message body with its link shown where the sender put it, the way phones
	 * underline an address inside the text. A link the body does not contain goes
	 * on a line of its own. Never a real link: nothing here may open.
	 */
	import { localize } from '$lib/i18n/ui';

	let { body, link }: { body: string; link?: string } = $props();

	const at = $derived(link ? body.indexOf(link) : -1);
</script>

{#snippet address(text: string)}
	<span class="[overflow-wrap:anywhere] text-[#0b57d0] underline underline-offset-2">{text}</span>
{/snippet}

{#if link && at >= 0}
	<p class="text-lg leading-relaxed whitespace-pre-line">
		{body.slice(0, at)}{@render address(link)}{body.slice(at + link.length)}
	</p>
{:else}
	<p class="text-lg leading-relaxed whitespace-pre-line">{body}</p>
	{#if link}
		<p class="mt-1 text-lg leading-relaxed">
			<span class="sr-only">{localize('Σύνδεσμος: ', 'Link: ')}</span>{@render address(link)}
		</p>
	{/if}
{/if}
