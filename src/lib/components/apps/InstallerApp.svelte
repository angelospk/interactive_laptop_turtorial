<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import { Check, Download, AlertCircle } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { localize } from '$lib/i18n/ui';

	let { config = {}, onAction } = $props<{
		config?: { appName?: string };
		onAction: (action: string, data?: Record<string, unknown>) => void;
	}>();

	let step = $state(1);
	let progress = $state(0);
	let eulaAccepted = $state(false);

	const appName = config.appName || 'Super Browser';

	function nextStep() {
		if (step === 1 && !eulaAccepted) {
			toast.error(
				localize('Πρέπει να αποδεχτείτε τους όρους χρήσης.', 'You must accept the terms of use.')
			);
			return;
		}
		step++;
		if (step === 3) {
			startInstall();
		}
	}

	let installInterval: ReturnType<typeof setInterval> | null = null;
	onDestroy(() => {
		if (installInterval) clearInterval(installInterval);
	});

	function startInstall() {
		if (installInterval) clearInterval(installInterval);
		installInterval = setInterval(() => {
			progress += 5;
			if (progress >= 100) {
				if (installInterval) {
					clearInterval(installInterval);
					installInterval = null;
				}
				step = 4;
				toast.success(localize('Η εγκατάσταση ολοκληρώθηκε!', 'Installation complete!'));
				onAction('install-complete', { appName });
			}
		}, 100);
	}

	function finish() {
		onAction('finish');
	}
</script>

<div class="flex h-full flex-col bg-slate-50 p-6">
	<div class="mx-auto w-full max-w-md rounded-lg border bg-white p-6 shadow-lg">
		<!-- Header -->
		<div class="mb-6 flex items-center gap-4 border-b pb-4">
			<div class="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
				<Download class="h-6 w-6" />
			</div>
			<div>
				<h2 class="text-lg font-bold">
					{localize(`Εγκατάσταση ${appName}`, `Install ${appName}`)}
				</h2>
				<p class="text-sm text-slate-500">
					{localize('Οδηγός εγκατάστασης', 'Installation wizard')}
				</p>
			</div>
		</div>

		<!-- Content -->
		<div class="mb-6 min-h-[200px]">
			{#if step === 1}
				<h3 class="mb-4 font-semibold">
					{localize('Βήμα 1: Όροι Χρήσης', 'Step 1: Terms of Use')}
				</h3>
				<div
					class="mb-4 h-32 overflow-y-auto rounded border bg-slate-50 p-2 text-xs text-slate-600"
				>
					<p>
						Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
						incididunt ut labore et dolore magna aliqua.
					</p>
					<p class="mt-2">
						{localize(
							'1. Αποδέχεστε να χρησιμοποιείτε το λογισμικό νόμιμα.',
							'1. You agree to use the software legally.'
						)}
					</p>
					<p>
						{localize(
							'2. Δεν φέρουμε ευθύνη για τυχόν απώλεια δεδομένων.',
							'2. We are not liable for any data loss.'
						)}
					</p>
					<p>{localize('3. Η άδεια χρήσης είναι προσωπική.', '3. The license is personal.')}</p>
				</div>
				<label class="flex cursor-pointer items-center gap-2">
					<input type="checkbox" bind:checked={eulaAccepted} class="rounded border-slate-300" />
					<span class="text-sm"
						>{localize('Αποδέχομαι τους όρους χρήσης', 'I accept the terms of use')}</span
					>
				</label>
			{:else if step === 2}
				<h3 class="mb-4 font-semibold">
					{localize('Βήμα 2: Επιλογή Τοποθεσίας', 'Step 2: Choose Location')}
				</h3>
				<div class="mb-4">
					<label for="installer-path" class="mb-2 block text-sm text-slate-600"
							>{localize('Φάκελος εγκατάστασης:', 'Installation folder:')}</label
						>
					<div class="flex gap-2">
						<input
							id="installer-path"
							type="text"
							value="C:\Program Files\{appName}"
							readonly
							class="w-full rounded border bg-slate-100 p-2 text-sm text-slate-500"
						/>
						<Button variant="outline" size="sm">{localize('Αλλαγή...', 'Change...')}</Button>
					</div>
				</div>
				<div class="flex items-start gap-2 rounded bg-yellow-50 p-3 text-xs text-yellow-700">
					<AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
					<p>
						{localize(
							'Βεβαιωθείτε ότι έχετε αρκετό χώρο στον δίσκο (Απαιτείται: 150MB)',
							'Make sure you have enough disk space (Required: 150MB)'
						)}
					</p>
				</div>
			{:else if step === 3}
				<h3 class="mb-4 font-semibold">
					{localize('Εγκατάσταση σε εξέλιξη...', 'Installation in progress...')}
				</h3>
				<div class="mb-2 flex justify-between text-sm text-slate-600">
					<span>{localize('Αντιγραφή αρχείων...', 'Copying files...')}</span>
					<span>{progress}%</span>
				</div>
				<div class="h-4 w-full overflow-hidden rounded-full bg-slate-100">
					<div
						class="h-full bg-blue-600 transition-all duration-200"
						style="width: {progress}%"
					></div>
				</div>
			{:else if step === 4}
				<div class="flex flex-col items-center justify-center py-4 text-center">
					<div
						class="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600"
					>
						<Check class="h-8 w-8" />
					</div>
					<h3 class="text-xl font-bold text-green-700">{localize('Επιτυχία!', 'Success!')}</h3>
					<p class="text-slate-600">
						{localize(
							`Το ${appName} εγκαταστάθηκε με επιτυχία στον υπολογιστή σας.`,
							`${appName} was installed successfully on your computer.`
						)}
					</p>
				</div>
			{/if}
		</div>

		<!-- Footer -->
		<div class="flex justify-end gap-2 border-t pt-4">
			{#if step < 3}
				<Button variant="ghost" onclick={() => onAction('cancel')}
					>{localize('Άκυρο', 'Cancel')}</Button
				>
				<Button onclick={nextStep} disabled={step === 1 && !eulaAccepted}
					>{localize('Επόμενο', 'Next')}</Button
				>
			{:else if step === 3}
				<Button disabled>{localize('Εγκατάσταση...', 'Installing...')}</Button>
			{:else}
				<Button onclick={finish}>{localize('Τέλος', 'Finish')}</Button>
			{/if}
		</div>
	</div>
</div>
