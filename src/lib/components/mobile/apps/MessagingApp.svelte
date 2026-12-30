<script lang="ts">
	import Send from '@lucide/svelte/icons/send';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Video from '@lucide/svelte/icons/video';
	import Phone from '@lucide/svelte/icons/phone';
	import PhoneOff from '@lucide/svelte/icons/phone-off';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import Search from '@lucide/svelte/icons/search';
	import Plus from '@lucide/svelte/icons/plus';
	import Mic from '@lucide/svelte/icons/mic';
	import Camera from '@lucide/svelte/icons/camera';
	import MicOff from '@lucide/svelte/icons/mic-off';
	import SquarePen from '@lucide/svelte/icons/square-pen';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import type { MobileSimConversation, MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Shared messaging mini-app: SMS ('sms' channel) and Viber-like chat ('viber'
	 * channel, purple). SMS follows the phone: Google Messages on Android (blue
	 * sent bubbles, round avatars, search bar), iOS Messages on iPhone (green SMS
	 * bubbles, centred contact header). Semantic events (unchanged):
	 *   mobile-message-sent      { channel, conversationId, text }
	 *   mobile-videocall-started { conversationId }
	 *   mobile-sms-verdict       { conversationId, isScam }   (scam-spotting lesson)
	 * A sent message gets a «Παραδόθηκε» receipt and the thread list shows it as
	 * the latest line — the learner sees the effect of what they did.
	 */
	let {
		onEvent,
		conversations = [],
		channel = 'sms',
		title = localize('Μηνύματα', 'Messages'),
		verdictConversationId = null,
		variant = 'android'
	}: {
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		conversations?: MobileSimConversation[];
		channel?: 'sms' | 'viber';
		title?: string;
		/** When the open conversation matches, show «Ασφαλές/Ύποπτο» buttons. */
		verdictConversationId?: string | null;
		variant?: MobileVariant;
	} = $props();

	const isViber = $derived(channel === 'viber');
	const isIos = $derived(variant === 'ios');
	const isSamsung = $derived(variant === 'samsung');
	const isXiaomi = $derived(variant === 'xiaomi');

	let openId: string | null = $state(null);
	let draft = $state('');
	// Sent messages per conversation (appended after the seeded thread).
	let sent: Record<string, string[]> = $state({});
	let inVideoCall = $state(false);
	let callMuted = $state(false);
	let notice = $state('');
	let query = $state('');

	const open = $derived(conversations.find((c) => c.id === openId) ?? null);
	const fold = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
	const visible = $derived(
		query.trim()
			? conversations.filter((c) => fold(c.name).includes(fold(query.trim())))
			: conversations
	);

	const isGroup = (c: MobileSimConversation) => /ομάδα|group/i.test(c.name);
	const isUnknown = (c: MobileSimConversation) => /άγνωστ|unknown|\d{3}/i.test(c.name);
	const monogram = (c: MobileSimConversation) =>
		isUnknown(c) ? '?' : (c.name.trim()[0] ?? '?').toUpperCase();
	const lastLine = (c: MobileSimConversation) =>
		sent[c.id]?.at(-1) ?? c.messages.at(-1)?.text ?? '';

	function startVideoCall() {
		if (!open) return;
		inVideoCall = true;
		callMuted = false;
		onEvent('mobile-videocall-started', { conversationId: open.id });
	}

	function send() {
		const text = draft.trim();
		if (!text || !open) return;
		sent[open.id] = [...(sent[open.id] ?? []), text];
		draft = '';
		onEvent('mobile-message-sent', { channel, conversationId: open.id, text });
	}

	const inVerdictMode = $derived(open != null && open.id === verdictConversationId);

	function verdict(isScam: boolean) {
		if (!open) return;
		onEvent('mobile-sms-verdict', { conversationId: open.id, isScam });
	}

	// Bubble colours: Viber purple; SMS blue on Android (Google Messages), green on iPhone.
	const mine = $derived(
		isViber
			? 'bg-[#7360f2] text-white'
			: isIos
				? 'bg-[#34c759] text-white'
				: isSamsung
					? 'bg-[#2f6bf0] text-white'
					: isXiaomi
						? 'bg-[#1f74f0] text-white'
						: 'bg-[#0b57d0] text-white'
	);
	const theirs = $derived(
		isIos
			? 'bg-[#e9e9eb] text-slate-900'
			: isSamsung || isXiaomi
				? 'bg-[#eceef2] text-slate-900'
				: 'bg-[#e7edf5] text-slate-900'
	);
	const headerClass = $derived(
		isViber
			? 'bg-[#6652e0] text-white'
			: isIos && openId
				? 'bg-[#f6f6f6] text-slate-900'
				: isSamsung
					? 'bg-[#f7f7fa] text-slate-900'
					: 'bg-white text-slate-900'
	);
	const accent = $derived(
		isIos ? 'bg-[#34c759]' : isSamsung || isXiaomi ? 'bg-[#2f6bf0]' : 'bg-[#0b57d0]'
	);
	const avatarTint = $derived(
		isIos
			? 'bg-gradient-to-b from-[#a5abb8] to-[#858994]'
			: isSamsung
				? 'bg-[#6f8fd8]'
				: isXiaomi
					? 'bg-[#e08a4e]'
					: 'bg-[#0b57d0]'
	);
	const iconBtn =
		'flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-black/5';
</script>

<div
	data-testid="messaging-app"
	data-channel={channel}
	data-variant={variant}
	data-chrome={inVideoCall ? 'light' : isViber ? 'light-top' : undefined}
	class={cn(
		'relative flex h-full flex-col pb-[var(--sab)]',
		inVideoCall ? 'bg-slate-900' : isSamsung && !isViber && !open ? 'bg-[#f7f7fa]' : 'bg-white'
	)}
>
	{#if !open}
		<header class={cn('shrink-0 px-4 pt-[calc(var(--sat)+0.5rem)] pb-2', headerClass)}>
			{#if isIos && !isViber}
				<div class="-mr-2 flex justify-end">{@render composeButton()}</div>
			{/if}
			<p
				class={cn(
					'font-semibold',
					isViber
						? 'pb-1 text-xl'
						: isIos
							? 'text-[32px] leading-tight font-bold'
							: isSamsung
								? 'pt-4 pb-3 text-center text-[26px] font-medium'
								: isXiaomi
									? 'pt-2 text-[30px] leading-tight font-normal'
									: 'text-[22px] font-normal'
				)}
			>
				{title}
			</p>
			{#if !isViber}
				<label
					class={cn(
						'mt-2 flex h-11 items-center gap-2 px-3 text-sm text-slate-500',
						isIos
							? 'rounded-xl bg-[#e9e9ec]'
							: isSamsung
								? 'rounded-full bg-white'
								: 'rounded-full bg-[#eef1f6]'
					)}
				>
					<Search class="h-4 w-4" aria-hidden="true" />
					<input
						type="search"
						bind:value={query}
						placeholder={localize('Αναζήτηση συνομιλιών', 'Search conversations')}
						aria-label={localize('Αναζήτηση συνομιλιών', 'Search conversations')}
						class="min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-500"
					/>
				</label>
			{/if}
		</header>
		<ul
			class={cn(
				'min-h-0 divide-y divide-slate-200/70 overflow-y-auto bg-white',
				isSamsung && !isViber ? 'mx-3 mt-2 rounded-[24px]' : 'flex-1'
			)}
		>
			{#each visible as convo (convo.id)}
				<li>
					<button
						type="button"
						onclick={() => (openId = convo.id)}
						aria-label={`${localize('Συνομιλία με', 'Conversation with')} ${convo.name}`}
						class="flex min-h-[72px] w-full items-center gap-3 px-4 py-3 text-left transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none focus-visible:ring-inset active:bg-slate-100"
					>
						<span
							class={cn(
								'flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-semibold text-white',
								isViber ? 'bg-[#7360f2]' : isUnknown(convo) ? 'bg-slate-500' : avatarTint
							)}
							aria-hidden="true"
						>
							{isGroup(convo) ? '👥' : monogram(convo)}
						</span>
						<span class="min-w-0 flex-1">
							<span class="flex items-baseline justify-between gap-2">
								<span class="truncate text-base font-semibold text-slate-900">{convo.name}</span>
								<span class="shrink-0 text-[13px] text-slate-500"
									>{sent[convo.id]?.length ? localize('τώρα', 'now') : '10:12'}</span
								>
							</span>
							<span class="line-clamp-2 text-[15px] leading-snug text-slate-600"
								>{lastLine(convo)}</span
							>
						</span>
					</button>
				</li>
			{:else}
				<li class="px-4 py-8 text-center text-sm text-slate-500">
					{localize(
						`Καμία συνομιλία για «${query.trim()}».`,
						`No conversation for “${query.trim()}”.`
					)}
				</li>
			{/each}
		</ul>
		{#if !isViber}
			{#if !isIos}{@render composeButton()}{/if}
			{#if notice}
				<p
					class="absolute inset-x-4 bottom-[calc(var(--sab)+5rem)] rounded-xl bg-slate-900/90 px-3 py-2 text-[13px] text-white"
					role="status"
					aria-live="polite"
				>
					{notice}
				</p>
			{/if}
		{/if}
	{:else}
		<header
			class={cn(
				'flex shrink-0 items-center gap-1 px-2 pt-[var(--sat)] pb-2 text-sm font-semibold',
				headerClass,
				!isViber && 'border-b border-slate-200'
			)}
		>
			<button
				type="button"
				onclick={() => (openId = null)}
				aria-label={localize('Πίσω στις συνομιλίες', 'Back to conversations')}
				data-phone-back
				class={cn(iconBtn, isIos && !isViber && 'text-[#007aff]')}
			>
				<ChevronLeft class="h-6 w-6" aria-hidden="true" />
			</button>
			{#if isIos && !isViber}
				<span class="flex flex-1 flex-col items-center">
					<span
						class="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-b from-[#a5abb8] to-[#858994] text-lg text-white"
						aria-hidden="true">{isGroup(open) ? '👥' : monogram(open)}</span
					>
					<span class="mt-0.5 text-[12px] font-normal">{open.name}</span>
				</span>
			{:else}
				<span
					class={cn(
						'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm text-white',
						isViber ? 'bg-white/25' : avatarTint
					)}
					aria-hidden="true">{isGroup(open) ? '👥' : monogram(open)}</span
				>
				<span class="min-w-0 flex-1 truncate px-1 text-base">{open.name}</span>
			{/if}
			{#if isViber}
				<button
					type="button"
					onclick={() =>
						(notice = localize(
							'Φωνητική κλήση μέσω Viber. Σε αυτό το μάθημα χρησιμοποιούμε την κάμερα (βιντεοκλήση).',
							'Voice call via Viber. In this lesson we use the camera (video call).'
						))}
					aria-label={`${localize('Φωνητική κλήση με', 'Voice call with')} ${open.name}`}
					class={iconBtn}
				>
					<Phone class="h-5 w-5" aria-hidden="true" />
				</button>
				<button
					type="button"
					onclick={startVideoCall}
					aria-label={`${localize('Βιντεοκλήση με', 'Video call with')} ${open.name}`}
					class={iconBtn}
				>
					<Video class="h-6 w-6" aria-hidden="true" />
				</button>
			{:else}
				<button
					type="button"
					onclick={() =>
						(notice = localize(
							'Από εδώ καλείς τον αποστολέα. Δεν χρειάζεται σε αυτό το μάθημα.',
							'From here you call the sender. Not needed in this lesson.'
						))}
					aria-label={`${localize('Κλήση', 'Call')} ${open.name}`}
					class={iconBtn}
				>
					<Phone class="h-5 w-5" aria-hidden="true" />
				</button>
			{/if}
		</header>

		{#if inVideoCall}
			<!-- Mock βιντεοκλήση: αρκετά για να διδάξει το κουμπί & τον τερματισμό -->
			<div
				class="relative flex flex-1 flex-col items-center justify-center gap-4 bg-slate-900 text-white"
			>
				<span
					class="flex h-24 w-24 items-center justify-center rounded-full bg-slate-700 text-4xl"
					aria-hidden="true">👵</span
				>
				<p class="text-lg font-semibold">{open.name}</p>
				<p class="text-sm text-slate-300" role="status" aria-live="polite">
					{callMuted
						? localize('Το μικρόφωνό σου είναι κλειστό.', 'Your microphone is muted.')
						: localize('Η βιντεοκλήση ξεκίνησε…', 'Video call started…')}
				</p>
				<!-- Self-view thumbnail -->
				<span
					class="absolute top-3 right-3 flex h-24 w-16 items-center justify-center rounded-xl border border-white/30 bg-slate-700 text-2xl"
					aria-hidden="true">🙂</span
				>
				<div class="mt-4 flex items-center gap-4">
					<button
						type="button"
						onclick={() => (callMuted = !callMuted)}
						aria-pressed={callMuted}
						aria-label={localize('Σίγαση μικροφώνου', 'Mute microphone')}
						class={cn(
							'flex h-14 w-14 items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none',
							callMuted ? 'bg-white text-slate-900' : 'bg-white/20'
						)}
					>
						{#if callMuted}<MicOff class="h-6 w-6" aria-hidden="true" />{:else}<Mic
								class="h-6 w-6"
								aria-hidden="true"
							/>{/if}
					</button>
					<button
						type="button"
						onclick={() => (inVideoCall = false)}
						aria-label={localize('Τερματισμός βιντεοκλήσης', 'End video call')}
						class="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
					>
						<PhoneOff class="h-7 w-7" aria-hidden="true" />
					</button>
					<span
						class="flex h-14 w-14 items-center justify-center rounded-full bg-white/20"
						aria-hidden="true"><Camera class="h-6 w-6" /></span
					>
				</div>
			</div>
		{:else}
			<div
				class={cn(
					'flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-3',
					isViber ? 'bg-[#f1effb]' : 'bg-white'
				)}
			>
				{#if !isIos || isViber}
					<p class="mb-1 text-center text-[12px] text-slate-500">
						{isViber ? localize('Σήμερα', 'Today') : localize('SMS · Σήμερα', 'SMS · Today')}
					</p>
				{/if}
				{#each open.messages as msg, i (i)}
					<p
						class={cn(
							'max-w-[80%] px-3.5 py-2 text-base leading-snug',
							msg.from === 'me'
								? cn('self-end rounded-[20px] rounded-br-md', mine)
								: cn('self-start rounded-[20px] rounded-bl-md', theirs)
						)}
					>
						{msg.text}
					</p>
				{/each}
				{#each sent[open.id] ?? [] as text, i (i)}
					<p
						class={cn(
							'max-w-[80%] self-end rounded-[20px] rounded-br-md px-3.5 py-2 text-base leading-snug',
							mine
						)}
					>
						{text}
					</p>
					<span class="self-end pr-1 text-[12px] text-slate-500"
						>{isViber
							? localize('Προβλήθηκε ✓✓', 'Seen ✓✓')
							: localize('Παραδόθηκε', 'Delivered')}</span
					>
				{/each}
				{#if notice}
					<p
						class="mt-2 self-center rounded-xl bg-slate-900/80 px-3 py-1.5 text-center text-xs text-white"
						role="status"
						aria-live="polite"
					>
						{notice}
					</p>
				{/if}
			</div>

			{#if inVerdictMode}
				<div class="shrink-0 space-y-2 border-t border-slate-200 bg-white px-3 py-3">
					<p class="text-center text-sm text-slate-600">
						{localize(
							'Είναι αυτό το μήνυμα ασφαλές ή ύποπτο;',
							'Is this message safe or suspicious?'
						)}
					</p>
					<div class="flex gap-2">
						<button
							type="button"
							onclick={() => verdict(false)}
							class="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-base font-semibold text-white transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-emerald-700"
						>
							<ShieldCheck class="h-5 w-5" aria-hidden="true" />
							{localize('Ασφαλές', 'Safe')}
						</button>
						<button
							type="button"
							onclick={() => verdict(true)}
							class="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 text-base font-semibold text-white transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-red-700"
						>
							<TriangleAlert class="h-5 w-5" aria-hidden="true" />
							{localize('Ύποπτο', 'Suspicious')}
						</button>
					</div>
				</div>
			{:else}
				<form
					class={cn(
						'flex shrink-0 items-center gap-1.5 bg-white px-2 py-2',
						!isIos && 'border-t border-slate-200'
					)}
					onsubmit={(e) => {
						e.preventDefault();
						send();
					}}
				>
					<button
						type="button"
						onclick={() =>
							(notice = localize(
								'Από εδώ στέλνεις φωτογραφία ή αρχείο. Σε αυτό το μάθημα γράφεις κείμενο.',
								'From here you send a photo or file. In this lesson you type text.'
							))}
						aria-label={localize('Προσθήκη φωτογραφίας', 'Add photo')}
						class={cn(iconBtn, 'text-slate-600', isIos && !isViber && 'bg-[#e9e9eb]')}
					>
						<Plus class="h-6 w-6" aria-hidden="true" />
					</button>
					<input
						type="text"
						bind:value={draft}
						aria-label={localize('Γράψε μήνυμα', 'Write a message')}
						placeholder={isIos && !isViber
							? localize('Μήνυμα SMS', 'SMS message')
							: localize('Γράψε μήνυμα…', 'Write a message…')}
						class="min-h-[44px] min-w-0 flex-1 rounded-full border border-slate-300 px-4 text-base text-slate-900 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
					/>
					<button
						type="submit"
						aria-label={localize('Αποστολή', 'Send')}
						class={cn(
							'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:brightness-90',
							isViber ? 'bg-[#7360f2]' : accent
						)}
					>
						{#if isIos && !isViber}<ArrowUp class="h-6 w-6" aria-hidden="true" />{:else}<Send
								class="h-5 w-5"
								aria-hidden="true"
							/>{/if}
					</button>
				</form>
			{/if}
		{/if}
	{/if}
</div>

{#snippet composeButton()}
	<button
		type="button"
		onclick={() =>
			(notice = localize(
				'Νέο μήνυμα: διαλέγεις επαφή ή γράφεις αριθμό. Σε αυτό το μάθημα απαντάς σε υπάρχουσα συνομιλία.',
				'New message: choose a contact or type a number. In this lesson you reply in an existing conversation.'
			))}
		aria-label={localize('Νέο μήνυμα', 'New message')}
		class={cn(
			'flex items-center justify-center gap-2 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none',
			isIos
				? 'h-11 w-11 rounded-full text-[#007aff]'
				: 'absolute right-4 bottom-[calc(var(--sab)+1rem)] h-14 text-white shadow-lg',
			!isIos && accent,
			!isIos && (isSamsung || isXiaomi ? 'w-14 rounded-full' : 'rounded-2xl px-5')
		)}
	>
		<SquarePen class="h-6 w-6" aria-hidden="true" />
		{#if variant === 'android'}<span class="text-[15px] font-medium"
				>{localize('Νέο μήνυμα', 'New message')}</span
			>{/if}
	</button>
{/snippet}
