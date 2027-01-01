<script lang="ts">
	import {
		ArrowLeft,
		CheckCheck,
		Phone,
		Search,
		SendHorizontal,
		Smile,
		Video
	} from '@lucide/svelte';
	import { tick } from 'svelte';
	import { localize as t } from '$lib/i18n/ui';
	import AppIcon from '../desktop/AppIcon.svelte';
	import { contactPicture } from '../mobile/practicePhotos';
	import { phoneTime } from '../mobile/phoneTime';

	let {
		firstContact,
		needsFirstContact,
		guided,
		visibleApp,
		oncall
	}: {
		firstContact: string;
		needsFirstContact: boolean;
		guided: boolean;
		visibleApp: boolean;
		oncall: (name: string, video: boolean) => void;
	} = $props();

	const contacts = $derived([
		{
			name: firstContact,
			picture: contactPicture('eleni'),
			color: '#b74769',
			messages: [
				t('Καλημέρα! Πώς είσαι;', 'Good morning! How are you?'),
				t('Πολύ καλά! 😊', 'Very well! 😊'),
				t('Έχεις λίγο χρόνο για βιντεοκλήση;', 'Do you have time for a video call?')
			]
		},
		{
			name: t('Γιώργος', 'George'),
			picture: contactPicture('giorgos'),
			color: '#226992',
			messages: [
				t('Θα πάμε για καφέ;', 'Shall we meet for coffee?'),
				t('Ναι, στις δέκα;', 'Yes, at ten?'),
				t('Στην πλατεία, όπως πάντα.', 'At the square, as usual.')
			]
		},
		{
			name: t('Κατερίνα', 'Katerina'),
			picture: contactPicture('viber-neighbour'),
			color: '#347866',
			messages: [
				t('Έτοιμες οι φωτογραφίες!', 'The photos are ready!'),
				t('Θα μου τις δείξεις;', 'Can I see them?'),
				t('Και βέβαια! 🌷', 'Of course! 🌷')
			]
		},
		{
			name: t('Άννα', 'Anna'),
			picture: contactPicture('viber-anna'),
			color: '#88488a',
			messages: [
				t('Ευχαριστώ για την πρόσκληση.', 'Thanks for inviting me.'),
				t('Χαίρομαι που θα έρθεις!', 'I’m glad you can come!'),
				t('Τα λέμε το απόγευμα.', 'See you this afternoon.')
			]
		}
	]);

	const now = Date.now();
	const fold = (s: string) =>
		s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ς', 'σ');
	const search = t('Αναζήτηση συνομιλιών', 'Search conversations');
	let query = $state('');
	let selected = $state(0);
	let showList = $state(false);
	let emoji = $state(false);
	let input = $state<HTMLInputElement>();
	let history = $state<HTMLDivElement>();
	let drafts = $state<Record<number, string>>({});
	let sent = $state<Record<number, { text: string; at: number }[]>>({});
	const chat = $derived(contacts[selected]);
	const draft = $derived(drafts[selected] ?? '');
	const visible = $derived(
		contacts
			.map((c, i) => ({ ...c, i, at: sent[i]?.at(-1)?.at ?? stamp(i) }))
			.filter((c) => fold(c.name).includes(fold(query.trim())))
			.sort((a, b) => b.at - a.at)
	);
	const wrongChat = $derived(needsFirstContact && selected !== 0);
	const needChat = $derived(showList || wrongChat);
	const suggestedContact = $derived(needsFirstContact ? 0 : visible[0]?.i);
	const filteredOut = $derived(needChat && !visible.some((c) => c.i === suggestedContact));
	const openContact = $derived(
		needsFirstContact
			? t(`Ανοίξτε τη συνομιλία με την ${firstContact}.`, `Open the chat with ${firstContact}.`)
			: t('Ανοίξτε τη συνομιλία.', 'Open the chat.')
	);
	const title = $derived(t('Βιντεοκλήση με ', 'Video call with ') + chat.name);
	const voice = $derived(t('Φωνητική κλήση με ', 'Voice call with ') + chat.name);

	function stamp(index: number, offset = 0) {
		return now - (index * 36 + offset * 2 + 1) * 60000;
	}

	async function scrollDown() {
		await tick();
		if (history) history.scrollTop = history.scrollHeight;
	}

	function choose(i: number) {
		selected = i;
		showList = false;
		emoji = false;
		query = '';
		scrollDown();
	}

	function send() {
		const text = draft.trim();
		if (!text) return;
		sent[selected] = [...(sent[selected] ?? []), { text, at: Date.now() }];
		drafts[selected] = '';
		emoji = false;
		input?.focus();
		scrollDown();
	}
</script>

