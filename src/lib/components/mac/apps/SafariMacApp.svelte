<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Search from '@lucide/svelte/icons/search';
	import Globe from '@lucide/svelte/icons/globe';
	import { localize } from '$lib/i18n/ui';
	import { MacState } from '../macState.svelte';
	import { publishMacApp } from '../macShell.svelte';
	import { zoomMenuItems } from './zoomMenu';

	/**
	 * Safari: the address field in the toolbar and the start page with favourites.
	 * No real page loads; an opened address says so. The page lives in the machine
	 * state, so it is still there after the learner switches apps.
	 */
	let { onEvent, machine = new MacState() } = $props<{
		onEvent?: (action: string, data: Record<string, unknown>) => void;
		machine?: MacState;
	}>();

	const FAVOURITES = [
		{ label: 'gov.gr', url: 'https://www.gov.gr', letter: 'g', tint: 'bg-[#1d4f91]' },
		{
			label: localize('Βικιπαίδεια', 'Wikipedia'),
			url: 'https://el.wikipedia.org',
			letter: 'W',
			tint: 'bg-[#4a4a4e]'
		},
		{ label: 'Apple', url: 'https://www.apple.com', letter: 'A', tint: 'bg-[#6b6b70]' },
		{
			label: localize('ΕΡΤ', 'ERT'),
			url: 'https://www.ert.gr',
			letter: localize('Ε', 'E'),
			tint: 'bg-[#b3261e]'
		}
	];

	let address = $state(machine.safariUrl);
	/** Where «Μπροστά» returns to after going back to the start page. */
	let forwardUrl = $state('');

	function go(url = address.trim()) {
		if (!url) return;
		address = url;
		machine.safariUrl = url;
		forwardUrl = '';
		loads = 0;
		onEvent?.('mac-browser-opened', { url });
	}
	function back() {
		forwardUrl = machine.safariUrl;
		machine.safariUrl = '';
		address = '';
	}
	function forward() {
		machine.safariUrl = forwardUrl;
		address = forwardUrl;
		forwardUrl = '';
	}

	let addressField: HTMLInputElement;
	let loads = $state(0);

	publishMacApp({
		get menus() {
			return [
				{
					id: 'file',
					label: localize('Αρχείο', 'File'),
					items: [
						{
							label: localize('Άνοιγμα διεύθυνσης…', 'Open Location…'),
							shortcut: '⌘L',
							run: () => {
								addressField.focus();
								addressField.select();
							}
						}
					]
				},
				{
					id: 'view',
					label: localize('Προβολή', 'View'),
					note: machine.safariUrl
						? undefined
						: localize('Για ανανέωση, άνοιξε πρώτα μια σελίδα.', 'To reload, first open a page.'),
					items: [
						{
							label: localize('Ανανέωση σελίδας', 'Reload Page'),
							shortcut: '⌘R',
							disabled: !machine.safariUrl,
							run: () => (loads += 1)
						},
						...zoomMenuItems(machine.safariZoom, (z) => (machine.safariZoom = z))
					]
				},
				{
					id: 'history',
					label: localize('Ιστορικό', 'History'),
					items: [
						{
							label: localize('Πίσω', 'Back'),
							shortcut: '⌘[',
							disabled: !machine.safariUrl,
							run: back
						},
						{
							label: localize('Μπροστά', 'Forward'),
							shortcut: '⌘]',
							disabled: !forwardUrl,
							run: forward
						}
					]
				},
				{
					id: 'bookmarks',
					label: localize('Σελιδοδείκτες', 'Bookmarks'),
					items: FAVOURITES.map((f) => ({ label: f.label, run: () => go(f.url) }))
				}
			];
		},
		get help() {
			return localize(
				'Γράψε μια διεύθυνση, όπως gov.gr, στο πεδίο πάνω και πάτησε «Μετάβαση». Για μεγαλύτερα γράμματα: Προβολή › Μεγέθυνση.',
				'Type an address, such as gov.gr, in the field at the top and press “Go”. For larger text: View › Zoom In.'
			);
		}
	});

	const toolBtn =
		'flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] text-neutral-700 hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none disabled:opacity-30 disabled:hover:bg-transparent';
