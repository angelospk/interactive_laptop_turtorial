<script lang="ts">
	import type { MobileSimConfig } from '$lib/lessons/mobileSim';
	import MessageSquare from '@lucide/svelte/icons/message-square';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import MobileBrowser from './MobileBrowser.svelte';
	import { localize } from '$lib/i18n/ui';
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Two-factor login (CURRICULUM_PLAN §4γ): the learner logs in, a one-time code
	 * arrives by SMS, and they type it into the browser to finish. Teaches what a
	 * 2FA code is and that you enter it yourself — never read it out to a caller.
	 * Semantic event: mobile-2fa-submitted { code }
	 */
	let {
		coach,
		onEvent,
		url,
		code,
		serviceName = localize('Τράπεζα', 'Bank'),
		variant = 'android'
	}: {
		coach?: MobileSimConfig;
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		url: string;
		code: string;
		serviceName?: string;
		variant?: MobileVariant;
	} = $props();

	let smsRevealed = $state(false);
	let entered = $state('');
	let error = $state('');
	let done = $state(false);

	function submit(e: Event) {
		e.preventDefault();
		const value = entered.trim();
		if (!value) return;
		onEvent('mobile-2fa-submitted', { code: value });
		if (value === code) {
			done = true;
			error = '';
		} else {
			error = localize(
				'Λάθος κωδικός. Δες ξανά το SMS και δοκίμασε πάλι.',
				'Wrong code. Check the SMS again and try again.'
			);
		}
	}
</script>

<MobileBrowser url={url || 'https://—'} {variant}>
	{#if !code}
		<!-- Scenery: browser opened outside a 2FA lesson. -->
		<div
			class="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-slate-500"
		>
			<p class="text-base font-semibold text-slate-700">
				{variant === 'ios' ? 'Safari' : 'Chrome'}
			</p>
			<p class="text-sm">
				{localize(
					'Εδώ ανοίγουν οι ιστοσελίδες. Σε αυτό το μάθημα δεν χρειάζεται ο περιηγητής.',
					'Websites open here. You do not need the browser in this lesson.'
				)}
			</p>
		</div>
	{:else}
		<div class="space-y-4 p-5">
			<p class="text-lg font-bold text-slate-900">
				{serviceName}: {localize('Σύνδεση', 'Sign in')}
			</p>

			{#if done}
				<div class="flex flex-col items-center gap-3 py-6 text-center">
					<span
						class="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
					>
						<ShieldCheck class="h-7 w-7" aria-hidden="true" />
					</span>
					<p class="text-base font-semibold text-slate-800">
						{localize('Συνδεθήκατε με ασφάλεια.', 'You signed in securely.')}
					</p>
				</div>
			{:else}
				<p class="text-sm text-slate-600">
					{localize(
						"Στείλαμε έναν 6ψήφιο κωδικό μιας χρήσης στο κινητό σας με SMS. Γράψ' τον για να μπεις.",
						'We sent a 6-digit one-time code to your phone by SMS. Type it in to continue.'
					)}
				</p>

				<!-- Simulated SMS notification (the code arrives here) -->
				<div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
					<p class="flex items-center gap-2 text-xs font-semibold text-slate-500">
						<MessageSquare class="h-4 w-4" aria-hidden="true" />
						{localize('Νέο SMS', 'New SMS')}
					</p>
					{#if smsRevealed}
						<p data-testid="sms-code" class="mt-1 text-base text-slate-800">
							{localize('Ο κωδικός σας είναι ', 'Your code is ')}<strong class="tracking-widest"
								>{code}</strong
							>{localize('. Μην τον πείτε σε κανέναν.', '. Do not share it with anyone.')}
						</p>
					{:else}
						<button
							type="button"
							data-coach={coach && entered.trim() !== code
								? localize('Ανοίξτε το SMS.', 'Open the SMS.')
								: undefined}
							onclick={() => (smsRevealed = true)}
							class="mt-1 text-base font-medium text-blue-600 underline focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
						>
							{localize('Άνοιξε το SMS', 'Open the SMS')}
						</button>
					{/if}
				</div>

				<form class="space-y-3" onsubmit={submit}>
					<input
						inputmode="numeric"
						data-coach={coach && smsRevealed && entered.trim() !== code
							? localize('Γράψτε τον κωδικό του SMS.', 'Type the code from the SMS.')
							: undefined}
						data-coach-action="type"
						bind:value={entered}
						aria-label={localize('Κωδικός μιας χρήσης', 'One-time code')}
						placeholder="______"
						class="w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-xl tracking-widest text-slate-900 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
					/>
					{#if error}
						<p class="text-sm font-medium text-red-600" role="alert">{error}</p>
					{/if}
					<button
						data-coach={coach && entered.trim() === code
							? localize('Επιβεβαιώστε τον κωδικό.', 'Confirm the code.')
							: undefined}
						type="submit"
						class="w-full rounded-xl bg-blue-600 py-3 text-base font-semibold text-white focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
					>
						{localize('Επιβεβαίωση', 'Confirm')}
					</button>
				</form>
			{/if}
		</div>
	{/if}
</MobileBrowser>
