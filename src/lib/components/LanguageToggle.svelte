<script lang="ts">
	import { setLocale, getLocale } from '$lib/paraglide/runtime';
	import { Button } from '$lib/components/ui/button';

	const LOCALE_KEY = 'preferred-locale';

	let currentLocale = $state(getLocale());

	function switchTo(locale: 'el' | 'en') {
		setLocale(locale);
		currentLocale = locale;
		if (typeof window !== 'undefined') {
			localStorage.setItem(LOCALE_KEY, locale);
		}
	}
</script>

<!-- Language names, not codes: "EL/EN" meant nothing to the people this is for. -->
<div
	class="flex w-full items-center gap-0.5 rounded-[10px] bg-foreground/7 p-0.5 sm:w-auto"
	role="group"
	aria-label="Γλώσσα / Language"
>
	<Button
		variant="ghost"
		onclick={() => switchTo('el')}
		aria-pressed={currentLocale === 'el'}
		lang="el"
		class="min-h-11 flex-1 rounded-lg px-3 text-base font-medium text-muted-foreground hover:bg-foreground/5 hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
	>
		Ελληνικά
	</Button>
	<Button
		variant="ghost"
		onclick={() => switchTo('en')}
		aria-pressed={currentLocale === 'en'}
		lang="en"
		class="min-h-11 flex-1 rounded-lg px-3 text-base font-medium text-muted-foreground hover:bg-foreground/5 hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
	>
		English
	</Button>
</div>
