<script lang="ts">
	import { ExternalLink, Heart, X } from '@lucide/svelte';
	import { localize } from '$lib/i18n/ui';
	import { SITE_DONATE_URL, SITE_NAME, SITE_PAYPAL_URL } from '$lib/config/site';

	let { open = $bindable(false) }: { open: boolean } = $props();

	function close() {
		open = false;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (open && event.key === 'Escape') {
			event.preventDefault();
			close();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
		onclick={(e) => {
			if (e.target === e.currentTarget) close();
		}}
	>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="support-modal-title"
			class="relative w-full max-w-md rounded-2xl border border-hairline bg-card p-6 text-left text-foreground shadow-2xl sm:p-7"
		>
			<button
				type="button"
				onclick={close}
				aria-label={localize('Κλείσιμο', 'Close')}
				class="absolute top-4 right-4 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
			>
				<X class="size-5" strokeWidth={2} aria-hidden="true" />
			</button>

			<div class="flex items-center gap-3 pr-10">
				<span
					class="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600"
				>
					<Heart class="size-6 fill-current" strokeWidth={1.75} aria-hidden="true" />
				</span>
				<h2 id="support-modal-title" class="text-2xl font-bold text-foreground">
					{localize('Πες ευχαριστώ', 'Say thank you')}
				</h2>
			</div>

			<p class="mt-4 text-base leading-relaxed text-muted-foreground">
				{localize(
					`Το «${SITE_NAME}» είναι και θα μείνει δωρεάν για όλους. Αν σας βοήθησε, μπορείτε να κεράσετε έναν καφέ μέσω Revolut ή PayPal.`,
					`${SITE_NAME} is and will remain free for everyone. If it helped you, you can buy me a coffee via Revolut or PayPal.`
				)}
			</p>

			<div class="mt-6 flex flex-col gap-3">
				<a
					href={SITE_DONATE_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex min-h-13 w-full items-center justify-between rounded-xl border-2 border-slate-900 bg-slate-900 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
				>
					<span>{localize('Στήριξη με Revolut', 'Support with Revolut')}</span>
					<ExternalLink class="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
				</a>

				<a
					href={SITE_PAYPAL_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex min-h-13 w-full items-center justify-between rounded-xl border-2 border-[#0070ba] bg-[#0070ba] px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-[#005ea6] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
				>
					<span>{localize('Στήριξη με PayPal', 'Support with PayPal')}</span>
					<ExternalLink class="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
				</a>
			</div>

			<div class="mt-5 flex justify-end">
				<button
					type="button"
					onclick={close}
					class="inline-flex min-h-11 items-center rounded-full px-5 text-base font-medium text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
				>
					{localize('Κλείσιμο', 'Close')}
				</button>
			</div>
		</div>
	</div>
{/if}
