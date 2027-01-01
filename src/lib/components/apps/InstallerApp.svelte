<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import { Check, HardDrive, ShieldCheck } from 'lucide-svelte';
	import AppIcon from '$lib/components/desktop/AppIcon.svelte';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { localize } from '$lib/i18n/ui';

	let {
		active = true,
		config = {},
		onAction
	} = $props<{
		active?: boolean;
		config?: { goal?: string; appName?: string };
		onAction: (action: string, data?: Record<string, unknown>) => void;
	}>();
	const feedback = getPracticeFeedback();
	const goal = $derived(active ? config.goal : undefined);

	let step = $state(1);
	let progress = $state(0);
	let eulaAccepted = $state(false);

	const appName = config.appName || 'Super Browser';

	function nextStep() {
		if (step === 1 && !eulaAccepted) {
			return;
		}
		if (goal === 'install-app') feedback.progress();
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
				onAction('install-complete', { appName });
			}
		}, 100);
	}

	let closed = $state<'finished' | 'cancelled' | null>(null);

	function finish() {
		closed = 'finished';
		onAction('finish');
	}

	function cancel() {
		closed = 'cancelled';
		onAction('cancel');
	}

	function restart() {
		closed = null;
		step = 1;
		progress = 0;
		eulaAccepted = false;
	}

	let folder = $state(`C:\\Program Files\\${appName}`);
	let editingFolder = $state(false);

	const STEPS = [
		localize('Όροι Χρήσης', 'Terms of Use'),
		localize('Επιλογή Τοποθεσίας', 'Choose Location'),
		localize('Εγκατάσταση', 'Installation'),
		localize('Τέλος', 'Finish')
	];
	const button = 'h-11 px-5 text-base';
	const primary = [button, 'bg-[#0067c0] text-white hover:bg-[#00559e]'];
</script>

