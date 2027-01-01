<script lang="ts">
	import { tick } from 'svelte';
	import PhotosApp from './PhotosApp.svelte';
	import { contactPicture, type PracticePhoto } from '../practicePhotos';
	import ImageIcon from '@lucide/svelte/icons/image';
	import type {
		MobileSimConfig,
		MobileSimConversation as Chat,
		MobileVariant
	} from '$lib/lessons/mobileSim';
	import { localize as t } from '$lib/i18n/ui';
	import { phoneTime } from '../phoneTime';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import MessageSquarePlus from '@lucide/svelte/icons/message-square-plus';
	import SquarePen from '@lucide/svelte/icons/square-pen';
	import CheckCheck from '@lucide/svelte/icons/check-check';
	import Search from '@lucide/svelte/icons/search';
	import Phone from '@lucide/svelte/icons/phone';
	import PhoneOff from '@lucide/svelte/icons/phone-off';
	import Video from '@lucide/svelte/icons/video';
	import VideoOff from '@lucide/svelte/icons/video-off';
	import Mic from '@lucide/svelte/icons/mic';
	import MicOff from '@lucide/svelte/icons/mic-off';
	import Smile from '@lucide/svelte/icons/smile';
	import SendHorizontal from '@lucide/svelte/icons/send-horizontal';
	import Menu from '@lucide/svelte/icons/menu';
	import Users from '@lucide/svelte/icons/users';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import X from '@lucide/svelte/icons/x';

	let {
		coach,
		conversations,
		variant,
		onEvent
	}: {
		coach?: MobileSimConfig;
		conversations: Chat[];
		variant: MobileVariant;
		onEvent: (action: string, data?: Record<string, unknown>) => void;
	} = $props();

	const ios = $derived(variant === 'ios');
	const fold = (s: string) =>
		s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ς', 'σ');
	const group = (c: Chat) => c.id === 'family' || /ομαδα|group/.test(fold(c.name));
	const tabs = $derived([
		{ id: 'chats', name: t('Συνομιλίες', 'Chats'), icon: MessageCircle },
		{ id: 'calls', name: t('Κλήσεις', 'Calls'), icon: Phone },
		{ id: 'more', name: t('Άλλα', 'More'), icon: Menu }
	] as const);
	let page = $state<'chats' | 'calls' | 'more' | 'new' | 'groups'>('chats');
	let searching = $state(false);
	let query = $state('');
	let open = $state.raw<Chat | null>(null);
	let panel = $state<'info' | 'emoji' | 'voice' | null>(null);
	let album = $state(false);
	let photoButton = $state<HTMLButtonElement>();
	let call = $state<'voice' | 'video' | null>(null);
	let muted = $state(false);
	let camera = $state(false);
	let searchInput = $state<HTMLInputElement>();
	let history = $state<HTMLDivElement>();
	let input = $state<HTMLInputElement>();
	let drafts = $state<Record<string, string>>({});
	let sent = $state<Record<string, { text: string; time: string; photo?: PracticePhoto }[]>>({});
	let recent = $state<string[]>([]);
	// Fill out the standard family exercise without changing the order of its targets.
	const examples: Chat[] = [
		{
			id: 'viber-neighbour',
			name: t('Κατερίνα (γειτόνισσα)', 'Katerina (neighbour)'),
			messages: [
				{ from: 'them', text: t('Πάμε για καφέ το πρωί;', 'Coffee in the morning?') },
				{ from: 'me', text: t('Ναι, στις δέκα! ☕', 'Yes, at ten! ☕') }
			]
		},
		{
			id: 'viber-walk',
			name: t('Περίπατοι (ομάδα)', 'Walking club (group)'),
			messages: [
				{ from: 'them', text: t('Μαρία: Ραντεβού στην πλατεία.', 'Maria: Meet at the square.') },
				{ from: 'them', text: t('Νίκος: Θα είμαι εκεί!', 'Nikos: I’ll be there!') }
			]
		},
		{
			id: 'viber-anna',
			name: t('Άννα', 'Anna'),
			messages: [{ from: 'them', text: t('Χρόνια πολλά! 🌷', 'Happy birthday! 🌷') }]
		}
	];
	const chats = $derived(
		conversations.some((c) => c.id === 'eleni') && conversations.some((c) => c.id === 'giorgos')
			? [
					...conversations,
					...examples.filter((example) => !conversations.some((c) => c.id === example.id))
				]
			: conversations
	);
	const position = (chat: Chat) => chats.findIndex((c) => c.id === chat.id);
	const ordered = $derived([...chats].sort((a, b) => recent.indexOf(b.id) - recent.indexOf(a.id)));
	const visible = $derived(
		ordered.filter(
			(c) =>
				(page !== 'groups' || group(c)) &&
				(page !== 'calls' || !group(c)) &&
				fold(c.name).includes(fold(query.trim()))
		)
	);
	const right = $derived(!!coach && !!open && open.id === coach.targetConversationId);
	const targetVisible = $derived(
		page !== 'more' && visible.some((c) => c.id === coach?.targetConversationId)
	);
	const sharing = $derived(right && coach?.goal === 'mobile-send-chat' && !!coach.targetPhotoId);
	const composing = $derived(right && coach?.goal === 'mobile-send-chat' && !sharing);
	const draft = $derived(open ? (drafts[open.id] ?? '') : '');
	const back = t('Πίσω στις συνομιλίες', 'Back to conversations');
	const searchLabel = t('Αναζήτηση συνομιλιών', 'Search conversations');
	const today = t('Σήμερα', 'Today');
	const yesterday = t('Χθες', 'Yesterday');
	// The simulator supplies messages without timestamps. Keep them stable across searches.
	const now = Date.now();
	function stamp(chat: Chat, offset = 0) {
		const index = position(chat);
		const minutesAgo = index < 2 ? 5 + index * 46 : 1440 * (index - 1);
		const date = new Date(now - (minutesAgo + offset) * 60000);
		return {
			day:
				index > 2
					? date.toLocaleDateString(t('el-GR', 'en-GB'), { day: 'numeric', month: 'numeric' })
					: date.toDateString() === new Date(now).toDateString()
						? today
						: yesterday,
			time: phoneTime(date)
		};
	}
	function navigate(next: typeof page) {
		page = next;
		searching = false;
		query = '';
		panel = null;
		open = null;
	}
	async function startSearch() {
		searching = true;
		await tick();
		searchInput?.focus();
	}
	async function scrollDown() {
		await tick();
		if (history) history.scrollTop = history.scrollHeight;
	}
	function enter(chat: Chat) {
		navigate('chats');
		open = chat;
		scrollDown();
	}
	async function closeAlbum() {
		album = false;
		await tick();
		photoButton?.focus();
		scrollDown();
	}
	function sendPhoto(photo: PracticePhoto) {
		if (!open || !album) return;
		const id = open.id;
		sent[id] = [
			...(sent[id] ?? []),
			{ text: t('Φωτογραφία', 'Photo'), photo, time: phoneTime(new Date()) }
		];
		recent = [...recent.filter((item) => item !== id), id];
		closeAlbum();
		onEvent('mobile-photo-sent', { channel: 'viber', conversationId: id, photoId: photo.id });
	}
	function send() {
		const text = draft.trim();
		if (!open || !text) return;
		const id = open.id;
		sent[id] = [...(sent[id] ?? []), { text, time: phoneTime(new Date()) }];
		recent = [...recent.filter((item) => item !== id), id];
		drafts[id] = '';
		panel = null;
		scrollDown();
		onEvent('mobile-message-sent', { channel: 'viber', conversationId: id, text });
	}
	function startCall(chat: Chat, kind: 'voice' | 'video') {
		open = chat;
		panel = null;
		call = kind;
		muted = false;
		camera = kind === 'video';
		if (camera) onEvent('mobile-videocall-started', { conversationId: chat.id });
	}
	function endCall() {
		call = null;
		if (page === 'calls') open = null;
		else scrollDown();
	}
