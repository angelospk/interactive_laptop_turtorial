<script lang="ts">
	import type { MobileSimConfig } from '$lib/lessons/mobileSim';
	import QrCode from '@lucide/svelte/icons/qr-code';
	import ScanLine from '@lucide/svelte/icons/scan-line';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Zap from '@lucide/svelte/icons/zap';
	import SwitchCamera from '@lucide/svelte/icons/switch-camera';
	import { parseHost, evaluateLink } from '$lib/utils/mobileLink';
	import MobileBrowser from './MobileBrowser.svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Camera mini-app with a mock QR viewfinder (CURRICULUM_PLAN §4γ). The learner
	 * scans a QR, then must READ the link's host before opening it — the anti-scam
	 * skill. Semantic events:
	 *   mobile-qr-scanned {}
	 *   mobile-qr-link-opened { host, confirmed }
	 * The lesson decides whether the opened host is the official one; the app only
	 * surfaces the real host so the learner can judge it.
	 */
	let {
		coach,
		onEvent,
		qrUrl,
		targetHost = '',
		pageTitle = localize('gov.gr: Ενιαία Ψηφιακή Πύλη', 'gov.gr: Unified Digital Portal'),
		variant = 'android'
	}: {
		coach?: MobileSimConfig;
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		qrUrl: string;
		/** Expected official domain — used only to keep the opened-page copy honest. */
		targetHost?: string;
		pageTitle?: string;
		variant?: MobileVariant;
	} = $props();

	const isSamsung = $derived(variant === 'samsung');
	const isXiaomi = $derived(variant === 'xiaomi');

	let stage: 'viewfinder' | 'preview' | 'opened' = $state('viewfinder');
	// Camera chrome: mode strip + shutter, like the real app. Only «Σάρωση»
	// (the QR path) matters to a lesson; the rest explains itself.
	type Mode = 'photo' | 'video' | 'portrait';
	let mode: Mode = $state('photo');
	let shots = $state(0);
	let notice = $state('');
	const MODES: { id: Mode; label: string }[] = [
		{ id: 'video', label: localize('Βίντεο', 'Video') },
		{ id: 'photo', label: localize('Φωτογραφία', 'Photo') },
		{ id: 'portrait', label: localize('Πορτρέτο', 'Portrait') }
	];
	function shutter() {
		shots += 1;
		notice =
			mode === 'video'
				? localize(
						'Η εγγραφή βίντεο δεν περιλαμβάνεται στο μάθημα.',
						'Video recording is not included in this lesson.'
					)
				: localize(
						`Φωτογραφία ${shots} αποθηκεύτηκε στις Φωτογραφίες (προσομοίωση).`,
						`Photo ${shots} saved to Photos (simulation).`
					);
	}
	const host = $derived(parseHost(qrUrl) ?? '—');
	// Never claim an opened link is "safe/official" unless it truly is (codex/
	// CodeRabbit): for a lookalike host the opened page stays neutral + cautionary.
	const official = $derived(targetHost ? evaluateLink(qrUrl, targetHost).official : false);

	function scan() {
		stage = 'preview';
		onEvent('mobile-qr-scanned', {});
	}

	function openLink() {
		stage = 'opened';
		onEvent('mobile-qr-link-opened', { host, url: qrUrl, confirmed: true });
	}
</script>

<div
	data-testid="camera-app"
	data-variant={variant}
	data-chrome={stage === 'viewfinder' ? 'light' : undefined}
	class={cn('flex h-full flex-col', stage === 'viewfinder' ? 'bg-black' : 'bg-white')}
