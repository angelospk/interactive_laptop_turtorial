<script lang="ts">
	import {
		MessageSquare,
		ShieldCheck,
		Pill,
		Calendar,
		FileText,
		ChevronRight,
		Check
	} from 'lucide-svelte';
	import { tick } from 'svelte';
	import type { HealthSimConfig } from '$lib/lessons/healthSim';
	import { localize } from '$lib/i18n/ui';

	/**
	 * Isolated health-services surface (issue B2): renders one of three
	 * senior-friendly screens driven by `config.screen` and emits semantic events
	 * the HealthSimLesson wrapper checks against the goal. No BrowserApp coupling.
	 *
	 * Accessibility: large tap targets (min-h-14), clear focus rings, and the
	 * wrapper owns the aria-live status line — this component only fires events.
	 */
	let {
		config,
		onAction,
		onProgress,
		disabled = false
	} = $props<{
		config: HealthSimConfig;
		onAction: (action: string, data?: Record<string, unknown>) => void;
		onProgress?: () => void;
		disabled?: boolean;
	}>();

	function emit(action: string, data: Record<string, unknown> = {}) {
		if (disabled) return;
		onAction(action, data);
	}

	// ── SMS screen ────────────────────────────────────────────────────────────
	let sender = $derived(config.sender ?? localize('ΕΦΚΑ 1517', 'EFKA 1517'));
	let message = $state<HTMLDivElement>();
	let prescriptions = $state<HTMLButtonElement>();
	let smsOpen = $state(false);

	async function openOfficialMessage() {
		if (disabled) return;
		smsOpen = true;
		onProgress?.();
		await tick();
		message?.focus();
	}

	function confirmCode() {
		emit('health-code-revealed', { confirmed: true, code: config.code });
	}

	// ── Portal screen ─────────────────────────────────────────────────────────
	let loggedIn = $state(false);
	let portalView = $state<'dashboard' | 'prescriptions'>('dashboard');

	async function login() {
		if (disabled) return;
		loggedIn = true;
		await tick();
		prescriptions?.focus();
	}

	function openPrescriptions() {
		if (disabled) return;
		portalView = 'prescriptions';
		emit('health-prescriptions-viewed', {});
	}

	// ── Appointments screen ───────────────────────────────────────────────────
	let selectedSlot = $state<string | null>(null);

	const groupId = $props.id();
	let target = $derived(config.targetSlotId ?? config.slots?.[0]?.id);
	let ready = $derived(
		selectedSlot !== null && (config.targetSlotId === undefined || selectedSlot === target)
	);

	function bookAppointment() {
		if (selectedSlot === null) return;
		emit('health-appointment-booked', { slotId: selectedSlot });
	}
</script>

<div
	class="flex h-full w-full flex-col overflow-y-auto bg-slate-50 [overflow-wrap:anywhere] text-slate-900"
