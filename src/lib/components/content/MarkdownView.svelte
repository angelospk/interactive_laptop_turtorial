<script lang="ts">
	import { resolveContentUrl } from '$lib/content/contentUrl';
	import { renderMarkdown, type TocEntry } from './renderMarkdown';
	import ImageLightbox from './ImageLightbox.svelte';
	import { localize } from '$lib/i18n/ui';

	interface Props {
		mdPath: string;
		sourceUrl?: string;
		/** Bindable: table of contents extracted from the rendered markdown. */
		toc?: TocEntry[];
	}
	let { mdPath, sourceUrl, toc = $bindable([]) }: Props = $props();

	let html = $state('');
	let error = $state('');
	let loading = $state(true);
	let enlarged = $state<{ src: string; alt: string } | null>(null);

	// The markdown is injected as HTML, so one listener on the article catches
	// a click on any picture inside it.
	function onArticleClick(e: MouseEvent) {
		if (e.target instanceof HTMLImageElement) {
			enlarged = { src: e.target.currentSrc || e.target.src, alt: e.target.alt };
		}
	}

	$effect(() => {
		const url = resolveContentUrl(mdPath);
		const controller = new AbortController();
		let active = true;
		loading = true;
		error = '';
		toc = [];
		fetch(url, { signal: controller.signal })
			.then((r) => {
				if (!r.ok) throw new Error(`HTTP ${r.status}`);
				return r.text();
			})
			.then((txt) => {
				if (!active) return;
				const rendered = renderMarkdown(txt);
				html = rendered.html;
				toc = rendered.toc;
			})
			.catch((e) => {
				if (!active || e?.name === 'AbortError') return;
				error = e.message;
			})
			.finally(() => {
				if (active) loading = false;
			});
		return () => {
			active = false;
			controller.abort();
		};
	});
</script>

{#if loading}
	<div class="flex justify-center py-8">
		<div
			class="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent"
		></div>
	</div>
{:else if error}
	<p class="text-red-500">
		{localize(`Σφάλμα φόρτωσης περιεχομένου: ${error}`, `Content loading error: ${error}`)}
	</p>
{:else}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<article
		class="prose prose-lg max-w-none dark:prose-invert prose-headings:scroll-mt-20 prose-img:cursor-zoom-in prose-img:rounded-lg"
		onclick={onArticleClick}
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html html}
	</article>
	{#if sourceUrl}
		<p class="mt-8 border-t pt-4 text-base text-muted-foreground">
			{localize('Πηγή:', 'Source:')}
			<a class="underline" href={sourceUrl} target="_blank" rel="noopener noreferrer"
				>{localize(
					'Εθνική Ακαδημία Ψηφιακών Ικανοτήτων (nadia.gov.gr)',
					'National Academy of Digital Competences (nadia.gov.gr)'
				)}</a
			>
		</p>
	{/if}
{/if}

{#if enlarged}
	<ImageLightbox src={enlarged.src} alt={enlarged.alt} onclose={() => (enlarged = null)} />
{/if}
