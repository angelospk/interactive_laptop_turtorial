<script lang="ts">
	import Inbox from '@lucide/svelte/icons/inbox';
	import Flag from '@lucide/svelte/icons/flag';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { MacState } from '../macState.svelte';
	import { getMacShell, publishMacApp } from '../macShell.svelte';

	/**
	 * Mail: mailboxes, message list, reading pane. The messages are samples: they
	 * open, take a flag, go to the Trash and come back. Writing mail belongs to the
	 * email module, so there is no compose button that would lead nowhere. What
	 * the learner changes lives in the machine state. Emits no lesson event.
	 */
	const localMachine = new MacState();
	const shell = getMacShell();
	const machine = $derived(shell?.machine ?? localMachine);

	type Mailbox = 'inbox' | 'flagged' | 'trash';
	const MAILBOXES: { id: Mailbox; label: string; Icon: typeof Inbox }[] = [
		{ id: 'inbox', label: localize('Εισερχόμενα', 'Inbox'), Icon: Inbox },
		{ id: 'flagged', label: localize('Με σημαία', 'Flagged'), Icon: Flag },
		{ id: 'trash', label: localize('Κάδος', 'Trash'), Icon: Trash2 }
	];
	const MESSAGES = [
		{
			id: 'sunday',
			from: localize('Μαρία', 'Maria'),
			subject: localize('Κυριακάτικο τραπέζι', 'Sunday lunch'),
			time: '10:24',
			body: localize(
				'Καλημέρα!\n\nΣας περιμένουμε την Κυριακή στη μία. Θα φτιάξω γεμιστά.\n\nΦιλιά,\nΜαρία',
				'Good morning!\n\nWe are waiting for you on Sunday at one. I will make gemista (stuffed vegetables).\n\nLove,\nMaria'
			)
		},
		{
			id: 'library',
			from: localize('Δημοτική Βιβλιοθήκη', 'Municipal Library'),
			subject: localize('Το βιβλίο σας είναι έτοιμο', 'Your book is ready'),
			time: localize('Χθες', 'Yesterday'),
			body: localize(
				'Καλησπέρα σας,\n\nΤο βιβλίο που ζητήσατε έφτασε. Μπορείτε να το παραλάβετε τις ώρες λειτουργίας.',
				'Good evening,\n\nThe book you requested has arrived. You can pick it up during opening hours.'
			)
		},
		{
			id: 'photos',
			from: localize('Νίκος', 'Nikos'),
			subject: localize('Φωτογραφίες από την εκδρομή', 'Photos from the trip'),
			time: localize('Παρ', 'Fri'),
			body: localize(
				'Γεια σου!\n\nΠέρασα πολύ όμορφα στην εκδρομή. Θα σου δείξω τις φωτογραφίες από κοντά.\n\nΝίκος',
				'Hi!\n\nI had a wonderful time on the trip. I will show you the photos in person.\n\nNikos'
			)
		}
	];

	let mailbox = $state<Mailbox>('inbox');
	let selectedId = $state(MESSAGES[0].id);
	const inBox = (box: Mailbox) =>
		MESSAGES.filter((m) => {
			if (machine.mailDeleted.includes(m.id)) return box === 'trash';
			return box === 'inbox' || (box === 'flagged' && machine.mailFlagged.includes(m.id));
		});
	const messages = $derived(inBox(mailbox));
	const message = $derived(messages.find((m) => m.id === selectedId) ?? messages[0] ?? null);
	const flagged = $derived(message !== null && machine.mailFlagged.includes(message.id));
	const unread = (id: string) => id !== message?.id && !machine.mailRead.includes(id);

	const toggled = (list: string[], id: string) =>
		list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

	function open(id: string) {
		if (message) markRead(message.id);
		markRead(id);
		selectedId = id;
	}
	function markRead(id: string) {
		if (!machine.mailRead.includes(id)) machine.mailRead = [...machine.mailRead, id];
	}
	function toggleFlag() {
		if (message) machine.mailFlagged = toggled(machine.mailFlagged, message.id);
	}
	/** To the Trash, or from the Trash back to the inbox. */
	function move() {
		if (!message) return;
		markRead(message.id);
		machine.mailDeleted = toggled(machine.mailDeleted, message.id);
	}
	const flagLabel = $derived(
		flagged ? localize('Αφαίρεση σημαίας', 'Remove Flag') : localize('Σημαία', 'Flag')
	);
	const moveLabel = $derived(
		mailbox === 'trash'
			? localize('Επαναφορά στα Εισερχόμενα', 'Move to Inbox')
			: localize('Διαγραφή', 'Delete')
	);

	publishMacApp({
		get menus() {
			return [
				{
					id: 'mailbox',
					label: localize('Θυρίδα', 'Mailbox'),
					items: MAILBOXES.map((b) => ({
						label: b.label,
						checked: mailbox === b.id,
						run: () => (mailbox = b.id)
					}))
				},
				{
					id: 'message',
					label: localize('Μήνυμα', 'Message'),
					note: message
						? undefined
						: localize('Δεν υπάρχει ανοιχτό μήνυμα.', 'No message is open.'),
					items: [
						{ label: flagLabel, shortcut: '⇧⌘L', disabled: !message, run: toggleFlag },
						{ label: moveLabel, disabled: !message, run: move }
					]
				}
			];
		},
		get help() {
			return localize(
				'Πάτησε ένα μήνυμα για να το διαβάσεις. Αν σβήσεις κάτι κατά λάθος, θα το βρεις στη θυρίδα «Κάδος».',
				'Click a message to read it. If you delete something by mistake, it is in the “Trash” mailbox.'
			);
		}
	});

	const action =
		'flex min-h-11 items-center gap-2 rounded-[8px] px-3 font-medium hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none';