>
	{#if config.screen === 'sms'}
		<!-- Phone-style messages surface -->
		<header class="flex items-center gap-2 bg-slate-800 px-4 py-3 text-white">
			<MessageSquare class="h-5 w-5" />
			<h2 class="text-lg font-semibold">{localize('Μηνύματα', 'Messages')}</h2>
			<span class="ml-auto rounded bg-white px-2 py-1 font-medium text-[#003476]"
				>{localize('Άσκηση', 'Practice')}</span
			>
		</header>

		{#if !smsOpen}
			<ul class="divide-y divide-slate-200">
				<li>
					<button
						class="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-100 focus:bg-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-inset"
						data-coach={!disabled
							? localize(`Ανοίξτε το μήνυμα από ${sender}.`, `Open the message from ${sender}.`)
							: undefined}
						onclick={openOfficialMessage}
						{disabled}
					>
						<span
							class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
						>
							<ShieldCheck class="h-6 w-6" />
						</span>
						<span class="min-w-0 flex-1">
							<span class="block font-semibold">{sender}</span>
							<span class="block text-base text-slate-600"
								>{config.smsPreview ??
									localize('Ο κωδικός της συνταγής σας', 'Your prescription code')}</span
							>
						</span>
						<ChevronRight class="h-5 w-5 shrink-0 text-slate-400" />
					</button>
				</li>
				<!-- Decoy message: tapping it is a gentle, teachable miss. -->
				<li>
					<button
						class="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-100 focus:bg-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-inset"
						onclick={() => emit('health-wrong-message', { from: 'friend' })}
						{disabled}
					>
						<span
							class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-200 text-lg font-semibold text-slate-600"
						>
							{localize('Ε', 'H')}
						</span>
						<span class="min-w-0 flex-1">
							<span class="block font-semibold">{localize('Ελένη', 'Helen')}</span>
							<span class="block text-base text-slate-600"
								>{localize('Τα λέμε το Σάββατο!', 'See you Saturday!')}</span
							>
						</span>
						<ChevronRight class="h-5 w-5 shrink-0 text-slate-400" />
					</button>
				</li>
			</ul>
		{:else}
			<div class="flex flex-1 flex-col p-4">
				<div class="mb-2 flex items-center gap-2 text-base font-medium text-emerald-700">
					<ShieldCheck class="h-4 w-4" />
					<span>{sender}</span>
				</div>
				<div
					bind:this={message}
					tabindex="-1"
					role="group"
					aria-label={sender}
					class="max-w-full self-start rounded-2xl rounded-tl-sm bg-white p-4 shadow-sm"
				>
					<p class="mb-3 text-slate-700">
						{localize(
							'Η άυλη συνταγή σας είναι έτοιμη. Δείξτε αυτόν τον κωδικό στο φαρμακείο:',
							'Your e-prescription is ready. Show this code at the pharmacy:'
						)}
					</p>
					<div class="rounded-xl border-2 border-emerald-500 bg-emerald-50 px-4 py-3 text-center">
						<span class="block text-base text-emerald-800"
							>{localize('Κωδικός συνταγής', 'Prescription code')}</span
						>
						<span class="block font-mono text-3xl font-bold tracking-widest text-emerald-900"
							>{config.code}</span
						>
					</div>
					{#if config.medication}
						<p class="mt-3 text-base text-slate-600">
							{localize(`Φάρμακο: ${config.medication}`, `Medication: ${config.medication}`)}
						</p>
					{/if}
				</div>

				<button
					class="mt-6 flex min-h-14 items-center justify-center gap-2 self-stretch rounded-xl bg-emerald-700 px-6 text-lg font-semibold text-white hover:bg-emerald-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200 focus-visible:ring-inset disabled:opacity-50"
					data-coach={!disabled
						? localize(
								'Διαβάστε τον κωδικό και πατήστε «Το είδα, συνέχεια».',
								'Read the code and press “Got it, continue”.'
							)
						: undefined}
					onclick={confirmCode}
					{disabled}
				>
					<Check class="h-6 w-6" />
					{localize('Το είδα, συνέχεια', 'Got it, continue')}
				</button>
			</div>
		{/if}
	{:else if config.screen === 'portal'}
		<!-- MyHealth-like portal -->
		<header class="flex items-center gap-2 bg-[#003476] px-4 py-3 text-white">
			<Pill class="h-5 w-5" />
			<h2 class="text-lg font-semibold">MyHealth</h2>
			<span class="ml-auto rounded bg-white px-2 py-1 font-medium text-[#003476]"
				>{localize('Άσκηση', 'Practice')}</span
			>
		</header>

		{#if !loggedIn}
			<div class="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
				<p class="max-w-sm text-slate-600">
					{localize(
						'Δοκιμάστε τη σύνδεση χωρίς να δώσετε κωδικούς.',
						'Practise signing in without entering any credentials.'
					)}
				</p>
				<button
					class="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[#003476] px-6 text-lg font-semibold text-white hover:bg-[#00285c] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-inset disabled:opacity-50"
					data-coach={!disabled
						? localize('Πατήστε «Σύνδεση με Taxisnet».', 'Press “Sign in with TaxisNet”.')
						: undefined}
					onclick={login}
					{disabled}
				>
					<ShieldCheck class="h-6 w-6" />
					{localize('Σύνδεση με Taxisnet', 'Sign in with TaxisNet')}
				</button>
			</div>
		{:else if portalView === 'dashboard'}
			<div class="p-4">
				<p class="mb-4 text-slate-600">
					{localize('Καλωσορίσατε,', 'Welcome,')}
					<strong>{config.patientName ?? localize('ασθενή', 'patient')}</strong>{localize(
						'. Τι θέλετε να δείτε;',
						'. What would you like to see?'
					)}
				</p>
				<div class="grid gap-3">
					<button
						class="flex min-h-16 items-center gap-3 rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-left hover:border-[#003476] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-inset disabled:opacity-50"
						bind:this={prescriptions}
						data-coach={!disabled
							? localize('Πατήστε «Οι συνταγές μου».', 'Press “My prescriptions”.')
							: undefined}
						onclick={openPrescriptions}
						{disabled}
					>
						<Pill class="h-7 w-7 shrink-0 text-[#003476]" />
						<span class="flex-1">
							<span class="block font-semibold"
								>{localize('Οι συνταγές μου', 'My prescriptions')}</span
							>
							<span class="block text-base text-slate-600"
								>{localize('Δείτε τα φάρμακά σας', 'View your medications')}</span
							>
						</span>
						<ChevronRight class="h-5 w-5 shrink-0 text-slate-400" />
					</button>
					<!-- Decoy sections: teachable misses, not the goal. -->
					<button
						class="flex min-h-16 items-center gap-3 rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-left hover:border-[#003476] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-inset disabled:opacity-50"
						onclick={() => emit('health-wrong-section', { section: 'referrals' })}
						{disabled}
					>
						<FileText class="h-7 w-7 shrink-0 text-slate-600" />
						<span class="flex-1">
							<span class="block font-semibold"
								>{localize('Τα παραπεμπτικά μου', 'My referrals')}</span
							>
							<span class="block text-base text-slate-600"
								>{localize('Εξετάσεις & παραπομπές', 'Tests & referrals')}</span
							>
						</span>
						<ChevronRight class="h-5 w-5 shrink-0 text-slate-400" />
					</button>
					<button
						class="flex min-h-16 items-center gap-3 rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-left hover:border-[#003476] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 focus-visible:ring-inset disabled:opacity-50"
						onclick={() => emit('health-wrong-section', { section: 'appointments' })}
						{disabled}
					>
						<Calendar class="h-7 w-7 shrink-0 text-slate-600" />
						<span class="flex-1">
							<span class="block font-semibold"
								>{localize('Τα ραντεβού μου', 'My appointments')}</span
							>
							<span class="block text-base text-slate-600"
								>{localize('Επισκέψεις σε γιατρούς', 'Doctor visits')}</span
							>
						</span>
						<ChevronRight class="h-5 w-5 shrink-0 text-slate-400" />
					</button>
				</div>
			</div>
		{:else}
			<div class="p-4">
				<h3 class="mb-3 flex items-center gap-2 text-xl font-bold text-[#003476]">
					<Pill class="h-6 w-6" />
					{localize('Οι συνταγές μου', 'My prescriptions')}
				</h3>
				<ul class="grid gap-3">
					{#each config.prescriptions ?? [] as p, i (i)}
						<li class="rounded-xl border border-slate-200 bg-white p-4">
							<p class="font-semibold text-slate-900">{p.title}</p>
							<p class="text-base text-slate-600">{p.detail}</p>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	{:else if config.screen === 'appointments'}
		<!-- Appointment picker -->
		<header class="flex items-center gap-2 bg-[#003476] px-4 py-3 text-white">
			<Calendar class="h-5 w-5" />
			<h2 class="text-lg font-semibold">{localize('Κλείσιμο ραντεβού', 'Book appointment')}</h2>
			<span class="ml-auto rounded bg-white px-2 py-1 font-medium text-[#003476]"
				>{localize('Άσκηση', 'Practice')}</span
			>
		</header>
		<div class="p-4">
			{#if config.doctor}
				<p class="mb-4 text-slate-600">
					{localize('Γιατρός:', 'Doctor:')} <strong>{config.doctor}</strong>
				</p>
			{/if}
			<p class="mb-2 font-medium text-slate-700">{localize('Διαλέξτε ώρα:', 'Choose a time:')}</p>
			<div
				class="grid gap-2"
				role="radiogroup"
				aria-label={localize('Διαθέσιμες ώρες', 'Available times')}
			>
				{#each config.slots ?? [] as slot (slot.id)}
					<label
						class="relative flex min-h-14 items-center gap-3 rounded-xl border-2 px-4 py-2 text-lg focus-within:ring-4 focus-within:ring-blue-600 {selectedSlot ===
						slot.id
							? 'border-emerald-700 bg-emerald-50 font-semibold'
							: 'border-slate-300 bg-white hover:border-[#003476]'}"
					>
						<input
							type="radio"
							name={groupId}
							value={slot.id}
							bind:group={selectedSlot}
							{disabled}
							class="absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none rounded-xl border-none bg-transparent bg-none checked:bg-transparent checked:bg-none checked:hover:bg-transparent checked:focus:bg-transparent"
							onchange={() => {
								if (!config.targetSlotId || slot.id === target) onProgress?.();
							}}
							data-coach={!disabled && !ready && slot.id === target
								? localize(`Επιλέξτε «${slot.label}».`, `Choose “${slot.label}”.`)
								: undefined}
						/>
						<span
							aria-hidden="true"
							class="pointer-events-none flex size-6 shrink-0 items-center justify-center rounded-full border-2 {selectedSlot ===
							slot.id
								? 'border-emerald-700 bg-emerald-700 text-white'
								: 'border-slate-500'}"
						>
							{#if selectedSlot === slot.id}<Check class="size-4" />{/if}
						</span>
						{slot.label}
					</label>
				{/each}
			</div>

			<button
				class="mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-lg font-semibold text-white hover:bg-emerald-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200 focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-50"
				data-coach={!disabled && ready
					? localize('Πατήστε «Κλείσε ραντεβού».', 'Press “Book appointment”.')
					: undefined}
				onclick={bookAppointment}
				disabled={disabled || selectedSlot === null}
			>
				<Check class="h-6 w-6" />
				{localize('Κλείσε ραντεβού', 'Book appointment')}
			</button>
		</div>
	{/if}
</div>