{#snippet avatar(person: (typeof contacts)[number])}
	<span class="avatar" style:background={person.color} aria-hidden="true"
		>{#if person.picture}<img
				src={person.picture}
				class="h-full w-full rounded-full object-cover"
				alt=""
			/>{:else}{person.name.charAt(0)}{/if}</span
	>
{/snippet}
{#snippet bubble(text: string, at: number, mine: boolean)}
	<p class="bubble" class:mine>
		{text}
		<small
			>{phoneTime(new Date(at))}{#if mine}<CheckCheck size={18} aria-hidden="true" /><span
					class="sr-only">{t('Διαβάστηκε', 'Seen')}</span
				>{/if}</small
		>
	</p>
{/snippet}

<div class="viber" class:showList data-testid="viber-desktop">
	<div class="sidebar">
		<header class="brand">
			<AppIcon id="viber" class="size-8" />Viber<span>{t('Συνομιλίες', 'Chats')}</span>
		</header>
		<label class="search">
			<Search size={21} aria-hidden="true" />
			<input
				type="search"
				aria-label={search}
				placeholder={t('Αναζήτηση', 'Search')}
				autocomplete="off"
				bind:value={query}
			/>
		</label>
		<div class="contacts">
			{#each visible as c (c.i)}
				<button
					type="button"
					class="contact"
					aria-pressed={selected === c.i}
					onclick={() => choose(c.i)}
					data-guide={visibleApp && needChat && c.i === suggestedContact
						? 'videocall-start'
						: undefined}
					data-coach={guided && needChat && c.i === suggestedContact ? openContact : undefined}
				>
					{@render avatar(c)}
					<span class="preview">
						<span><strong>{c.name}</strong><small>{phoneTime(new Date(c.at))}</small></span>
						<span class="last">{sent[c.i]?.at(-1)?.text ?? c.messages.at(-1)}</span>
					</span>
				</button>
			{:else}
				<p class="p-3">{t('Δεν βρέθηκε επαφή.', 'No contacts found.')}</p>
			{/each}
			{#if !visible.length || filteredOut}
				<button
					type="button"
					class="clear"
					onclick={() => (query = '')}
					data-guide={visibleApp && filteredOut ? 'videocall-start' : undefined}
					data-coach={guided && filteredOut
						? t('Δείτε όλες τις επαφές.', 'Show all contacts.')
						: undefined}
				>
					{t('Όλες οι επαφές', 'All contacts')}
				</button>
			{/if}
		</div>
	</div>
	<div class="conversation">
		<header class="thread">
			<button
				class="back"
				type="button"
				data-guide={visibleApp && wrongChat && !showList ? 'videocall-start' : undefined}
				data-coach={guided && wrongChat && !showList
					? t('Πατήστε το βέλος για επιστροφή στις συνομιλίες.', 'Go back to chats.')
					: undefined}
				aria-label={t('Συνομιλίες', 'Chats')}
				onclick={() => {
					showList = true;
					query = '';
				}}><ArrowLeft /></button
			>
			{@render avatar(chat)}
			<div class="who"><strong>{chat.name}</strong><small>{t('Σε σύνδεση', 'Online')}</small></div>
			<button
				type="button"
				title={voice}
				aria-label={voice}
				onclick={() => oncall(chat.name, false)}><Phone size={23} /></button
			>
			<button
				type="button"
				{title}
				aria-label={title}
				onclick={() => oncall(chat.name, true)}
				data-guide={visibleApp && !needChat ? 'videocall-start' : undefined}
				data-coach={guided && !needChat
					? t('Πατήστε την κάμερα δίπλα στο όνομα.', 'Press the camera beside the name.')
					: undefined}
			>
				<Video size={28} />
			</button>
		</header>
		<div class="history" bind:this={history} role="log" aria-label={t('Μηνύματα', 'Messages')}>
			<div>
				<span class="date"
					>{new Date(stamp(selected)).toLocaleDateString(t('el-GR', 'en-GB'), {
						day: 'numeric',
						month: 'long'
					})}</span
				>
				{#each chat.messages as text, i (i)}
					{@render bubble(text, stamp(selected, chat.messages.length - 1 - i), i === 1)}
				{/each}
				{#each sent[selected] ?? [] as entry, i (i)}
					{@render bubble(entry.text, entry.at, true)}
				{/each}
			</div>
		</div>
		{#if emoji}
			<div class="emojis">
				{#each ['😊', '❤️', '👍', '🌷'] as face (face)}
					<button
						type="button"
						onclick={() => {
							drafts[selected] = draft + face;
							emoji = false;
							input?.focus();
						}}>{face}</button
					>
				{/each}
			</div>
		{/if}
		<form
			onsubmit={(e) => {
				e.preventDefault();
				send();
			}}
		>
			<button
				type="button"
				aria-expanded={emoji}
				aria-label={t('Εικονίδια', 'Emoji')}
				onclick={() => (emoji = !emoji)}><Smile /></button
			>
			<input
				type="text"
				autocomplete="off"
				bind:this={input}
				aria-label={t('Μήνυμα', 'Message')}
				placeholder={t('Γράψτε ένα μήνυμα…', 'Write a message…')}
				value={draft}
				oninput={(e) => (drafts[selected] = e.currentTarget.value)}
			/>
			<button type="submit" disabled={!draft.trim()} aria-label={t('Αποστολή', 'Send')}
				><SendHorizontal /></button
			>
		</form>
		<p class="note">
			{t(
				'Εξάσκηση · Κανείς δεν λαμβάνει μήνυμα ή κλήση.',
				'Practice · No one receives a message or call.'
			)}
		</p>
	</div>
</div>

<style>
	.viber {
		--purple: #6148c5;
		display: flex;
		container-type: inline-size;
		height: 100%;
		min-width: 0;
		background: white;
		color: #272637;
		font-size: 1rem;
		text-align: start;
		line-height: 1.35;
	}
	.viber button {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 46px;
		min-height: 46px;
		color: var(--purple);
		border-radius: 12px;
	}
	.viber button:hover:not(:disabled) {
		background: #eeeafa;
	}
	.viber button:disabled {
		color: #76717f;
	}
	.viber :is(input, button):focus-visible {
		outline: 3px solid #443696;
		outline-offset: -3px;
	}
	.viber input {
		width: 100%;
		min-width: 0;
		padding: 0.6rem;
		font-size: 1rem;
		border-radius: 10px;
	}
	.sidebar,
	.conversation {
		min-height: 0;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.sidebar {
		width: 32%;
		min-width: 14rem;
		border-inline-end: 1px solid #dddde6;
	}
	header {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 4rem;
		flex-shrink: 0;
		padding: 0.45rem 0.8rem;
		border-bottom: 1px solid #e6e5ec;
	}
	.brand {
		font-size: 1.45rem;
		color: var(--purple);
		font-weight: 700;
		flex-wrap: wrap;
	}
	.brand span {
		font-weight: 500;
		margin-left: auto;
		color: #49475e;
		font-size: 0.95rem;
	}
	.search {
		display: flex;
		margin: 0.6rem;
		align-items: center;
		color: #575269;
		background: #f3f2f7;
		border-radius: 14px;
		padding-left: 0.75rem;
	}
	.contacts {
		overflow-y: auto;
		flex: 1;
	}
	.viber .contact {
		width: 100%;
		text-align: start;
		border-radius: 0;
		gap: 0.65rem;
		padding: 0.85rem 0.65rem;
		color: inherit;
	}
	.viber .contact[aria-pressed='true'] {
		background: #e8e4fa;
		box-shadow: inset 4px 0 var(--purple);
	}
	.clear {
		padding-inline: 0.75rem;
		text-decoration: underline;
	}
	.avatar {
		display: grid;
		flex: none;
		place-items: center;
		border-radius: 50%;
		width: 2.6rem;
		height: 2.6rem;
		color: white;
		font-size: 1.3rem;
		font-weight: 600;
	}
	.preview,
	.who {
		flex: 1;
		min-width: 0;
	}
	.preview > span:first-child {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.3rem;
	}
	.preview strong,
	.who strong,
	.last {
		display: block;
		text-overflow: ellipsis;
		white-space: nowrap;
		overflow: hidden;
	}
	.last,
	small,
	.note {
		font-size: 0.9rem;
		color: #56526b;
	}
	.who small {
		display: block;
	}
	.conversation {
		flex: 1;
	}
	.thread {
		gap: 0.25rem;
	}
	.thread .avatar {
		margin-right: 0.4rem;
	}
	.viber .back {
		display: none;
	}
	.history {
		flex: 1;
		min-height: 5rem;
		overflow-y: auto;
		background: #f6f6f8;
	}
	.history > div {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		min-height: 100%;
		gap: 0.6rem;
		padding: 1rem;
	}
	.date {
		align-self: center;
		font-size: 0.9rem;
		color: #555365;
		margin-block: auto 0.25rem;
	}
	.bubble {
		align-self: flex-start;
		max-width: 87%;
		padding: 0.55rem 0.85rem;
		background: white;
		border: 1px solid #dfdee6;
		border-radius: 1rem 1rem 1rem 0.2rem;
		overflow-wrap: anywhere;
	}
	.mine {
		align-self: flex-end;
		background: #e4f3fc;
		border-color: #cce6f6;
		border-radius: 1rem 1rem 0.2rem 1rem;
	}
	.bubble small {
		display: flex;
		float: right;
		gap: 0.2rem;
		align-items: center;
		padding: 0.2rem 0 0 0.6rem;
	}
	.mine small {
		color: #5444a2;
	}
	form,
	.emojis {
		display: flex;
		align-items: center;
		flex-shrink: 0;
		padding: 0.2rem 0.65rem;
		border-top: 1px solid #e6e5ec;
	}
	.emojis {
		font-size: 1.5rem;
	}
	.note {
		padding: 0.1rem 0.65rem 0.45rem;
		text-align: center;
	}
	@container (max-width: 39rem) {
		.viber:not(.showList) .sidebar,
		.showList .conversation {
			display: none;
		}
		.sidebar {
			width: 100%;
			min-width: 0;
		}
		.viber .back {
			display: flex;
		}
		.thread {
			padding: 0.25rem;
			gap: 0;
		}
		.history > div {
			padding: 0.6rem;
		}
		.note {
			font-size: 0.875rem;
		}
	}
	@container (max-width: 22rem) {
		.thread .avatar {
			display: none;
		}
		.who small {
			display: none;
		}
		form {
			padding-inline: 0;
		}
	}
</style>
