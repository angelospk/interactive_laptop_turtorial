<script lang="ts">
	// Shown by the layout in place of an English page that exists only in Greek.
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import { editionHref, resolve } from '$lib/i18n/paths';
	import * as m from '$lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.not_translated_title()} — {m.app_title()}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="flex min-h-[100dvh] items-center justify-center bg-desk px-4 py-8">
	<div class="w-full max-w-xl rounded-[20px] border border-hairline bg-card p-6 sm:p-10">
		<h1 class="text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
			{m.not_translated_title()}
		</h1>
		<p class="mt-4 text-lg text-muted-foreground">{m.not_translated_body()}</p>
		<div class="mt-8 flex flex-wrap gap-3">
			<Button
				href={editionHref(page, 'el')}
				hreflang="el"
				data-sveltekit-reload
				data-testid="open-greek"
				class="key key-primary h-14 px-6 text-lg"
			>
				{m.not_translated_open_greek()}
			</Button>
			<Button variant="outline" href={resolve('/')} class="key h-14 px-6 text-lg">
				{m.not_translated_home()}
			</Button>
		</div>
	</div>
</main>
