<script lang="ts">
	import Inbox from '@lucide/svelte/icons/inbox';
	import Star from '@lucide/svelte/icons/star';
	import Send from '@lucide/svelte/icons/send';
	import FileText from '@lucide/svelte/icons/file-text';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { cn } from '$lib/utils';

	/**
	 * Mail: mailboxes, message list, reading pane. The messages are samples and
	 * can be opened; writing mail belongs to the email module, so there is no
	 * compose button that would lead nowhere. Emits no lesson event.
	 */
	const MAILBOXES = [
		{ label: 'Εισερχόμενα', Icon: Inbox },
		{ label: 'Με σημαία', Icon: Star },
		{ label: 'Πρόχειρα', Icon: FileText },
		{ label: 'Απεσταλμένα', Icon: Send },
		{ label: 'Κάδος', Icon: Trash2 }
	];
	const MESSAGES = [
		{
			id: 'sunday',
			from: 'Μαρία',
			subject: 'Κυριακάτικο τραπέζι',
			time: '10:24',
			body: 'Καλημέρα!\n\nΣας περιμένουμε την Κυριακή στη μία. Θα φτιάξω γεμιστά.\n\nΦιλιά,\nΜαρία'
		},
		{
			id: 'library',
			from: 'Δημοτική Βιβλιοθήκη',
			subject: 'Το βιβλίο σας είναι έτοιμο',
			time: 'Χθες',
			body: 'Καλησπέρα σας,\n\nΤο βιβλίο που ζητήσατε έφτασε. Μπορείτε να το παραλάβετε τις ώρες λειτουργίας.'
		},
		{
			id: 'photos',
			from: 'Νίκος',
			subject: 'Φωτογραφίες από την εκδρομή',
			time: 'Παρ',
			body: 'Γεια σου!\n\nΠέρασα πολύ όμορφα στην εκδρομή. Θα σου δείξω τις φωτογραφίες από κοντά.\n\nΝίκος'
		}
	];

	let selectedId = $state(MESSAGES[0].id);
	const message = $derived(MESSAGES.find((m) => m.id === selectedId) ?? MESSAGES[0]);
</script>

<div class="@container h-full text-[13px] text-[#1d1d1f]" data-testid="mac-mail">
	<div class="flex h-full flex-col @lg:flex-row">
		<div class="hidden w-44 shrink-0 border-r border-black/10 bg-[#ebebee] p-2 @2xl:block">
			<p class="px-2 py-1 text-[11px] font-semibold text-neutral-500">Θυρίδες</p>
			<ul>
				{#each MAILBOXES as { label, Icon }, i (label)}
					<li
						class={cn(
							'flex min-h-8 items-center gap-2 rounded-[6px] px-2',
							i === 0 && 'bg-black/10 font-medium'
						)}
					>
						<Icon class="h-4 w-4 shrink-0 text-[#0a60ff]" aria-hidden="true" />
						<span class="truncate">{label}</span>
						{#if i === 0}<span class="ml-auto text-neutral-500">{MESSAGES.length}</span>{/if}
					</li>
				{/each}
			</ul>
		</div>
		<ul
			class="shrink-0 overflow-y-auto border-b border-black/10 bg-white p-1.5 @lg:w-56 @lg:border-r @lg:border-b-0"
			aria-label="Μηνύματα"
		>
			{#each MESSAGES as m (m.id)}
				<li>
					<button
						type="button"
						class={cn(
							'w-full rounded-[8px] px-3 py-2 text-left focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none',
							m.id === selectedId ? 'bg-[#0a60ff] text-white' : 'hover:bg-black/5'
						)}
						aria-current={m.id === selectedId ? 'true' : undefined}
						onclick={() => (selectedId = m.id)}
					>
						<span class="flex items-baseline gap-2">
							<span class="min-w-0 flex-1 truncate font-semibold">{m.from}</span>
							<span class="shrink-0 text-[11px] opacity-80">{m.time}</span>
						</span>
						<span class="block truncate">{m.subject}</span>
					</button>
				</li>
			{/each}
		</ul>
		<article class="min-w-0 flex-1 overflow-y-auto bg-white p-5">
			<header class="flex items-center gap-3 border-b border-black/10 pb-3">
				<span
					class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8e8e93] text-base font-semibold text-white"
					aria-hidden="true">{message.from[0]}</span
				>
				<div class="min-w-0">
					<p class="truncate font-semibold">{message.from}</p>
					<h3 class="text-[13px]">{message.subject}</h3>
				</div>
			</header>
			<p class="pt-4 text-[15px] leading-relaxed whitespace-pre-line">{message.body}</p>
		</article>
	</div>
</div>
