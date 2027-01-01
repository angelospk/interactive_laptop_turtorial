<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	import { practicePhotos, type PracticePhoto } from '../practicePhotos';
	import SendHorizontal from '@lucide/svelte/icons/send-horizontal';
	import { tick } from 'svelte';

	let {
		variant = 'android',
		title = localize('Φωτογραφίες', 'Photos'),
		share
	}: {
		variant?: MobileVariant;
		title?: string;
		share?: {
			recipient: string;
			target?: string;
			returnToChat: boolean;
			cancel: () => void;
			send: (photo: PracticePhoto) => void;
		};
	} = $props();

	const isIos = $derived(variant === 'ios');
	const PHOTOS = practicePhotos();
	let titleEl = $state<HTMLHeadingElement>();
	const thumbnails: HTMLButtonElement[] = [];
	async function show(index: number | null) {
		const previous = openIndex;
		openIndex = index;
		await tick();
		if (index !== null) titleEl?.focus();
		else if (previous !== null) thumbnails[previous]?.focus();
	}
	let openIndex: number | null = $state(null);
	const open = $derived(openIndex === null ? null : PHOTOS[openIndex]);
	const wrong = $derived(!!share?.target && !!open && share.target !== open.id);
</script>

<div
	data-testid="photos-app"
	data-variant={variant}
	data-chrome={open ? 'light' : undefined}
	class={cn(
		'flex h-full min-h-0 flex-col',
		!share && 'pt-[var(--sat)] pb-[var(--sab)]',
		open && !share ? 'bg-black text-white' : 'bg-white text-slate-900'
	)}
>
	{#if share}
		<header class="flex shrink-0 items-center gap-1 border-b border-slate-200 px-2">
			<button
				type="button"
				class="min-h-12 shrink-0 px-1 text-base font-semibold text-[#573ab9]"
				onclick={share.cancel}
				data-phone-back
				data-coach={share.returnToChat
					? localize(
							'Ακυρώστε και επιστρέψτε στη συνομιλία.',
							'Cancel and return to the conversation.'
						)
					: undefined}
			>
				{localize('Ακύρωση', 'Cancel')}
			</button>
			<h2
				tabindex="-1"
				bind:this={titleEl}
				class="min-w-0 flex-1 p-1 text-center text-base leading-tight font-semibold"
			>
				{localize('Προς', 'To')} · {share.recipient}
			</h2>
		</header>
	{/if}
	{#if open && openIndex !== null && share}
		<div
			class="flex min-h-0 flex-1 flex-col items-center overflow-y-auto bg-slate-100 p-2 text-center"
		>
			<img src={open.src} alt={open.name} class="min-h-16 w-full flex-1 object-contain" />
			<p class="shrink-0 pt-2 text-base leading-tight" role="status">
				{wrong
					? localize(
							'Επιλέξατε άλλη εικόνα. Βρείτε τη θάλασσα με το ιστιοφόρο.',
							'Choose the sea with a sailboat instead.'
						)
					: localize(
							'Ελέγξτε την εικόνα και το όνομα της συνομιλίας.',
							'Check the picture and the chat name.'
						)}
			</p>
		</div>
		<footer class="grid shrink-0 grid-cols-2 gap-1 p-2">
			<button
				type="button"
				class="min-h-12 rounded-lg border border-[#6854da] px-1 text-base leading-tight font-medium text-[#573ab9]"
				onclick={() => show(null)}
				data-coach={wrong && !share.returnToChat
					? localize('Πατήστε «Άλλη φωτογραφία».', 'Choose another photo.')
					: undefined}
			>
				{localize('Άλλη φωτογραφία', 'Another photo')}
			</button>
			<button
				type="button"
				disabled={wrong}
				aria-label={localize('Αποστολή φωτογραφίας', 'Send photo')}
				class="flex min-h-12 items-center justify-center gap-1 rounded-lg bg-[#6042bc] px-1 text-base font-semibold text-white disabled:bg-slate-500"
				data-coach={!wrong && share.target && !share.returnToChat
					? localize('Ελέγξτε την ομάδα και πατήστε «Αποστολή».', 'Check the group and tap Send.')
					: undefined}
				onclick={() => share?.send(open!)}
			>
				{localize('Αποστολή', 'Send')}<SendHorizontal size={18} aria-hidden="true" />
			</button>
		</footer>
	{:else if open && openIndex !== null}
		<header class="flex shrink-0 items-center px-2">
			<button
				type="button"
				data-phone-back
				onclick={() => show(null)}
				aria-label={localize('Πίσω στις φωτογραφίες', 'Back to photos')}
				class="flex h-11 w-11 items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-white/15"
			>
				<ChevronLeft class="h-6 w-6" aria-hidden="true" />
			</button>
			<p class="flex-1 pr-11 text-center text-base font-medium">{open.name}</p>
		</header>
		<div class="flex min-h-0 flex-1 items-center">
			<img src={open.src} alt={open.name} class="max-h-full w-full object-contain" />
		</div>
		<!-- Plain buttons for what a sideways swipe does on a real phone. -->
		<div class="flex shrink-0 items-center justify-between gap-2 px-3 py-2">
			{#each [{ by: -1, label: localize('Προηγούμενη', 'Previous') }, { by: 1, label: localize('Επόμενη', 'Next') }] as move (move.by)}
				<button
					type="button"
					onclick={() => (openIndex = (openIndex ?? 0) + move.by)}
					disabled={!PHOTOS[openIndex + move.by]}
					class="flex min-h-12 items-center gap-1 rounded-full bg-white/20 px-4 text-base font-medium focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-white/30 disabled:opacity-40"
				>
					{#if move.by < 0}<ChevronLeft class="h-5 w-5" aria-hidden="true" />{/if}
					{move.label}
					{#if move.by > 0}<ChevronRight class="h-5 w-5" aria-hidden="true" />{/if}
				</button>
			{/each}
		</div>
	{:else}
		{#if share}
			<p class="shrink-0 px-3 py-2 text-base leading-tight text-slate-700">
				{localize(
					'Φωτογραφίες εξάσκησης. Οι δικές σας μένουν ιδιωτικές.',
					'Practice photos. Your own photos stay private.'
				)}
			</p>
		{:else}
			<h2
				class={cn(
					'shrink-0 px-4 pt-3 pb-3',
					isIos ? 'text-[32px] leading-tight font-bold' : 'text-2xl font-medium'
				)}
			>
				{title}
			</h2>
		{/if}
		<ul class="grid min-h-0 flex-1 grid-cols-3 content-start gap-0.5 overflow-y-auto">
			{#each PHOTOS as photo, i (photo.name)}
				<li>
					<button
						type="button"
						bind:this={thumbnails[i]}
						onclick={() => show(i)}
						data-coach={share?.target === photo.id && !share.returnToChat
							? localize(
									'Διαλέξτε τη θάλασσα με το ιστιοφόρο.',
									'Choose the sea with the sailboat.'
								)
							: undefined}
						aria-label={photo.name}
						class="block w-full focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none focus-visible:ring-inset active:opacity-70"
					>
						<img
							src={photo.src}
							alt=""
							width="384"
							height="384"
							class="aspect-square w-full object-cover"
						/>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>
