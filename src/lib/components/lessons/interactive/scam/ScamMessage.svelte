<script lang="ts" module>
	export interface ScamCard {
		id: string;
		channel: 'email' | 'sms' | 'viber' | 'phone';
		/** SMS-only: Android or iPhone look (per-device lesson). Android when missing. */
		deviceVariant?: 'android' | 'ios';
		from: string;
		fromAddress?: string;
		subject?: string;
		body: string;
		link?: string;
		isScam: boolean;
		redFlags: string[];
		explanation: string;
		takeaway?: string;
	}

	/** «+30 698 0000000 (άγνωστος)» → the number, and what the phone says about it. */
	function splitNote(text: string): { main: string; note?: string } {
		const match = text.match(/^(.+?)\s*\(([^()]+)\)$/);
		return match ? { main: match[1], note: match[2] } : { main: text };
	}
</script>

<script lang="ts">
	/**
	 * One suspicious (or genuine) message, drawn like the screen it arrives on, so
	 * the learner practises looking where the tell is: the sender and the address.
	 */
	import { ChevronLeft, EllipsisVertical, Reply, Video, Volume2, VolumeX } from 'lucide-svelte';
	import { localize } from '$lib/i18n/ui';
	import DeviceSms from './DeviceSms.svelte';
	import MessageText from './MessageText.svelte';
	import PhoneStatusBar from './PhoneStatusBar.svelte';
	import ReplyBar from './ReplyBar.svelte';
	import SenderAvatar from './SenderAvatar.svelte';
	import { playPhoneRingtone, type RingtoneHandle } from './phoneRingtone';

	let {
		card
	}: {
		card: Pick<
			ScamCard,
			'channel' | 'deviceVariant' | 'from' | 'fromAddress' | 'subject' | 'body' | 'link'
		>;
	} = $props();

	const TIME = '10:42';
	const sender = $derived(splitNote(card.from));

	let ringing = $state(false);
	let activeRing: RingtoneHandle | null = null;

	function stopRing() {
		activeRing?.stop();
		activeRing = null;
		ringing = false;
	}

	function toggleRing() {
		if (ringing) {
			stopRing();
			return;
		}
		ringing = true;
		activeRing = playPhoneRingtone(() => {
			activeRing = null;
			ringing = false;
		});
	}

	$effect(() => {
		// Stop ringtone whenever the scenario card changes or component unmounts.
		void card;
		return () => stopRing();
	});
</script>