<div class="@container flex h-full flex-col bg-white text-base text-slate-900">
	<header
		class="flex shrink-0 items-center gap-3 border-b border-slate-300 bg-[#f3f3f3] px-4 py-3 @xl:px-6"
	>
		<AppIcon id="installer" class="h-12 w-12 shrink-0" />
		<div class="min-w-0">
			<h2 class="text-lg font-semibold [overflow-wrap:anywhere]">
				{localize(`Εγκατάσταση ${appName}`, `Install ${appName}`)}
			</h2>
			{#if !closed}
				<p class="text-slate-700">
					{localize(
						`Βήμα ${step} από ${STEPS.length}: ${STEPS[step - 1]}`,
						`Step ${step} of ${STEPS.length}: ${STEPS[step - 1]}`
					)}
				</p>
			{/if}
		</div>
	</header>

	<div class="min-h-0 flex-1 overflow-y-auto px-4 py-5 @xl:px-6">
		<div class="max-w-xl">
			{#if closed}
				<div role="status">
					<p class="text-lg font-semibold">
						{closed === 'finished'
							? localize(`Το ${appName} είναι έτοιμο.`, `${appName} is ready.`)
							: localize('Η εγκατάσταση ακυρώθηκε.', 'The installation was cancelled.')}
					</p>
					<p class="mt-2">
						{closed === 'finished'
							? localize(
									'Μπορείτε να κλείσετε αυτό το παράθυρο με το Χ.',
									'You can close this window with the X.'
								)
							: localize(
									'Δεν άλλαξε τίποτα στον υπολογιστή σας.',
									'Nothing changed on your computer.'
								)}
					</p>
				</div>
			{:else if step === 1}
				<!-- Focusable so the terms can be scrolled from the keyboard. -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div
					class="mb-3 h-44 overflow-y-auto rounded-md border border-slate-400 p-4 focus-visible:ring-2 focus-visible:ring-[#0067c0] focus-visible:outline-none"
					role="region"
					aria-label={localize('Όροι Χρήσης', 'Terms of Use')}
					tabindex="0"
				>
					<ol class="list-decimal space-y-2 pl-5">
						<li>
							{localize(
								'Αποδέχεστε να χρησιμοποιείτε το λογισμικό νόμιμα.',
								'You agree to use the software legally.'
							)}
						</li>
						<li>
							{localize(
								'Δεν φέρουμε ευθύνη για τυχόν απώλεια δεδομένων.',
								'We are not liable for any data loss.'
							)}
						</li>
						<li>{localize('Η άδεια χρήσης είναι προσωπική.', 'The license is personal.')}</li>
						<li>
							{localize(
								'Μπορείτε να απεγκαταστήσετε το πρόγραμμα όποτε θέλετε, από τις Ρυθμίσεις.',
								'You can uninstall the program at any time, from Settings.'
							)}
						</li>
					</ol>
				</div>
				<label class="flex min-h-12 cursor-pointer items-center gap-3">
					<input
						type="checkbox"
						data-coach={goal === 'install-app' && !eulaAccepted
							? localize(
									'Διαβάστε τους όρους και τσεκάρετε το κουτάκι.',
									'Read the terms and tick the box.'
								)
							: undefined}
						bind:checked={eulaAccepted}
						class="h-6 w-6 shrink-0 rounded border-slate-500 text-[#0067c0] focus-visible:ring-2 focus-visible:ring-[#0067c0]"
					/>
					{localize('Αποδέχομαι τους όρους χρήσης', 'I accept the terms of use')}
				</label>
				{#if !eulaAccepted}
					<p class="text-sm text-slate-700">
						{localize(
							'Τσεκάρετε το τετράγωνο για να ανάψει το «Επόμενο».',
							'Tick the box to turn on "Next".'
						)}
					</p>
				{/if}
			{:else if step === 2}
				<label for="installer-path" class="mb-2 block"
					>{localize('Φάκελος εγκατάστασης:', 'Installation folder:')}</label
				>
				<div class="flex flex-wrap gap-2">
					<input
						id="installer-path"
						type="text"
						bind:value={folder}
						readonly={!editingFolder}
						class="h-11 min-w-48 flex-1 rounded-md border border-slate-400 px-3 text-base read-only:bg-slate-100 focus-visible:ring-2 focus-visible:ring-[#0067c0]"
					/>
					<Button variant="outline" class={button} onclick={() => (editingFolder = !editingFolder)}
						>{editingFolder
							? localize('Εντάξει', 'OK')
							: localize('Αλλαγή...', 'Change...')}</Button
					>
				</div>
				<p class="mt-4 flex items-start gap-3">
					<HardDrive class="mt-0.5 h-5 w-5 shrink-0 text-slate-600" />
					{localize(
						'Χρειάζεται 150 MB. Ο δίσκος σας έχει αρκετό χώρο.',
						'It needs 150 MB. Your disk has enough space.'
					)}
				</p>
				<p class="mt-2 flex items-start gap-3">
					<ShieldCheck class="mt-0.5 h-5 w-5 shrink-0 text-slate-600" />
					{localize(
						'Αν δεν είστε σίγουροι, αφήστε τον φάκελο όπως είναι.',
						'If you are not sure, leave the folder as it is.'
					)}
				</p>
			{:else if step === 3}
				<div class="mb-2 flex justify-between">
					<span>{localize('Αντιγραφή αρχείων...', 'Copying files...')}</span>
					<span>{progress}%</span>
				</div>
				<div
					class="h-4 w-full overflow-hidden rounded-full bg-slate-200"
					role="progressbar"
					aria-label={localize('Πρόοδος εγκατάστασης', 'Installation progress')}
					aria-valuenow={progress}
					aria-valuemin="0"
					aria-valuemax="100"
				>
					<div
						class="h-full bg-[#0067c0] transition-all duration-200"
						style="width: {progress}%"
					></div>
				</div>
			{:else}
				<div class="flex items-start gap-4" role="status">
					<span
						class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-700 text-white"
					>
						<Check class="h-7 w-7" />
					</span>
					<div>
						<h3 class="text-xl font-semibold">
							{localize('Η εγκατάσταση ολοκληρώθηκε', 'Installation complete')}
						</h3>
						<p class="mt-1">
							{localize(
								`Το ${appName} εγκαταστάθηκε στον υπολογιστή σας.`,
								`${appName} was installed on your computer.`
							)}
						</p>
					</div>
				</div>
			{/if}
		</div>
	</div>

	<footer
		class="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-300 bg-[#f3f3f3] px-4 py-3 @xl:px-6"
	>
		{#if closed === 'cancelled'}
			<Button
				class={primary}
				data-coach={goal === 'install-app'
					? localize('Πατήστε «Ξανά από την αρχή».', 'Press Start again.')
					: undefined}
				onclick={restart}>{localize('Ξανά από την αρχή', 'Start again')}</Button
			>
		{:else if closed}
			<!-- Finished: only the window's X is left. -->
		{:else if step < 3}
			{#if step === 2}
				<Button variant="outline" class={button} onclick={() => (step = 1)}
					>{localize('Προηγούμενο', 'Back')}</Button
				>
			{/if}
			<Button
				class={primary}
				data-coach={goal === 'install-app' && (step !== 1 || eulaAccepted)
					? localize('Πατήστε «Επόμενο».', 'Press Next.')
					: undefined}
				onclick={nextStep}
				disabled={step === 1 && !eulaAccepted}>{localize('Επόμενο', 'Next')}</Button
			>
			<Button variant="outline" class={button} onclick={cancel}
				>{localize('Άκυρο', 'Cancel')}</Button
			>
		{:else if step === 3}
			<Button class={button} disabled>{localize('Εγκατάσταση...', 'Installing...')}</Button>
		{:else}
			<Button
				class={primary}
				data-coach={goal === 'install-app'
					? localize('Πατήστε «Τέλος».', 'Press Finish.')
					: undefined}
				onclick={finish}>{localize('Τέλος', 'Finish')}</Button
			>
		{/if}
	</footer>
</div>
