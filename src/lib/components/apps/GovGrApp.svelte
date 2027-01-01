<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { ShieldCheck, Download, FileText, UserPlus, LogIn } from 'lucide-svelte';
	import type { GovSimConfig } from '$lib/lessons/govSim';
	import { localize } from '$lib/i18n/ui';

	/**
	 * Isolated gov.gr / TaxisNet screen used by the `gov-simulation` lessonType.
	 * It renders exactly ONE screen (config.startScreen) and emits the semantic
	 * event the goal handlers expect, via `onEvent`:
	 *   login       → 'gov-login'            { success }
	 *   services    → 'gov-service-selected' { serviceId }
	 *   certificate → 'download-file'        { filename }
	 *   authorize   → 'gov-authorize'        { name, afm }
	 *
	 * Purely presentational otherwise. Realistic-but-not-photoreal, big targets,
	 * Greek-only copy — tuned for the ΚΑΠΗ / senior audience.
	 */
	let {
		config,
		onEvent,
		done = false
	} = $props<{
		config: GovSimConfig;
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		done?: boolean;
	}>();

	let login = $derived(config.startScreen === 'login');
	let exampleName = $derived(
		login
			? (config.demoUsername ?? 'kaph').trim()
			: localize('Μαρία Παπαδοπούλου', 'Maria Papadopoulou')
	);
	let exampleCode = $derived(login ? (config.demoPassword ?? '123456') : '000000000');
	let name = $state('');
	let code = $state('');
	let nameReady = $derived(name.trim() === exampleName);
	let codeReady = $derived(code.trim() === exampleCode);
	const exampleReady = $derived(nameReady && codeReady);
	let submitted = $state(false);
	let nameField = $state<HTMLInputElement>();
	let codeField = $state<HTMLInputElement>();

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (done) return;
		submitted = true;
		if (!nameReady || !codeReady) {
			(!nameReady ? nameField : codeField)?.focus();
			onEvent(login ? 'gov-login' : 'gov-authorization-incomplete', { success: false });
			return;
		}
		if (login) onEvent('gov-login', { success: true });
		else onEvent('gov-authorize', { name: exampleName, afm: exampleCode });
	}

	// ── Services screen ─────────────────────────────────────────────────────
	function selectService(serviceId: string) {
		if (done) return;
		onEvent('gov-service-selected', { serviceId });
	}

	// ── Certificate (download) screen ───────────────────────────────────────
	function downloadCertificate() {
		if (done) return;
		onEvent('download-file', { filename: config.certificate?.filename ?? 'vevaiosi.pdf' });
	}
</script>

<div
	class="flex h-full w-full flex-col overflow-y-auto bg-slate-50 [overflow-wrap:anywhere] text-slate-900"