{#if card.channel === 'email'}
	<div class="overflow-hidden rounded-[14px] border border-slate-300 bg-white text-slate-900">
		<div
			class="flex items-center gap-4 border-b border-slate-200 bg-[#f6f8fc] px-4 py-2.5 text-slate-700"
			aria-hidden="true"
		>
			<ChevronLeft class="size-5" />
			<span class="text-base font-medium">{localize('Εισερχόμενα', 'Inbox')}</span>
			<Reply class="ml-auto size-5" />
			<EllipsisVertical class="size-5" />
		</div>
		<div class="px-4 pt-4 pb-6 sm:px-6">
			{#if card.subject}
				<p class="mb-4 text-xl leading-snug font-medium sm:text-2xl">{card.subject}</p>
			{/if}
			<div class="flex items-start gap-3">
				<SenderAvatar name={sender.main} class="size-11 bg-[#00639b] text-xl text-white" />
				<div class="min-w-0 flex-1 leading-snug">
					<p class="text-lg font-semibold break-words">{card.from}</p>
					{#if card.fromAddress}
						<p class="sender-detail text-base [overflow-wrap:anywhere] text-slate-800">
							<span class="sr-only">{localize('Διεύθυνση αποστολέα: ', 'Sender address: ')}</span
							>&lt;{card.fromAddress}&gt;
						</p>
					{/if}
					<p class="text-base text-slate-600">
						{localize('προς εμένα', 'to me')} · {localize('Σήμερα', 'Today')}
						{TIME}
					</p>
				</div>
			</div>
			<div class="mt-5">
				<p class="text-lg leading-relaxed whitespace-pre-line">{card.body}</p>
				{#if card.link}
					<!-- The button an email shows, and under it the address a mail program
					     reveals: that address is what the learner has to judge. -->
					<span
						class="mt-5 inline-block cursor-default rounded bg-[#0b57d0] px-6 py-2.5 text-base font-medium text-white select-none"
						aria-hidden="true"
					>
						{localize('Άνοιγμα συνδέσμου', 'Open link')}
					</span>
					<p class="mt-3 text-base leading-relaxed text-slate-700">
						{localize('Οδηγεί στη διεύθυνση:', 'Leads to this address:')}
						<span class="[overflow-wrap:anywhere] text-[#0b57d0] underline underline-offset-2"
							>{card.link}</span
						>
					</p>
				{/if}
			</div>
		</div>
	</div>
{:else}
	<div
		class="mx-auto w-full max-w-[25rem] overflow-hidden rounded-[2rem] border-[6px] border-slate-900 bg-white text-slate-900"
	>
		{#if card.channel === 'viber'}
			<div class="bg-[#665cac] text-white">
				<PhoneStatusBar time={TIME} />
				<div class="flex items-center gap-3 px-2 pt-1 pb-2.5">
					<ChevronLeft class="size-6 shrink-0" aria-hidden="true" />
					<SenderAvatar name={sender.main} class="size-10 bg-white text-lg text-[#665cac]" />
					<div class="min-w-0 flex-1 leading-snug">
						<p class="sender-detail text-lg font-semibold break-words">
							<span class="sr-only">{localize('Επαφή Viber: ', 'Viber contact: ')}</span
							>{sender.main}
						</p>
						<p class="text-base">Viber{sender.note ? ` · ${sender.note}` : ''}</p>
					</div>
					<Video class="size-6 shrink-0" aria-hidden="true" />
				</div>
			</div>
			<div class="bg-[#efeef6] px-3 pt-3 pb-5">
				<p class="mx-auto mb-3 w-fit rounded-full bg-white px-3 py-0.5 text-base text-slate-700">
					{localize('Σήμερα', 'Today')}
				</p>
				<div class="w-fit max-w-[90%] rounded-2xl rounded-tl-sm bg-white px-4 py-2.5">
					<MessageText body={card.body} link={card.link} />
					<p class="mt-1 text-right text-base text-slate-600">{TIME}</p>
				</div>
			</div>
			<ReplyBar />
		{:else if card.channel === 'phone'}
			<div class="bg-[#1f2933] text-white">
				<PhoneStatusBar time={TIME} />
				<div class="px-4 pt-4 pb-6 text-center leading-snug">
					<p class="text-base text-slate-200">{localize('Εισερχόμενη κλήση', 'Incoming call')}</p>
					<div class="relative mx-auto my-5 size-20">
						<span
							class="absolute -inset-2.5 rounded-full bg-slate-400/40 motion-safe:animate-pulse"
							aria-hidden="true"
						></span>
						<SenderAvatar
							name={sender.main}
							class="relative size-20 bg-slate-500 text-3xl text-white"
						/>
					</div>
					<p class="sender-detail text-2xl font-semibold break-words">{card.from}</p>
					{#if card.fromAddress}
						<p class="sender-detail mt-1 text-lg break-words text-slate-100 tabular-nums">
							{card.fromAddress}
						</p>
					{/if}
					<button
						type="button"
						onclick={toggleRing}
						aria-pressed={ringing}
						class="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-base font-medium text-white transition-colors hover:bg-white/20 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
					>
						{#if ringing}
							<VolumeX class="size-5 shrink-0" aria-hidden="true" />
							{localize('Σίγαση κουδουνίσματος', 'Stop ringing')}
						{:else}
							<Volume2 class="size-5 shrink-0" aria-hidden="true" />
							{localize('Ακούστε το κουδούνισμα', 'Play ringtone')}
						{/if}
					</button>
				</div>
			</div>
			<div class="px-4 py-4">
				<p class="mb-1 text-base font-semibold text-slate-600">
					{localize('Σηκώνετε το τηλέφωνο και ακούτε:', 'You pick up and hear:')}
				</p>
				<p class="text-lg leading-relaxed whitespace-pre-line">«{card.body}»</p>
				{#if card.link}
					<p class="mt-2 text-lg [overflow-wrap:anywhere]">
						<span class="sr-only">{localize('Αναφέρει: ', 'Says: ')}</span>{card.link}
					</p>
				{/if}
			</div>
		{:else}
			<DeviceSms
				deviceVariant={card.deviceVariant}
				from={sender.main}
				note={sender.note}
				body={card.body}
				link={card.link}
				time={TIME}
			/>
		{/if}
	</div>
{/if}
