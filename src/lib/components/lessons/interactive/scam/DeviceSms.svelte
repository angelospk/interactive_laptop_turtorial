<script lang="ts">
	/**
	 * An SMS the way it appears on the two phone families the learners use:
	 * Android (Google Messages) and iPhone (iOS Messages). A scam looks slightly
	 * different on each, but its red flags (sender, link, urgency) are the same.
	 * Presentational only: ScamSpotterLesson owns the answer and the score.
	 */
	import { ChevronLeft, EllipsisVertical } from 'lucide-svelte';
	import { localize } from '$lib/i18n/ui';
	import MessageText from './MessageText.svelte';
	import PhoneStatusBar from './PhoneStatusBar.svelte';
	import ReplyBar from './ReplyBar.svelte';
	import SenderAvatar from './SenderAvatar.svelte';

	let {
		deviceVariant = 'android',
		from,
		note,
		body,
		link,
		time = '10:42'
	}: {
		/** Which phone to mimic. */
		deviceVariant?: 'android' | 'ios';
		/** Sender name or number shown in the header. */
		from: string;
		/** What the phone adds about the sender, e.g. «άγνωστος». */
		note?: string;
		body: string;
		link?: string;
		/** Clock on the phone, and the time the message came in. */
		time?: string;
	} = $props();

	const isIos = $derived(deviceVariant === 'ios');
</script>

<div data-testid="device-sms" data-variant={deviceVariant} class="bg-white text-slate-900">
	<PhoneStatusBar {time} class={isIos ? 'bg-[#f6f6f6]' : ''} />
	{#if isIos}
		<div
			class="relative border-b border-slate-300 bg-[#f6f6f6] px-12 pt-1 pb-2 text-center leading-snug"
		>
			<ChevronLeft class="absolute top-4 left-2 size-7 text-[#007aff]" aria-hidden="true" />
			<SenderAvatar name={from} class="mx-auto mb-1 size-11 bg-[#8e8e93] text-xl text-white" />
			<p class="sender-detail text-base font-semibold break-words">
				<span class="sr-only">{localize('Αποστολέας: ', 'Sender: ')}</span>{from}
			</p>
			{#if note}<p class="text-base text-slate-600">{note}</p>{/if}
		</div>
	{:else}
		<div class="flex items-center gap-3 border-b border-slate-200 px-2 py-2">
			<ChevronLeft class="size-6 shrink-0 text-slate-700" aria-hidden="true" />
			<SenderAvatar name={from} class="size-10 bg-[#c2e7ff] text-lg text-[#004a77]" />
			<div class="min-w-0 flex-1 leading-snug">
				<p class="sender-detail text-lg font-medium break-words">
					<span class="sr-only">{localize('Αποστολέας: ', 'Sender: ')}</span>{from}
				</p>
				{#if note}<p class="text-base text-slate-600">{note}</p>{/if}
			</div>
			<EllipsisVertical class="size-5 shrink-0 text-slate-700" aria-hidden="true" />
		</div>
	{/if}

	<div class="px-3 pt-3 pb-5">
		<p class="mb-3 text-center text-base text-slate-600">
			{isIos ? localize('Μήνυμα SMS', 'Text Message') : 'SMS'} · {localize('Σήμερα', 'Today')}
			{time}
		</p>
		<div
			class="w-fit max-w-[88%] px-4 py-2.5 {isIos
				? 'rounded-[20px] rounded-bl-md bg-[#e9e9eb]'
				: 'rounded-[22px] rounded-tl-md bg-[#e9eef6]'}"
		>
			<MessageText {body} {link} />
		</div>
	</div>
	<ReplyBar />
</div>