>
	<!-- gov.gr header (shared visual language with the browser sim) -->
	<header
		data-guide="gov-header"
		class="flex items-center gap-3 border-b-4 border-[#003476] bg-white px-4 py-3"
	>
		<span class="rounded bg-[#003476] px-2.5 py-1.5 text-xl font-bold text-white"
			>{localize('Άσκηση', 'Practice')}</span
		>
		<div>
			<h1 class="text-2xl font-bold text-[#003476] lowercase">gov.gr</h1>
			<p class="text-base text-slate-600">
				{localize(
					'Ενιαία Ψηφιακή Πύλη της Δημόσιας Διοίκησης',
					'Unified Digital Portal of Public Administration'
				)}
			</p>
		</div>
	</header>

	<div class="flex-1 p-3">
		{#if login || config.startScreen === 'authorize'}
			<form
				class="mx-auto max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
				autocomplete="off"
				onsubmit={submit}
			>
				<h2 class="flex items-center gap-3 text-xl font-bold text-slate-900">
					{#if login}<LogIn class="size-6 shrink-0 text-[#003476]" />{:else}<UserPlus
							class="size-6 shrink-0 text-[#003476]"
						/>{/if}
					{login
						? localize('Σύνδεση με κωδικούς TaxisNet', 'Sign in with TaxisNet credentials')
						: localize('Χορήγηση εξουσιοδότησης', 'Grant authorization')}
				</h2>
				<p id="gov-example" class="rounded-lg bg-blue-50 p-3 font-medium text-blue-900">
					{localize(
						'Γράψτε μόνο τα παραδείγματα που βλέπετε παρακάτω. Μη βάλετε προσωπικά στοιχεία.',
						'Use only the examples below. Never enter personal details.'
					)}
				</p>
				<Button
					type="button"
					variant="outline"
					class="min-h-12 border-[#003476] text-base whitespace-normal text-[#003476]"
					data-guide={exampleReady ? undefined : login ? 'gov-login-button' : 'gov-authorize'}
					disabled={done}
					onclick={() => {
						name = exampleName;
						code = exampleCode;
						submitted = false;
					}}
				>
					{localize('Συμπλήρωση παραδείγματος', 'Fill in example')}
				</Button>
				<div>
					<label
						for={login ? 'gov-username' : 'gov-auth-name'}
						class="mb-1.5 block font-medium text-slate-800"
					>
						{login
							? localize('Όνομα χρήστη', 'Username')
							: localize('Ονοματεπώνυμο ατόμου', 'Full name of person')}
					</label>
					<strong id="name-example" class="block text-lg text-[#003476] select-text"
						>{exampleName}</strong
					>
					<input
						id={login ? 'gov-username' : 'gov-auth-name'}
						data-coach={!done && !nameReady
							? localize(`Γράψτε «${exampleName}».`, `Type “${exampleName}”.`)
							: undefined}
						data-coach-action="type"
						aria-describedby="gov-example name-example"
						aria-invalid={submitted && !nameReady}
						type="text"
						autocomplete="off"
						autocapitalize="off"
						spellcheck="false"
						class="w-full rounded-lg border border-slate-500 p-3 text-lg focus:ring-2 focus:ring-blue-700"
						bind:this={nameField}
						bind:value={name}
						disabled={done}
					/>
				</div>
				<div>
					<label
						for={login ? 'gov-password' : 'gov-auth-afm'}
						class="mb-1.5 block font-medium text-slate-800"
					>
						{login
							? localize('Κωδικός', 'Password')
							: localize('ΑΦΜ ατόμου', 'Tax ID (AFM) of person')}
					</label>
					<strong id="code-example" class="block text-lg text-[#003476] select-text"
						>{exampleCode}</strong
					>
					<input
						id={login ? 'gov-password' : 'gov-auth-afm'}
						data-coach={!done && nameReady && !codeReady
							? localize(`Γράψτε «${exampleCode}».`, `Type “${exampleCode}”.`)
							: undefined}
						data-coach-action="type"
						aria-describedby="gov-example code-example"
						aria-invalid={submitted && !codeReady}
						type={login ? 'password' : 'text'}
						autocomplete={login ? 'new-password' : 'off'}
						inputmode={/^\d+$/.test(exampleCode) ? 'numeric' : 'text'}
						class="w-full rounded-lg border border-slate-500 p-3 text-lg focus:ring-2 focus:ring-blue-700"
						bind:this={codeField}
						bind:value={code}
						disabled={done}
					/>
				</div>
				{#if submitted && (!nameReady || !codeReady)}
					<p class="font-medium text-red-800" role="alert">
						{localize(
							`Γράψτε «${!nameReady ? exampleName : exampleCode}» στο αντίστοιχο πεδίο.`,
							`Type “${!nameReady ? exampleName : exampleCode}” in the matching field.`
						)}
					</p>
				{/if}
				<Button
					type="submit"
					class="h-auto min-h-14 w-full bg-[#003476] py-3 text-lg whitespace-normal text-white hover:bg-[#00285c] focus-visible:ring-blue-600"
					data-guide={!exampleReady ? undefined : login ? 'gov-login-button' : 'gov-authorize'}
					data-coach={!done && nameReady && codeReady
						? login
							? localize('Πατήστε «Σύνδεση».', 'Press “Sign in”.')
							: localize('Πατήστε «Χορήγηση εξουσιοδότησης».', 'Press “Grant authorization”.')
						: undefined}
					disabled={done}
				>
					{login
						? localize('Σύνδεση', 'Sign in')
						: localize('Χορήγηση εξουσιοδότησης', 'Grant authorization')}
				</Button>
			</form>
		{:else if config.startScreen === 'services'}
			<!-- ── Service catalogue ──────────────────────────────────────── -->
			<div class="mx-auto max-w-3xl">
				<div class="mb-5 flex items-center gap-2 rounded-lg bg-green-50 px-4 py-3 text-green-800">
					<ShieldCheck class="h-5 w-5 shrink-0" />
					<p class="text-base font-medium">
						{localize(
							'Επιλέξτε την υπηρεσία της άσκησης.',
							'Choose the service for this exercise.'
						)}
					</p>
				</div>
				<div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-4">
					{#each config.services ?? [] as service (service.id)}
						<button
							class="flex items-start gap-4 rounded-xl border-2 border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#003476] hover:bg-blue-50 focus:border-[#003476] focus:ring-2 focus:ring-blue-200 focus:outline-none disabled:opacity-60"
							data-coach={!done && config.targetServiceId === service.id
								? localize(`Πατήστε «${service.label}».`, `Press “${service.label}”.`)
								: undefined}
							data-guide={`gov-service-${service.id}`}
							disabled={done}
							onclick={() => selectService(service.id)}
						>
							<span class="text-3xl" aria-hidden="true">{service.icon ?? '📄'}</span>
							<span>
								<span class="block text-lg font-bold text-slate-900">{service.label}</span>
								{#if service.description}
									<span class="mt-1 block text-base text-slate-600">{service.description}</span>
								{/if}
							</span>
						</button>
					{/each}
				</div>
			</div>
		{:else if config.startScreen === 'certificate'}
			<!-- ── Certificate download ───────────────────────────────────── -->
			<div class="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
				<div class="mb-6 flex items-center gap-3">
					<span class="rounded-full bg-blue-100 p-2 text-[#003476]"
						><FileText class="h-6 w-6" /></span
					>
					<div>
						<h2 class="text-xl font-bold text-slate-900">
							{config.certificate?.title ?? localize('Βεβαίωση', 'Certificate')}
						</h2>
						{#if config.certificate?.authority}
							<p class="text-base text-slate-600">{config.certificate.authority}</p>
						{/if}
					</div>
				</div>

				<!-- Faux document preview -->
				<div
					class="mb-6 space-y-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6"
				>
					<div class="h-3 w-2/3 rounded bg-slate-300"></div>
					<div class="h-3 w-full rounded bg-slate-200"></div>
					<div class="h-3 w-5/6 rounded bg-slate-200"></div>
					<div class="h-3 w-1/2 rounded bg-slate-200"></div>
					<div class="mt-4 flex items-center gap-2 text-base text-green-700">
						<ShieldCheck class="h-4 w-4" />
						{localize('Δείγμα εγγράφου', 'Sample document')}
					</div>
				</div>

				<Button
					class="flex h-auto min-h-14 w-full items-center justify-center gap-2 bg-[#003476] py-3 text-lg whitespace-normal text-white hover:bg-[#00285c] focus-visible:ring-blue-600"
					data-guide="gov-download"
					data-coach={!done
						? localize('Πατήστε «Λήψη εγγράφου».', 'Press “Download document”.')
						: undefined}
					disabled={done}
					onclick={downloadCertificate}
				>
					<Download class="h-5 w-5" />
					{localize(
						`Λήψη εγγράφου (${config.certificate?.filename ?? 'vevaiosi.pdf'})`,
						`Download document (${config.certificate?.filename ?? 'vevaiosi.pdf'})`
					)}
				</Button>
			</div>
		{/if}
	</div>
</div>