</script>

{#snippet avatar(chat: Chat, size = 54)}
	{@const picture = contactPicture(chat.id)}
	<span
		class="avatar"
		style:width={size + 'px'}
		style:height={size + 'px'}
		style:font-size={size * 0.45 + 'px'}
		style:background-color={group(chat)
			? '#6b5acb'
			: ['#b74769', '#246e9a', '#307968', '#9b5729'][position(chat) % 4]}
		aria-hidden="true"
	>
		{#if picture}<img src={picture} alt="" class="h-full w-full rounded-full object-cover" />
		{:else if group(chat)}<Users size={size * 0.6} />{:else}{chat.name
				.trim()[0]
				?.toUpperCase()}{/if}
	</span>
{/snippet}
{#snippet arrow()}
	{#if ios}<ChevronLeft size={30} />{:else}<ArrowLeft />{/if}
{/snippet}
{#snippet seen()}
	<span class="seen"
		><CheckCheck size={18} /><span class="sr-only">{t('Προβλήθηκε ✓✓', 'Seen ✓✓')}</span></span
	>
{/snippet}
{#snippet callButtons(chat: Chat)}
	<button
		type="button"
		aria-label={t('Φωνητική κλήση με', 'Voice call with') + ' ' + chat.name}
		onclick={() => startCall(chat, 'voice')}><Phone size={22} /></button
	>
	<button
		type="button"
		data-coach={right && panel !== 'info' && coach?.goal === 'mobile-start-videocall'
			? t('Πατήστε την κάμερα.', 'Tap the video camera.')
			: undefined}
		aria-label={t('Βιντεοκλήση με', 'Video call with') + ' ' + chat.name}
		onclick={() => startCall(chat, 'video')}><Video size={25} /></button
	>
{/snippet}
{#snippet newChat()}
	<button
		type="button"
		class={{ fab: !ios }}
		aria-label={t('Νέα συνομιλία', 'New chat')}
		onclick={() => navigate('new')}
	>
		{#if ios}<SquarePen />{:else}<MessageSquarePlus size={27} />{/if}
	</button>
{/snippet}

<div
	class={['viber', { ios, calling: !!call }]}
	data-testid="messaging-app"
	data-channel="viber"
	data-variant={variant}
	data-chrome={call ? 'light' : undefined}
>
	{#if open && call}
		<div class="call">
			<p>Viber · {t('Προσομοίωση', 'Simulation')}</p>
			{@render avatar(open, 94)}
			<strong class="phone-text">{open.name}</strong>
			<p role="status">
				{muted
					? t('Το μικρόφωνό σου είναι κλειστό.', 'Your microphone is muted.')
					: camera
						? t('Η βιντεοκλήση ξεκίνησε…', 'Video call started…')
						: t('Φωνητική κλήση', 'Voice call')}
			</p>
			<div class="controls">
				<button
					type="button"
					aria-pressed={muted}
					aria-label={t('Σίγαση μικροφώνου', 'Mute microphone')}
					onclick={() => (muted = !muted)}
					>{#if muted}<MicOff />{:else}<Mic />{/if}</button
				>
				<button
					type="button"
					class="end"
					data-phone-back
					data-coach={coach
						? call === 'video'
							? t('Κλείστε τη βιντεοκλήση.', 'End the video call.')
							: t('Κλείστε την κλήση.', 'End the call.')
						: undefined}
					aria-label={call === 'video'
						? t('Τερματισμός βιντεοκλήσης', 'End video call')
						: t('Τερματισμός κλήσης', 'End call')}
					onclick={endCall}><PhoneOff /></button
				>
				{#if call === 'video'}<button
						type="button"
						aria-pressed={camera}
						aria-label={t('Κάμερα', 'Camera')}
						onclick={() => (camera = !camera)}
						>{#if camera}<Video />{:else}<VideoOff />{/if}</button
					>{/if}
			</div>
		</div>
	{:else if open && album}
		<PhotosApp
			{variant}
			share={{
				recipient: open.name,
				target: sharing ? coach?.targetPhotoId : undefined,
				returnToChat: !!coach && !sharing,
				cancel: closeAlbum,
				send: sendPhoto
			}}
		/>
	{:else if open}
		{@const chat = open}
		{@const date = stamp(chat)}
		<header class="thread">
			<button
				type="button"
				aria-label={back}
				data-phone-back={!panel ? true : undefined}
				data-coach={coach && !right && panel !== 'info'
					? t('Επιστρέψτε στις συνομιλίες.', 'Return to conversations.')
					: undefined}
				onclick={() => navigate('chats')}>{@render arrow()}</button
			>
			<button
				type="button"
				class="identity"
				aria-expanded={panel === 'info'}
				onclick={() => (panel = panel === 'info' ? null : 'info')}
			>
				{#if !ios}{@render avatar(chat, 36)}{/if}
				<span
					><strong>{chat.name} <ChevronDown size={14} class="inline" /></strong>
					<small
						>{group(chat) ? t('Ομαδική συνομιλία', 'Group chat') : t('Σε σύνδεση', 'Online')}</small
					></span
				>
			</button>
			{@render callButtons(chat)}
		</header>
		{#if panel === 'info'}
			<div class="info">
				{@render avatar(chat, 72)}
				<strong class="phone-text">{chat.name}</strong>
				{#if group(chat)}
					<p>{t('Μέλη', 'Members')}</p>
					{#each [...new Set(chat.messages
								.filter((m) => m.from === 'them' && m.text.includes(':'))
								.map((m) => m.text.split(':')[0]))] as name (name)}
						<span>{name}</span>
					{/each}
					<span>{t('Εσείς', 'You')}</span>
				{/if}
				<button
					type="button"
					data-phone-back
					data-coach={coach ? t('Επιστρέψτε στη συνομιλία.', 'Return to chat.') : undefined}
					onclick={() => (panel = null)}><MessageCircle />{t('Μήνυμα', 'Message')}</button
				>
			</div>
		{:else}
			<div class="history" bind:this={history}>
				<span class="day">{date.day}</span>
				{#each chat.messages as message, i (i)}
					{@const sender =
						group(chat) && message.from === 'them'
							? message.text.match(/^([^:]+:)\s*/)?.[0]
							: undefined}
					<p class={['bubble phone-text', { mine: message.from === 'me' }]}>
						{#if sender}<strong class="sender">{sender}</strong>{/if}{message.text.slice(
							sender?.length ?? 0
						)}
						<small
							>{stamp(chat, chat.messages.length - i - 1)
								.time}{#if message.from === 'me'}{@render seen()}{/if}</small
						>
					</p>
				{/each}
				{#if date.day !== today && sent[chat.id]?.length}<span class="day">{today}</span>{/if}
				{#each sent[chat.id] ?? [] as message, i (i)}
					<p class="bubble mine phone-text">
						{#if message.photo}
							<img
								src={message.photo.src}
								alt={message.photo.name}
								class="aspect-square w-36 rounded-xl object-cover"
							/>
						{:else}{message.text}{/if}<small>{message.time}{@render seen()}</small>
					</p>
				{/each}
			</div>
			{#if panel}
				<div class="tray">
					{#if panel === 'emoji'}
						{#each ['😊', '❤️', '👍', '😂', '🌷'] as emoji (emoji)}
							<button
								type="button"
								onclick={() => {
									drafts[chat.id] = draft + emoji;
									panel = null;
									input?.focus();
								}}>{emoji}</button
							>
						{/each}
					{:else}
						<span
							>{t(
								'Στο Viber κρατάτε πατημένο το μικρόφωνο. Εδώ δεν γίνεται ηχογράφηση.',
								'In Viber, hold the microphone. This exercise never records audio.'
							)}</span
						>
					{/if}
					<button
						type="button"
						data-phone-back
						aria-label={t('Κλείσιμο', 'Close')}
						onclick={() => (panel = null)}><X /></button
					>
				</div>
			{/if}
			<form
				onsubmit={(e) => {
					e.preventDefault();
					send();
				}}
			>
				<div class="field">
					<button
						type="button"
						aria-label={t('Εικονίδια', 'Emoji')}
						aria-expanded={panel === 'emoji'}
						onclick={() => (panel = panel === 'emoji' ? null : 'emoji')}><Smile /></button
					>
					<input
						type="text"
						bind:this={input}
						value={draft}
						oninput={(e) => (drafts[chat.id] = e.currentTarget.value)}
						onfocus={() => {
							panel = null;
							scrollDown();
						}}
						enterkeyhint="send"
						autocomplete="off"
						class="phone-text"
						data-coach={composing && !draft.trim()
							? t('Γράψτε ένα σύντομο μήνυμα.', 'Type a short message.')
							: undefined}
						data-coach-action="type"
						aria-label={t('Γράψε μήνυμα', 'Write a message')}
						placeholder={t('Γράψε μήνυμα…', 'Write a message…')}
					/>
				</div>
				{#if !draft.trim() || sharing}
					<button
						type="button"
						bind:this={photoButton}
						aria-label={t('Φωτογραφίες', 'Photos')}
						data-coach={sharing
							? t('Πατήστε την εικόνα δίπλα στο μήνυμα.', 'Tap the picture beside the message.')
							: undefined}
						onclick={() => {
							panel = null;
							album = true;
						}}
					>
						<ImageIcon size={25} />
					</button>
				{/if}
				{#if draft.trim()}
					<button
						class="primary"
						type="submit"
						data-coach={composing ? t('Στείλτε το μήνυμα.', 'Send the message.') : undefined}
						aria-label={t('Αποστολή', 'Send')}><SendHorizontal size={23} /></button
					>
				{:else}
					<button
						class="primary"
						type="button"
						aria-expanded={panel === 'voice'}
						aria-label={t('Φωνητικό μήνυμα', 'Voice message')}
						onclick={() => (panel = panel === 'voice' ? null : 'voice')}><Mic /></button
					>
				{/if}
			</form>
		{/if}
	{:else}
		<header>
			{#if searching || page === 'new' || page === 'groups'}
				<button
					type="button"
					aria-label={back}
					data-coach={coach && page === 'groups' && !targetVisible ? back : undefined}
					data-phone-back
					onclick={() => navigate('chats')}>{@render arrow()}</button
				>
			{/if}
			{#if !searching}
				<h2>
					{page === 'new'
						? t('Νέα συνομιλία', 'New chat')
						: page === 'groups'
							? t('Ομάδες', 'Groups')
							: page === 'chats' && !ios
								? 'Viber'
								: tabs.find((tab) => tab.id === page)?.name}
				</h2>
				{#if page === 'chats'}
					{#if ios}{@render newChat()}{:else}<button
							type="button"
							aria-label={searchLabel}
							onclick={startSearch}><Search /></button
						>{/if}
				{/if}
			{/if}
		</header>
		{#if searching || (ios && page === 'chats') || page === 'new'}
			<label class="search"
				><Search size={20} />
				<input
					type="search"
					bind:this={searchInput}
					bind:value={query}
					aria-label={searchLabel}
					placeholder={t('Αναζήτηση', 'Search')}
					autocomplete="off"
					data-coach={coach && query && !targetVisible
						? t('Σβήστε την αναζήτηση.', 'Clear the search.')
						: undefined}
					data-coach-action="type"
				/>
			</label>
		{/if}
		<div class={['list', { padded: !ios && page === 'chats' && !searching }]}>
			{#if page === 'more'}
				<button type="button" class="option" onclick={() => navigate('new')}
					><SquarePen />{t('Νέα συνομιλία', 'New chat')}</button
				>
				<button type="button" class="option" onclick={() => navigate('groups')}
					><Users />{t('Ομάδες', 'Groups')}</button
				>
			{:else}
				{#if page === 'calls'}<p class="section">{t('Επαφές Viber', 'Viber contacts')}</p>{/if}
				{#each visible as chat (chat.id)}
					{@const last = sent[chat.id]?.at(-1)}
					{@const seed = chat.messages.at(-1)}
					{@const date = stamp(chat)}
					<div class="row">
						<button
							type="button"
							class="chat"
							aria-label={t('Συνομιλία με', 'Conversation with') + ' ' + chat.name}
							data-coach={coach?.targetConversationId === chat.id
								? t(`Πατήστε «${chat.name}».`, `Tap “${chat.name}”.`)
								: undefined}
							onclick={() => enter(chat)}
						>
							{@render avatar(chat, page === 'chats' ? 54 : 42)}
							<span class="summary">
								<span class="title"
									><strong class="phone-text">{chat.name}</strong>
									{#if page === 'chats'}<small
											>{last?.time ?? (date.day === today ? date.time : date.day)}</small
										>{/if}</span
								>
								{#if page === 'chats'}
									<span class="preview phone-text">
										{#if drafts[chat.id]}<b>{t('Πρόχειρο', 'Draft')} · </b>{drafts[chat.id]}
										{:else}{#if last || seed?.from === 'me'}{@render seen()}{/if}{last?.text ??
												seed?.text ??
												''}{/if}
									</span>
								{/if}
							</span>
						</button>
						{#if page === 'calls'}{@render callButtons(chat)}{/if}
					</div>
				{:else}
					<p class="section">
						{query
							? t('Δεν βρέθηκε συνομιλία.', 'No chats found.')
							: t('Δεν υπάρχουν συνομιλίες.', 'No chats yet.')}
					</p>
				{/each}
			{/if}
		</div>
		{#if !ios && page === 'chats' && !searching}{@render newChat()}{/if}
		{#if page !== 'new' && page !== 'groups' && !searching}
			<nav aria-label="Viber">
				{#each tabs as tab (tab.id)}
					<button
						type="button"
						aria-current={page === tab.id ? 'page' : undefined}
						data-phone-back={tab.id === 'chats' && page !== 'chats' ? true : undefined}
						data-coach={coach && tab.id === 'chats' && page !== 'chats' && !targetVisible
							? back
							: undefined}
						onclick={() => navigate(tab.id)}><tab.icon size={23} />{tab.name}</button
					>
				{/each}
			</nav>
		{/if}
	{/if}
</div>

<style>
	.viber {
		--purple: #6854da;
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100%;
		padding: var(--sat, 0px) 0 var(--sab, 0px);
		background: white;
		color: #1c1c24;
		line-height: 1.28;
		overflow: hidden;
	}
	button {
		display: flex;
		justify-content: center;
		align-items: center;
		min-width: 44px;
		min-height: 44px;
		flex-shrink: 0;
		color: var(--purple);
		border-radius: 50%;
		cursor: pointer;
	}
	button:active {
		background: #7162d519;
	}
	button:focus-visible,
	.field:focus-within,
	.search:focus-within {
		outline: 3px solid #3475ce;
		outline-offset: -3px;
	}
	header,
	.row,
	.title,
	.search,
	form,
	.field,
	nav,
	.tray,
	.controls {
		display: flex;
		align-items: center;
		flex-shrink: 0;
	}
	header {
		min-height: 56px;
		padding: 4px 6px;
	}
	h2 {
		flex: 1;
		padding-left: 10px;
		font-size: 24px;
		font-weight: 700;
		color: var(--purple);
	}
	.ios h2 {
		font-size: 27px;
		color: inherit;
	}
	.search,
	.field {
		gap: 4px;
		background: #f1f1f5;
		color: #646471;
		border-radius: 22px;
		padding-right: 10px;
	}
	.search {
		margin: 0 12px 6px;
		padding-left: 12px;
		border-radius: 12px;
		gap: 8px;
	}
	header:has(+ .search) {
		padding-bottom: 0;
	}
	header:not(:has(h2)):not(.thread) {
		position: absolute;
		left: 2px;
		top: var(--sat, 0px);
		min-height: 44px;
		padding: 0;
	}
	header:not(:has(h2)) + .search {
		margin-left: 48px;
	}
	input {
		flex: 1;
		min-width: 0;
		min-height: 44px;
		color: #1c1c24;
		outline: none;
		font-size: 16px;
	}
	input::placeholder {
		color: #63636f;
	}
	.list,
	.history,
	.info,
	.call {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.padded {
		padding-bottom: 74px;
	}
	.chat,
	.option {
		border-radius: 0;
		flex: 1;
		min-width: 0;
		gap: 12px;
		padding: 0 14px;
		text-align: left;
		color: inherit;
	}
	.option {
		justify-content: flex-start;
		width: 100%;
		min-height: 58px;
		border-bottom: 1px solid #ededf1;
	}
	.section {
		padding: 14px;
		color: #565563;
	}
	.avatar {
		display: inline-grid;
		place-items: center;
		flex: none;
		border-radius: 50%;
		color: white;
		font-weight: 500;
		box-shadow: inset 0 1px 5px #0001;
		background-image: linear-gradient(145deg, #fff3, transparent);
	}
	.summary {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		justify-content: center;
		gap: 4px;
		padding: 14px 0;
		min-height: 68px;
		border-bottom: 1px solid #eaeaf0;
	}
	.title {
		justify-content: space-between;
		align-items: baseline;
		gap: 6px;
	}
	.title strong {
		font-weight: 600;
		overflow-wrap: anywhere;
		--phone-text-size: 17px;
	}
	small {
		flex: none;
		color: #595966;
		font-size: 13px;
		font-weight: 400;
	}
	.preview {
		color: #5f606b;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		--phone-text-size: 15px;
	}
	.preview b,
	.sender {
		color: var(--purple);
	}
	nav {
		border-top: 1px solid #e3e3ed;
		padding: 4px 0;
	}
	nav button {
		border-radius: 10px;
		flex: 1;
		flex-direction: column;
		gap: 3px;
		min-height: 52px;
		color: #61616d;
		font-size: 13px;
		font-weight: 500;
	}
	nav button[aria-current] {
		color: var(--purple);
		font-weight: 700;
	}
	nav button[aria-current] :global(svg) {
		fill: #7561de25;
	}
	.fab,
	.primary {
		background: var(--purple);
		color: white;
	}
	.fab {
		position: absolute;
		bottom: calc(var(--sab, 0px) + 76px);
		right: 15px;
		width: 56px;
		height: 56px;
		box-shadow: 0 3px 8px #2c195e40;
	}
	.thread {
		border-bottom: 1px solid #dfdfea;
		padding-inline: 0 4px;
	}
	.identity {
		flex: 1;
		min-width: 0;
		justify-content: start;
		gap: 7px;
		border-radius: 10px;
		text-align: left;
		color: inherit;
	}
	.identity strong {
		display: block;
		font-size: 16px;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.ios .identity {
		justify-content: center;
		text-align: center;
	}
	.history {
		display: flex;
		flex-direction: column;
		gap: 7px;
		padding: 12px 10px;
		background: #f1f2f6;
	}
	.day {
		align-self: center;
		background: #e1e3ea;
		color: #535466;
		padding: 3px 11px;
		font-size: 13px;
		border-radius: 15px;
		margin-bottom: 4px;
	}
	.bubble {
		max-width: 86%;
		align-self: start;
		padding: 9px 11px 6px;
		background: white;
		border-radius: 16px 16px 16px 4px;
		box-shadow: 0 1px 2px #2022441a;
		overflow-wrap: anywhere;
		line-height: 1.38;
	}
	.sender {
		display: block;
		font-size: 15px;
	}
	.bubble.mine {
		align-self: end;
		background: #e3ddff;
		border-radius: 16px 16px 4px 16px;
	}
	.bubble small {
		float: right;
		display: flex;
		align-items: center;
		gap: 3px;
		margin: 6px 0 0 10px;
		font-size: 12px;
	}
	.seen {
		display: inline-flex;
		color: #6242d0;
		vertical-align: middle;
		margin-right: 2px;
	}
	form,
	.tray {
		padding: 7px;
		gap: 6px;
		border-top: 1px solid #e4e4ea;
	}
	.field {
		flex: 1;
		min-width: 0;
	}
	.field button {
		color: #60606f;
	}
	.tray {
		justify-content: space-around;
		gap: 0;
		max-height: 120px;
		overflow: auto;
	}
	.tray button {
		font-size: 23px;
	}
	.tray span {
		font-size: 15px;
	}
	.info,
	.call {
		display: flex;
		align-items: center;
		gap: 12px;
		flex-direction: column;
		padding: 22px 10px;
		text-align: center;
	}
	.info button {
		gap: 8px;
		border-radius: 12px;
		padding: 0 16px;
	}
	.calling {
		background: linear-gradient(#474163, #201e30);
		color: white;
	}
	.call {
		justify-content: safe center;
	}
	.call strong {
		--phone-text-size: 23px;
	}
	.controls {
		gap: 18px;
		margin-top: 24px;
	}
	.controls button {
		background: #ffffff33;
		color: white;
		width: 54px;
		height: 54px;
	}
	.controls button[aria-pressed='true'] {
		background: white;
		color: #241e3a;
	}
	.controls .end {
		background: #d8243c;
		width: 64px;
		height: 64px;
	}
</style>