</script>

<div
	class="@container flex h-full flex-col bg-[#f5f5f7] text-[14px] text-[#1d1d1f]"
	data-testid="mac-safari"
>
	<div
		class="flex shrink-0 flex-wrap items-center gap-1 border-b border-black/10 bg-[#f6f6f6] px-2 pb-2 @sm:flex-nowrap"
	>
		<button
			type="button"
			class={toolBtn}
			aria-label={localize('Πίσω', 'Back')}
			disabled={!machine.safariUrl}
			onclick={back}><ChevronLeft class="h-5 w-5" /></button
		>
		<button
			type="button"
			class={toolBtn}
			aria-label={localize('Μπροστά', 'Forward')}
			disabled={!forwardUrl}
			onclick={forward}><ChevronRight class="h-5 w-5" /></button
		>
		<form
			class="mx-auto flex w-full max-w-xl basis-full items-center gap-2"
			onsubmit={(e) => {
				e.preventDefault();
				go();
			}}
		>
			<label
				class="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-[8px] bg-black/[0.07] px-3 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0a60ff]"
			>
				<Search class="h-3.5 w-3.5 shrink-0 text-neutral-500" aria-hidden="true" />
				<input
					bind:this={addressField}
					bind:value={address}
					aria-label={localize('Διεύθυνση ιστοσελίδας', 'Website address')}
					placeholder={localize(
						'Αναζήτηση ή διεύθυνση ιστοσελίδας',
						'Search or enter website address'
					)}
					autocomplete="off"
					spellcheck="false"
					class="w-full min-w-0 border-0 bg-transparent p-0 text-[15px] outline-none select-text placeholder:text-neutral-600 focus:ring-0"
				/>
			</label>
			<button
				type="submit"
				class="h-11 shrink-0 rounded-[8px] bg-white px-3 font-medium shadow-sm ring-1 ring-black/10 hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
				>{localize('Μετάβαση', 'Go')}</button
			>
		</form>
	</div>

	<div class="min-h-0 flex-1 overflow-y-auto" style:zoom={machine.safariZoom}>
		{#if machine.safariUrl}
			<div class="flex h-full flex-col items-center justify-center gap-2 bg-white p-6 text-center">
				<Globe class="h-10 w-10 text-neutral-400" aria-hidden="true" />
				<p class="text-lg font-semibold break-all" role="status">
					{localize('Άνοιξε: ', 'Opened: ')}{machine.safariUrl}
				</p>
				{#if loads}
					<p class="text-neutral-700" role="status">
						{localize('Η σελίδα φορτώθηκε ξανά.', 'The page was loaded again.')}
						{#if loads > 1}({loads}){/if}
					</p>
				{/if}
				<p class="text-neutral-600">
					{localize(
						'Σε ένα πραγματικό Mac, εδώ θα έβλεπες τη σελίδα.',
						'On a real Mac, you would see the page here.'
					)}
				</p>
			</div>
		{:else}
			<div class="mx-auto max-w-lg px-6 py-8">
				<h3 class="mb-4 text-lg font-bold">{localize('Αγαπημένα', 'Favorites')}</h3>
				<ul class="grid grid-cols-2 gap-3 @sm:grid-cols-4">
					{#each FAVOURITES as f (f.url)}
						<li>
							<button
								type="button"
								class="flex w-full flex-col items-center gap-2 rounded-[10px] p-2 hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#0a60ff] focus-visible:outline-none"
								onclick={() => go(f.url)}
							>
								<span
									class="flex h-14 w-14 items-center justify-center rounded-[13px] text-2xl font-semibold text-white {f.tint}"
									aria-hidden="true">{f.letter}</span
								>
								{f.label}
							</button>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</div>