>
	{#if stage === 'viewfinder'}
		<div
			class="flex h-[calc(var(--sat)+2.75rem)] shrink-0 items-end justify-between px-4 pb-2 text-white"
		>
			<span class="flex items-center gap-1 text-[13px]"
				><Zap class="h-4 w-4" aria-hidden="true" /> {localize('Αυτόματο', 'Auto')}</span
			>
			<span class="rounded-full bg-white/15 px-2.5 py-1 text-[13px] font-semibold">1×</span>
		</div>
		<!-- What the lens sees: a wall above a table, with the poster (or a plant) on it -->
		<div
			class={cn(
				'relative flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-hidden bg-[linear-gradient(180deg,#cfc6b8_0%,#b9ad9b_71%,#7a5b43_71%,#5e432f_100%)] px-4',
				isSamsung && 'rounded-[20px]',
				isXiaomi && 'rounded-[12px]'
			)}
		>
			<div class="relative p-3">
				{#if qrUrl}
					<div
						class="flex flex-col items-center bg-white px-5 pt-4 pb-3 shadow-[0_10px_24px_rgba(0,0,0,0.35)]"
					>
						<p class="mb-1 text-[13px] font-bold text-[#003476]">
							{localize('Ψηφιακές υπηρεσίες', 'Digital services')}
						</p>
						<QrCode class="h-32 w-32 text-slate-900" strokeWidth={1.6} aria-hidden="true" />
					</div>
				{:else}
					<svg viewBox="0 0 80 110" class="h-48" aria-hidden="true">
						<path
							d="M40 70C36 40 14 44 8 18c22 0 32 18 32 34 0-22 8-42 30-44 0 26-20 32-26 62z"
							fill="#3f7d4e"
						/>
						<path d="M40 70c-2-26-2-44 0-58 6 16 6 38 2 58z" fill="#5da06b" />
						<path d="M20 68h40l-5 36H25z" fill="#d97b4f" />
						<path d="M17 64h46v9H17z" fill="#c4683e" />
					</svg>
				{/if}
				<!-- focus corners -->
				{#each ['top-0 left-0 border-t-[3px] border-l-[3px]', 'top-0 right-0 border-t-[3px] border-r-[3px]', 'bottom-0 left-0 border-b-[3px] border-l-[3px]', 'right-0 bottom-0 border-r-[3px] border-b-[3px]'] as corner (corner)}
					<span
						class={cn(
							'pointer-events-none absolute h-6 w-6',
							variant === 'ios' ? 'border-[#ffd60a]' : 'border-white',
							corner
						)}
						aria-hidden="true"
					></span>
				{/each}
			</div>
			{#if qrUrl}
				<p class="rounded-full bg-black/55 px-3 py-1 text-center text-sm text-white">
					{localize('Στόχευσε τον κωδικό QR και σάρωσέ τον.', 'Aim at the QR code and scan it.')}
				</p>
				<button
					type="button"
					data-coach={coach ? localize('Σαρώστε τον κωδικό QR.', 'Scan the QR code.') : undefined}
					onclick={scan}
					class="flex min-h-[52px] items-center gap-2 rounded-full bg-[#ffd60a] px-6 text-base font-semibold text-slate-900 shadow-lg focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
				>
					<ScanLine class="h-5 w-5" aria-hidden="true" />
					{localize('Σάρωση κωδικού', 'Scan code')}
				</button>
			{:else}
				<p class="rounded-full bg-black/55 px-3 py-1 text-center text-sm text-white">
					{localize('Στόχευσε και πάτησε το στρογγυλό κουμπί.', 'Aim and press the round button.')}
				</p>
			{/if}
			{#if notice}
				<p
					class="absolute inset-x-4 bottom-3 rounded-xl bg-black/80 px-3 py-2 text-center text-[15px] leading-snug text-white"
					role="status"
					aria-live="polite"
				>
					{notice}
				</p>
			{/if}
		</div>
		<!-- Mode strip + shutter row -->
		<div class="shrink-0 bg-black px-4 pt-2 pb-[calc(var(--sab)+0.5rem)] text-white">
			<div
				class="mb-2 flex justify-center gap-2 text-[13px] font-medium"
				role="tablist"
				aria-label={localize('Λειτουργία κάμερας', 'Camera mode')}
			>
				{#each MODES as m (m.id)}
					<button
						type="button"
						role="tab"
						aria-selected={mode === m.id}
						onclick={() => (mode = m.id)}
						class={cn(
							'min-h-11 px-2 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none',
							mode === m.id
								? variant === 'ios'
									? 'text-[#ffd60a]'
									: isXiaomi
										? 'text-[#ffb340]'
										: 'text-black'
								: 'text-white/80'
						)}
						><span
							class={cn(
								'rounded-full px-2.5 py-1',
								mode === m.id && (variant === 'android' || isSamsung) && 'bg-white'
							)}>{m.label}</span
						></button
					>
				{/each}
			</div>
			<div class="grid grid-cols-3 items-center">
				<span
					class={cn(
						'mx-auto h-12 w-12 border-2 border-white/80 bg-[linear-gradient(180deg,#8ecae6_0_45%,#219ebc_45%_70%,#f0d9a8_70%)]',
						variant === 'ios' ? 'rounded-lg' : 'rounded-full'
					)}
					aria-label={localize('Τελευταία φωτογραφία', 'Last photo')}
					role="img"
				></span>
				<button
					type="button"
					onclick={shutter}
					aria-label={localize('Λήψη φωτογραφίας', 'Take photo')}
					class="mx-auto flex h-[68px] w-[68px] items-center justify-center rounded-full border-4 border-white focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:scale-95"
				>
					<span
						class={cn(
							'h-[54px] w-[54px] rounded-full',
							mode === 'video' ? 'bg-red-500' : 'bg-white'
						)}
						aria-hidden="true"
					></span>
				</button>
				<button
					type="button"
					onclick={() =>
						(notice = localize(
							'Αλλαγή κάμερας: μπροστά/πίσω. Δεν χρειάζεται στο μάθημα.',
							'Switch camera: front/back. Not needed in the lesson.'
						))}
					aria-label={localize('Αλλαγή κάμερας', 'Switch camera')}
					class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/15 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
					><SwitchCamera class="h-6 w-6" aria-hidden="true" /></button
				>
			</div>
		</div>
	{:else if stage === 'preview'}
		<div class="flex flex-1 flex-col justify-center gap-4 px-6 pt-[var(--sat)] pb-[var(--sab)]">
			<p class="text-base text-slate-700">
				{localize('Ο κωδικός QR οδηγεί σε αυτόν τον σύνδεσμο:', 'The QR code leads to this link:')}
			</p>
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
				<p class="text-[14px] text-slate-600">{localize('Διεύθυνση', 'Address')}</p>
				<p data-testid="qr-host" class="text-lg font-bold break-all text-slate-900">{host}</p>
				<p class="mt-1 text-[14px] break-all text-slate-600">{qrUrl}</p>
			</div>
			<p class="text-base text-slate-700">
				{localize(
					'Πριν ανοίξεις: είναι η διεύθυνση το ',
					'Before you open it: is the address the '
				)}<strong>{localize('επίσημο gov.gr', 'official gov.gr')}</strong>{localize(
					'; Αν όχι, μην τη εμπιστεύεσαι.',
					'? If not, don’t trust it.'
				)}
			</p>
			<button
				type="button"
				data-coach={coach && official
					? localize('Ανοίξτε τον επίσημο σύνδεσμο.', 'Open the official link.')
					: undefined}
				onclick={openLink}
				class="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-blue-600 text-base font-semibold text-white focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
			>
				<ExternalLink class="h-5 w-5" aria-hidden="true" />
				{localize('Άνοιγμα συνδέσμου', 'Open link')}
			</button>
			<button
				type="button"
				data-phone-back
				data-coach={coach && !official
					? localize('Επιστρέψτε στην κάμερα.', 'Return to the camera.')
					: undefined}
				onclick={() => (stage = 'viewfinder')}
				class="min-h-[44px] text-base font-medium text-slate-600 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
			>
				{localize('Άκυρο, δεν το εμπιστεύομαι', 'Cancel, I don’t trust it')}
			</button>
		</div>
	{:else}
		<MobileBrowser url={qrUrl} {variant}>
			{#if official}
				<div class="space-y-3 p-5">
					<p class="text-lg font-bold text-slate-900">{pageTitle}</p>
					<p class="text-base text-slate-700">
						{localize(
							`Άνοιξες τον επίσημο σύνδεσμο (${host}). Εδώ θα έβρισκες τις ψηφιακές υπηρεσίες του Δημοσίου.`,
							`You opened the official link (${host}). This is where you would find public digital services.`
						)}
					</p>
				</div>
			{:else}
				<div class="space-y-3 p-5">
					<p class="text-lg font-bold text-slate-900">{host}</p>
					<p class="text-base text-red-700">
						{localize(
							'Προσοχή: η διεύθυνση δεν φαίνεται να είναι το επίσημο gov.gr. Μην δίνεις προσωπικά στοιχεία εδώ.',
							'Caution: the address does not look like the official gov.gr. Do not give personal details here.'
						)}
					</p>
				</div>
			{/if}
		</MobileBrowser>
	{/if}
</div>