</script>

<div class="@container h-full text-[14px] text-[#1d1d1f]" data-testid="mac-mail">
	<div class="flex min-h-full flex-col @lg:h-full @lg:min-h-64 @lg:flex-row">
		<!-- In a narrow window the mailboxes are a row on top -->
		<ul
			class="flex shrink-0 gap-1 border-b border-black/10 bg-[#ebebee] p-1 @lg:hidden @2xl:block @2xl:w-44 @2xl:border-r @2xl:border-b-0 @2xl:p-2"
			aria-label={localize('Θυρίδες', 'Mailboxes')}
		>
			{#each MAILBOXES as { id, label, Icon } (id)}
				<li class="min-w-0 flex-1">
					<button
						type="button"
						class={cn(
							'flex min-h-11 w-full items-center gap-2 rounded-[6px] px-2 text-left hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
							mailbox === id && 'bg-black/10 font-medium'
						)}
						aria-current={mailbox === id ? 'true' : undefined}
						onclick={() => (mailbox = id)}
					>
						<Icon class="h-4 w-4 shrink-0 text-[#0a60ff] @max-2xl:hidden" aria-hidden="true" />
						<span class="truncate">{label}</span>
						<span class="ml-auto text-neutral-600">{inBox(id).length || ''}</span>
					</button>
				</li>
			{/each}
		</ul>
		<ul
			class="shrink-0 overflow-y-auto border-b border-black/10 bg-white p-1.5 @lg:w-56 @lg:border-r @lg:border-b-0"
			aria-label={localize('Μηνύματα', 'Messages')}
		>
			{#each messages as m (m.id)}
				<li>
					<button
						type="button"
						class={cn(
							'min-h-11 w-full rounded-[8px] px-3 py-2 text-left focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
							m.id === message?.id ? 'bg-[#0a60ff] text-white' : 'hover:bg-black/5'
						)}
						aria-current={m.id === message?.id ? 'true' : undefined}
						onclick={() => open(m.id)}
					>
						<span class="flex items-center gap-2">
							{#if unread(m.id)}
								<span class="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0a60ff]"
									><span class="sr-only">{localize('Αδιάβαστο', 'Unread')}</span></span
								>
							{/if}
							<span class="min-w-0 flex-1 truncate font-semibold">{m.from}</span>
							{#if machine.mailFlagged.includes(m.id)}
								<Flag
									class="h-4 w-4 shrink-0 fill-current"
									aria-label={localize('Με σημαία', 'Flagged')}
								/>
							{/if}
							<span class="shrink-0 text-[13px]">{m.time}</span>
						</span>
						<span class="block truncate">{m.subject}</span>
					</button>
				</li>
			{:else}
				<li class="px-3 py-4 text-neutral-600">
					{localize('Δεν υπάρχουν μηνύματα εδώ.', 'There are no messages here.')}
				</li>
			{/each}
		</ul>
		{#if message}
			<article class="min-w-0 flex-1 bg-white px-5 pb-5 @lg:min-h-0 @lg:overflow-y-auto">
				<div class="sticky top-0 -mx-5 flex flex-wrap border-b border-black/10 bg-[#f6f6f6] px-2">
					<button type="button" class={action} onclick={toggleFlag}>
						<Flag class={cn('h-4 w-4', flagged && 'fill-current')} aria-hidden="true" />{flagLabel}
					</button>
					<button type="button" class={action} onclick={move}>
						{#if mailbox === 'trash'}<Inbox class="h-4 w-4" aria-hidden="true" />{:else}<Trash2
								class="h-4 w-4"
								aria-hidden="true"
							/>{/if}{moveLabel}
					</button>
				</div>
				<header class="flex items-center gap-3 border-b border-black/10 py-3">
					<span
						class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6b6b70] text-base font-semibold text-white"
						aria-hidden="true">{message.from[0]}</span
					>
					<div class="min-w-0">
						<p class="truncate font-semibold">{message.from}</p>
						<h3>{message.subject}</h3>
					</div>
				</header>
				<p class="pt-4 text-base leading-relaxed whitespace-pre-line">{message.body}</p>
			</article>
		{/if}
	</div>
</div>
