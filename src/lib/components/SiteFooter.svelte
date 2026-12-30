<script lang="ts">
	import { Heart } from '@lucide/svelte';
	import SupportModal from '$lib/components/SupportModal.svelte';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import { SITE_NAME, SITE_REPO_URL, getCopyrightYears } from '$lib/config/site';

	let supportOpen = $state(false);

	const linkClass =
		'inline-flex min-h-12 items-center rounded-lg px-3 text-base text-foreground underline decoration-muted-foreground/50 underline-offset-4 hover:text-brand hover:decoration-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand';
</script>

<footer
	class="border-t border-hairline bg-background px-4 py-8 text-base text-muted-foreground sm:px-6 print:hidden"
>
	<div class="mx-auto flex w-full max-w-5xl flex-col items-center gap-5 text-center">
		<nav aria-label={localize('Σύνδεσμοι υποσέλιδου', 'Footer links')}>
			<ul class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
				<li>
					<a href={resolve('/about')} class={linkClass}>
						{localize('Ποιοι είμαστε', 'About us')}
					</a>
				</li>
				<li>
					<a href={resolve('/privacy')} class={linkClass}>
						{localize('Απόρρητο', 'Privacy')}
					</a>
				</li>
				<li>
					<a href={resolve('/terms')} class={linkClass}>
						{localize('Όροι Χρήσης', 'Terms of use')}
					</a>
				</li>
				<li>
					<a href={SITE_REPO_URL} target="_blank" rel="noopener noreferrer" class={linkClass}>
						GitHub
						<span class="sr-only">
							{localize('(ανοίγει σε νέα καρτέλα)', '(opens in a new tab)')}
						</span>
					</a>
				</li>
			</ul>
		</nav>

		<button
			type="button"
			onclick={() => (supportOpen = true)}
			class="shadow-soft inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-rose-200 bg-rose-50 px-6 py-3 text-base font-semibold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
		>
			<Heart class="size-5 fill-current" strokeWidth={2} aria-hidden="true" />
			{localize('Πες ευχαριστώ', 'Say thank you')}
		</button>

		<div class="flex flex-col items-center gap-1">
			<p class="font-medium text-foreground">© {getCopyrightYears()} {SITE_NAME}</p>
			<p>
				{localize(
					'Ανεξάρτητο, δωρεάν εκπαιδευτικό έργο ανοιχτού κώδικα',
					'Independent, free, open-source educational project'
				)}
			</p>
		</div>
	</div>
</footer>

<SupportModal bind:open={supportOpen} />
