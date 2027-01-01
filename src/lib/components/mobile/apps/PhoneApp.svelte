<script lang="ts">
	import type { MobileSimConfig } from '$lib/lessons/mobileSim';
	import Phone from '@lucide/svelte/icons/phone';
	import Delete from '@lucide/svelte/icons/delete';
	import Clock from '@lucide/svelte/icons/clock';
	import Star from '@lucide/svelte/icons/star';
	import Users from '@lucide/svelte/icons/users';
	import Grip from '@lucide/svelte/icons/grip';
	import PhoneOff from '@lucide/svelte/icons/phone-off';
	import PhoneIncoming from '@lucide/svelte/icons/phone-incoming';
	import Mic from '@lucide/svelte/icons/mic';
	import MicOff from '@lucide/svelte/icons/mic-off';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import type { MobileSimContact, MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Dialer + contacts mini-app for the mobile simulation. Android: the Google
	 * Phone look (green accents, tabs on top, big round keys with letters under
	 * the digits). iPhone: the Phone app with its bottom tab bar (Αγαπημένα,
	 * Πρόσφατα, Επαφές, Πληκτρολόγιο). Samsung: tall centred title, flat keys and
	 * text tabs at the bottom. Xiaomi: text tabs on top, flat keys and a wide call
	 * button. Purely presentational state; lesson logic
	 * listens to the semantic events:
	 *   mobile-digit-typed { number }              — after every keypad tap
	 *   mobile-call-placed { number, contactId? }  — the ONE canonical call
	 *     event (contactId set when the call started from the contacts tab),
	 *     so a single gesture never emits competing events (codex review).
	 * After the call event an in-call screen appears, with a red hang-up button
	 * — the full gesture a learner performs for real.
	 */
	let {
		coach,
		onEvent,
		contacts = [],
		variant = 'android'
	}: {
		coach?: MobileSimConfig;
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		contacts?: MobileSimContact[];
		variant?: MobileVariant;
	} = $props();

	const isIos = $derived(variant === 'ios');
	const isSamsung = $derived(variant === 'samsung');
	const isXiaomi = $derived(variant === 'xiaomi');

	type Tab = 'keypad' | 'contacts' | 'recents' | 'favorites';
	let tab: Tab = $state('keypad');
	let number = $state('');
	let inCall = $state<{ name: string; number: string } | null>(null);

	const keys = [
		['1', ''],
		['2', 'ABC'],
		['3', 'DEF'],
		['4', 'GHI'],
		['5', 'JKL'],
		['6', 'MNO'],
		['7', 'PQRS'],
		['8', 'TUV'],
		['9', 'WXYZ'],
		['*', ''],
		['0', '+'],
		['#', '']
	] as const;

	// Recents are scenery derived from the lesson's contacts, so names match.
	const recents = $derived(
		contacts.slice(0, 3).map((c, i) => ({
			...c,
			when:
				[
					localize('Σήμερα, 10:12', 'Today, 10:12'),
					localize('Χθες, 19:05', 'Yesterday, 19:05'),
					localize('Δευ, 08:40', 'Mon, 08:40')
				][i] ?? localize('Πρόσφατα', 'Recent'),
			missed: i === 1
		}))
	);

	function press(key: string) {
		number += key;
		onEvent('mobile-digit-typed', { number });
	}

	function erase() {
		number = number.slice(0, -1);
	}

	/** Pretty-print a dialled number «210 123 4567» without touching the raw value. */
	const digits = $derived(
		coach?.goal === 'mobile-dial-number' ? coach.targetNumber?.replace(/\D/g, '') : undefined
	);
	const wantedTab = $derived(
		coach?.goal === 'mobile-call-contact' ? 'contacts' : digits ? 'keypad' : undefined
	);

	const shown = $derived(number.replace(/(\d{3})(?=\d)/g, '$1 ').trim());

	function call() {
		if (!number) return;
		const match = contacts.find((c) => c.number.replace(/\D/g, '') === number.replace(/\D/g, ''));
		inCall = { name: match?.name ?? shown, number: shown };
		onEvent('mobile-call-placed', { number });
	}

	function callContact(contact: MobileSimContact) {
		inCall = { name: contact.name, number: contact.number };
		onEvent('mobile-call-placed', { number: contact.number, contactId: contact.id });
	}

	function hangUp() {
		inCall = null;
		muted = false;
		speaker = false;
		number = '';
	}

	const TABS: { id: Tab; label: string; icon: typeof Phone }[] = [
		{ id: 'favorites', label: localize('Αγαπημένα', 'Favorites'), icon: Star },
		{ id: 'recents', label: localize('Πρόσφατα', 'Recents'), icon: Clock },
		{ id: 'contacts', label: localize('Επαφές', 'Contacts'), icon: Users },
		{ id: 'keypad', label: localize('Πληκτρολόγιο', 'Keypad'), icon: Grip }
	];
	// Without contacts the lesson is a pure dialler: keep only the keypad tab.
	const tabs = $derived(contacts.length ? TABS : TABS.filter((t) => t.id === 'keypad'));
	// Every phone calls with a green button; only the shade differs.
	const accent = $derived(isIos ? 'bg-[#34c759]' : isSamsung ? 'bg-[#12b559]' : 'bg-[#1e8e3e]');
	const tabInk = $derived(
		isIos
			? 'text-[#007aff]'
			: isSamsung
				? 'text-slate-900'
				: isXiaomi
					? 'text-slate-900'
					: 'text-[#0b57d0]'
	);
	let muted = $state(false);
	let speaker = $state(false);
</script>

{#snippet tabBar(place: 'top' | 'bottom')}
	<nav
		class={cn(
			'grid shrink-0',
			place === 'top' ? 'mt-1' : 'border-t border-black/10',
			isIos && 'bg-[#f9f9f9]'
		)}
		style:grid-template-columns={`repeat(${tabs.length}, auto)`}
		aria-label={localize('Καρτέλες', 'Tabs')}
	>
		{#each tabs as t (t.id)}
			<button
				type="button"
				data-coach={!inCall && tab !== wantedTab && t.id === wantedTab
					? localize(`Πατήστε «${t.label}».`, `Tap ${t.label}.`)
					: undefined}
				onclick={() => (tab = t.id)}
				aria-pressed={tab === t.id}
				class={cn(
					'flex min-h-[50px] flex-col items-center justify-center gap-0.5 text-[12px] font-medium transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none focus-visible:ring-inset',
					tab === t.id ? tabInk : 'text-slate-600'
				)}
			>
				{#if isSamsung || isXiaomi}
					<!-- One UI and HyperOS: words only, the open one bold and underlined -->
					<span
						class={cn(
							'border-b-2 px-0.5 pb-0.5 text-[12px]',
							tab === t.id ? 'border-current font-bold' : 'border-transparent'
						)}>{t.label}</span
					>
				{:else}
					<t.icon
						class={cn(
							'h-6 w-6',
							!isIos && 'h-7 w-12 rounded-full p-1',
							!isIos && tab === t.id && 'bg-[#d3e3fd]'
						)}
						aria-hidden="true"
					/>
					{t.label}
				{/if}
			</button>
		{/each}
	</nav>
{/snippet}

{#snippet avatar(name: string, size: string)}
	<span
		class={cn(
			'flex shrink-0 items-center justify-center rounded-full font-semibold text-white',
			size,
			isIos
				? 'bg-gradient-to-b from-[#a5abb8] to-[#858994]'
				: isSamsung
					? 'bg-[#6f8fd8]'
					: isXiaomi
						? 'bg-[#e08a4e]'
						: 'bg-[#1e8e3e]'
		)}
		aria-hidden="true">{name.trim()[0]}</span
	>
{/snippet}

<div
	data-testid="phone-app"
	data-variant={variant}
	data-chrome={inCall ? 'light' : undefined}
	class={cn(
		'flex h-full min-h-fit flex-col',
		isIos ? 'bg-white' : isSamsung ? 'bg-[#f7f7fa]' : 'bg-white'
	)}
>
	{#if inCall}
		<!-- In-call screen -->
		<div
			class={cn(
				'flex flex-1 flex-col items-center justify-between px-8 pt-[calc(var(--sat)+2.5rem)] pb-[calc(var(--sab)+1.5rem)] text-white',
				isIos
					? 'bg-gradient-to-b from-[#4c5a6b] to-[#1b2027]'
					: isSamsung
						? 'bg-gradient-to-b from-[#39508f] to-[#141b33]'
						: isXiaomi
							? 'bg-gradient-to-b from-[#3d4654] to-[#15181d]'
							: 'bg-[#1a2b21]'
			)}
		>
			<div class="flex flex-col items-center gap-2 text-center">
				<p class="min-h-11 text-base leading-snug text-white/90" role="status" aria-live="polite">
					{muted
						? localize('Σίγαση: ο άλλος δεν σε ακούει.', 'Muted: the other person cannot hear you.')
						: speaker
							? localize(
									'Ηχείο: ακούς χωρίς να κρατάς το κινητό στο αυτί.',
									'Speaker: you can hear without holding the phone to your ear.'
								)
							: localize('Καλεί…', 'Calling…')}
				</p>
				<p class="text-[28px] leading-tight font-semibold">{inCall.name}</p>
				<p class="text-base text-white/75 tabular-nums">{inCall.number}</p>
				<div class="mt-6">{@render avatar(inCall.name, 'h-28 w-28 text-5xl')}</div>
			</div>
			<div class="flex w-full flex-col items-center gap-8">
				<div class="flex gap-12">
					{#each [{ label: localize('Σίγαση', 'Mute'), on: muted, icon: muted ? MicOff : Mic, flip: () => (muted = !muted) }, { label: localize('Ηχείο', 'Speaker'), on: speaker, icon: Volume2, flip: () => (speaker = !speaker) }] as c (c.label)}
						<button
							type="button"
							onclick={c.flip}
							aria-pressed={c.on}
							class="flex flex-col items-center gap-1.5 rounded-xl text-[15px] focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
						>
							<span
								class={cn(
									'flex h-[66px] w-[66px] items-center justify-center rounded-full transition',
									c.on ? 'bg-white text-slate-900' : 'bg-white/20'
								)}
							>
								<c.icon class="h-7 w-7" aria-hidden="true" />
							</span>
							{c.label}
						</button>
					{/each}
				</div>
				<button
					type="button"
					data-coach={coach ? localize('Τερματίστε την κλήση.', 'End the call.') : undefined}
					onclick={hangUp}
					aria-label={localize('Τερματισμός κλήσης', 'End call')}
					class="flex h-[70px] w-[70px] items-center justify-center rounded-full bg-[#e5342b] shadow-lg focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:brightness-90"
				>
					<PhoneOff class="h-8 w-8" aria-hidden="true" />
				</button>
			</div>
		</div>
	{:else}
		<div class="shrink-0 pt-[var(--sat)]">
			{#if isIos}
				{#if tab !== 'keypad'}
					<h2 class="px-4 pt-3 pb-2 text-[32px] leading-tight font-bold text-slate-900">
						{tabs.find((t) => t.id === tab)?.label}
					</h2>
				{/if}
			{:else if isSamsung}
				<h2 class="pt-5 pb-4 text-center text-[26px] font-medium text-slate-900">
					{localize('Τηλέφωνο', 'Phone')}
				</h2>
			{:else if isXiaomi && tabs.length > 1}
				{@render tabBar('top')}
			{:else}
				<h2 class="px-4 pt-3 pb-2 text-[22px] text-slate-900">
					{localize('Τηλέφωνο', 'Phone')}
				</h2>
			{/if}
		</div>

		{#if tab === 'contacts'}
			{@render listShell(contactRows)}
		{:else if tab === 'recents'}
			{@render listShell(recentRows)}
		{:else if tab === 'favorites'}
			<div class="min-h-0 flex-1 overflow-y-auto p-4">
				{#if contacts.length}
					<div class="grid grid-cols-2 gap-3">
						{#each contacts.slice(0, 2) as c (c.id)}
							<button
								type="button"
								onclick={() => callContact(c)}
								aria-label={`${localize('Κλήση', 'Call')} ${c.name} ${localize('από τα αγαπημένα', 'from favorites')}`}
								class={cn(
									'flex flex-col items-center gap-2 rounded-[22px] p-4 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:brightness-95',
									isSamsung ? 'bg-white' : 'bg-[#f2f3f7]'
								)}
							>
								{@render avatar(c.name, 'h-16 w-16 text-2xl')}
								<span class="phone-text text-center font-medium text-slate-900">{c.name}</span>
							</button>
						{/each}
					</div>
				{:else}
					<p class="py-8 text-center text-base text-slate-600">
						{localize(
							'Πρόσθεσε αγαπημένες επαφές για να τις καλείς με ένα πάτημα.',
							'Add favorite contacts to call them with one tap.'
						)}
					</p>
				{/if}
			</div>
		{:else}
			<!-- Number display -->
			<output
				aria-label={localize('Αριθμός που πληκτρολογείς', 'Dialled number')}
				class={cn(
					'mt-auto flex min-h-[3.75rem] shrink-0 items-center justify-center px-4 text-slate-900 tabular-nums',
					number.length > 11 ? 'text-[26px]' : 'text-[34px]'
				)}
			>
				{shown}
			</output>

			<!-- Keypad -->
			<div
				class={cn(
					'grid shrink-0 grid-cols-3',
					isIos ? 'gap-x-5 gap-y-3 px-9 pt-3' : 'gap-y-1 px-6 pt-2'
				)}
			>
				{#each keys as [key, letters] (key)}
					<button
						type="button"
						data-coach={digits?.startsWith(number) && digits[number.length] === key
							? localize('Πατήστε το επόμενο ψηφίο.', 'Tap the next digit.')
							: undefined}
						onclick={() => press(key)}
						aria-label={/\d/.test(key)
							? `${localize('Ψηφίο', 'Digit')} ${key}`
							: `${localize('Σύμβολο', 'Symbol')} ${key}`}
						class={cn(
							'mx-auto flex flex-col items-center justify-center text-slate-900 transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none',
							isIos
								? 'h-[70px] w-[70px] rounded-full bg-[#e5e5ea] active:bg-[#c7c7cc]'
								: isSamsung || isXiaomi
									? 'h-[62px] w-full rounded-[20px] active:bg-slate-200'
									: 'h-[60px] w-[84px] rounded-full bg-[#eef1f8] active:bg-[#d3e3fd]'
						)}
					>
						<span
							class={cn(
								isIos ? 'text-[32px]' : 'text-[28px]',
								'leading-none',
								key === '*' && 'pt-2'
							)}>{key}</span
						>
						{#if letters}<span
								class="mt-px text-[10px] leading-none font-semibold tracking-[0.14em] text-slate-600"
								aria-hidden="true">{letters}</span
							>{/if}
					</button>
				{/each}
			</div>

			<!-- Call / erase row -->
			<div class={cn('grid shrink-0 grid-cols-3 items-center pt-3 pb-3', isIos ? 'px-9' : 'px-6')}>
				<span></span>
				<button
					type="button"
					data-coach={digits && digits === number
						? localize('Πατήστε το πράσινο ακουστικό.', 'Tap the green phone.')
						: undefined}
					onclick={call}
					aria-label={localize('Κλήση', 'Call')}
					class={cn(
						'mx-auto flex items-center justify-center rounded-full text-white transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:brightness-90',
						isIos ? 'h-[70px] w-[70px]' : isXiaomi ? 'h-14 w-full' : 'h-16 w-16',
						accent
					)}
				>
					<Phone class="h-7 w-7 fill-current" strokeWidth={0.5} aria-hidden="true" />
				</button>
				<button
					type="button"
					data-coach={digits && !digits.startsWith(number)
						? localize('Σβήστε το τελευταίο ψηφίο.', 'Delete the last digit.')
						: undefined}
					onclick={erase}
					aria-label={localize('Διαγραφή ψηφίου', 'Delete digit')}
					class={cn(
						'mx-auto flex h-12 w-12 items-center justify-center rounded-full text-slate-600 transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-slate-200',
						!number && 'opacity-40'
					)}
				>
					<Delete class="h-6 w-6" aria-hidden="true" />
				</button>
			</div>
		{/if}

		{#if tabs.length > 1 && !isXiaomi}{@render tabBar('bottom')}{/if}
		<div class={cn('h-[var(--sab)] shrink-0', isIos && tabs.length > 1 && 'bg-[#f9f9f9]')}></div>
	{/if}
</div>

{#snippet listShell(rows: Snippet)}
	<div class="min-h-0 flex-1 overflow-y-auto">
		<ul
			class={cn(
				'divide-y divide-slate-200/80 bg-white',
				isSamsung && 'mx-3 overflow-hidden rounded-[24px]'
			)}
		>
			{@render rows()}
		</ul>
	</div>
{/snippet}

{#snippet contactRows()}
	{#each contacts as contact (contact.id)}
		<li class="flex items-center justify-between gap-2 px-4 py-3">
			<div class="flex min-w-0 items-center gap-3">
				{@render avatar(contact.name, 'h-11 w-11 text-lg')}
				<div class="min-w-0">
					<p class="phone-text leading-tight font-semibold text-slate-900">{contact.name}</p>
					<p class="phone-text text-slate-600 tabular-nums [--phone-text-size:15px]">
						{contact.number}
					</p>
				</div>
			</div>
			<button
				type="button"
				data-coach={coach?.targetContactId === contact.id
					? localize('Καλέστε αυτή την επαφή.', 'Call this contact.')
					: undefined}
				onclick={() => callContact(contact)}
				aria-label={`${localize('Κλήση', 'Call')} ${contact.name}`}
				class={cn(
					'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:brightness-90',
					accent
				)}
			>
				<Phone class="h-5 w-5" aria-hidden="true" />
			</button>
		</li>
	{/each}
{/snippet}

{#snippet recentRows()}
	{#each recents as r (r.id)}
		<li class="flex items-center gap-3 px-4 py-3">
			<PhoneIncoming
				class={cn('h-5 w-5 shrink-0', r.missed ? 'text-red-600' : 'text-slate-500')}
				aria-hidden="true"
			/>
			<div class="min-w-0 flex-1">
				<p
					class={cn(
						'phone-text leading-tight font-medium',
						r.missed ? 'text-red-600' : 'text-slate-900'
					)}
				>
					{r.name}
				</p>
				<p class="phone-text text-slate-600 [--phone-text-size:15px]">
					{r.missed ? localize('Αναπάντητη · ', 'Missed · ') : ''}{r.when}
				</p>
			</div>
			<button
				type="button"
				onclick={() => callContact(r)}
				aria-label={`${localize('Κλήση', 'Call')} ${r.name} ${localize('από τα πρόσφατα', 'from recents')}`}
				class="flex h-11 w-11 items-center justify-center rounded-full text-slate-700 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-slate-100"
			>
				<Phone class="h-5 w-5" aria-hidden="true" />
			</button>
		</li>
	{:else}
		<li class="px-4 py-8 text-center text-base text-slate-600">
			{localize('Καμία πρόσφατη κλήση.', 'No recent calls.')}
		</li>
	{/each}
{/snippet}
