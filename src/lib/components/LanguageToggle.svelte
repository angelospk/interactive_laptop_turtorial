<script lang="ts">
	import { page } from '$app/state';
	import { getLocale } from '$lib/paraglide/runtime';
	import { editionHref } from '$lib/i18n/paths';
	import { Button } from '$lib/components/ui/button';
	import { IS_ENGLISH_EDITION } from '$lib/runtimeConfig';

	// Each language is a page of its own, so these are links, not buttons.
	const currentLocale = getLocale();
</script>

{#if IS_ENGLISH_EDITION}
	<!-- Language names, not codes: "EL/EN" meant nothing to the people this is for. -->
	<div
		class="flex w-full items-center gap-0.5 rounded-[10px] bg-foreground/7 p-0.5 sm:w-auto"
		role="group"
		aria-label="Γλώσσα / Language"
	>
		{#each [{ locale: 'el', name: 'Ελληνικά' }, { locale: 'en', name: 'English' }] as const as { locale, name } (locale)}
			<Button
				variant="ghost"
				href={editionHref(page, locale)}
				data-sveltekit-reload
				aria-current={currentLocale === locale ? 'true' : undefined}
				lang={locale}
				hreflang={locale}
				class="min-h-11 flex-1 rounded-lg px-3 text-base font-medium text-muted-foreground hover:bg-foreground/5 hover:text-foreground aria-[current=true]:bg-card aria-[current=true]:text-foreground aria-[current=true]:shadow-sm"
			>
				{name}
			</Button>
		{/each}
	</div>
{/if}
