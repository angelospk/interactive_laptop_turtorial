<script lang="ts">
	import Lock from '@lucide/svelte/icons/lock';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Share from '@lucide/svelte/icons/share';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Copy from '@lucide/svelte/icons/copy';
	import RotateCw from '@lucide/svelte/icons/rotate-cw';
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
	import Home from '@lucide/svelte/icons/home';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import type { Snippet } from 'svelte';
	import { parseHost } from '$lib/utils/mobileLink';
	import { classifyBrowserUrl } from '$lib/components/apps/browserNavigation';
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Mobile browser chrome (reusable by the QR and 2FA lessons): Chrome on
	 * Android (address bar on top, menu dots), Safari on iPhone (address bar and
	 * toolbar at the bottom). Either way the real host is front and centre —
	 * reading the host is the skill — with a lock or a warning by scheme. The
	 * page body is passed in as {children}; the toolbar buttons explain
	 * themselves since no lesson needs them.
	 */
	let {
		url,
		variant = 'android',
		children
	}: {
		url: string;
		variant?: MobileVariant;
		children?: Snippet;
	} = $props();

	const isIos = $derived(variant === 'ios');
	const parsedHost = $derived(parseHost(url));
	const host = $derived(parsedHost ?? '—');
	const page = $derived(classifyBrowserUrl(url));
	// Secure only when a real host parsed AND the scheme is https — so a malformed
	// or fallback value like `https://—` is never shown with a lock (CodeRabbit).
	const https = $derived(
		parsedHost !== null &&
			parsedHost.includes('.') &&
			url.trim().toLowerCase().startsWith('https://')
	);

	let notice = $state('');
	const explain = (t: string) => (notice = t);
	const toolBtn =
		'flex h-11 w-11 items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-black/5';
</script>

{#snippet addressBar()}
	<div
		class={cn(
			'flex min-h-11 min-w-0 flex-1 items-center gap-2 px-2 text-sm',
			isIos ? 'rounded-[14px] bg-white shadow-md ring-1 ring-black/5' : 'rounded-full bg-[#eef1f6]'
		)}
		role="group"
		aria-label={localize('Γραμμή διεύθυνσης', 'Address bar')}
	>
		<span
			class={cn(
				'flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-semibold',
				https ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
			)}
		>
			{#if https}
				<Lock class="h-3.5 w-3.5" aria-hidden="true" />
			{:else}
				<TriangleAlert class="h-3.5 w-3.5" aria-hidden="true" />
			{/if}
			<span data-testid="browser-host">{host}</span>
		</span>
		<span class="min-w-0 truncate text-xs text-slate-600">{url}</span>
		{#if !isIos}
			<button
				type="button"
				onclick={() =>
					explain(localize('Ανανέωση: ξαναφορτώνει τη σελίδα.', 'Reload: reloads the page.'))}
				aria-label={localize('Ανανέωση', 'Reload')}
				class="-mr-2 ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-600 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none"
			>
				<RotateCw class="h-4 w-4" aria-hidden="true" />
			</button>
		{/if}
	</div>
{/snippet}

<div
	data-testid="mobile-browser"
	data-variant={variant}
	data-page-type={page.type}
	data-page-title={page.title}
	class={cn(
		'flex h-full flex-col pt-[var(--sat)] pb-[var(--sab)]',
		isIos ? 'bg-[#f6f6f8]' : 'bg-white'
	)}
>
	{#if !isIos}
		<!-- Chrome: address bar on top -->
		<div class="flex shrink-0 items-center border-b border-slate-200 bg-white px-1 pb-1.5">
			<button
				type="button"
				onclick={() => explain(localize('Αρχική σελίδα του Chrome.', 'Chrome home page.'))}
				aria-label={localize('Αρχική σελίδα', 'Home page')}
				class={cn(toolBtn, 'text-slate-500')}><Home class="h-5 w-5" aria-hidden="true" /></button
			>
			{@render addressBar()}
			<span
				class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 border-slate-500 text-xs font-bold text-slate-600"
				aria-label={localize('1 καρτέλα', '1 tab')}
				role="img">1</span
			>
			<button
				type="button"
				onclick={() =>
					explain(
						localize(
							'Μενού Chrome: αγαπημένα, ιστορικό, ρυθμίσεις. Δεν χρειάζεται στο μάθημα.',
							'Chrome menu: bookmarks, history, settings. Not needed in the lesson.'
						)
					)}
				aria-label={localize('Μενού', 'Menu')}
				class={cn(toolBtn, 'text-slate-500')}
				><EllipsisVertical class="h-5 w-5" aria-hidden="true" /></button
			>
		</div>
	{/if}

	<div class="min-h-0 flex-1 overflow-y-auto bg-white">
		{@render children?.()}
	</div>

	{#if notice}
		<p
			class="shrink-0 bg-slate-900 px-4 py-2 text-center text-[15px] leading-snug text-white"
			role="status"
			aria-live="polite"
		>
			{notice}
		</p>
	{/if}

	{#if isIos}
		<!-- Safari: address bar + toolbar at the bottom -->
		<div class="shrink-0 space-y-1 border-t border-black/10 bg-[#f6f6f8] px-3 pt-2">
			<div class="flex items-center gap-1">
				{@render addressBar()}
			</div>
			<div class="flex items-center justify-between text-[#007aff]">
				<button
					type="button"
					onclick={() => explain(localize('Πίσω: προηγούμενη σελίδα.', 'Back: previous page.'))}
					aria-label={localize('Πίσω', 'Back')}
					class={toolBtn}><ChevronLeft class="h-6 w-6" aria-hidden="true" /></button
				>
				<button
					type="button"
					aria-label={localize('Μπροστά', 'Forward')}
					disabled
					class={cn(toolBtn, 'text-slate-300')}
					><ChevronRight class="h-6 w-6" aria-hidden="true" /></button
				>
				<button
					type="button"
					onclick={() =>
						explain(
							localize(
								'Κοινή χρήση: στέλνεις τον σύνδεσμο σε άλλον. Δεν χρειάζεται στο μάθημα.',
								'Share: send the link to someone else. Not needed in the lesson.'
							)
						)}
					aria-label={localize('Κοινή χρήση', 'Share')}
					class={toolBtn}><Share class="h-5 w-5" aria-hidden="true" /></button
				>
				<button
					type="button"
					onclick={() => explain(localize('Σελιδοδείκτες και ιστορικό.', 'Bookmarks and history.'))}
					aria-label={localize('Σελιδοδείκτες', 'Bookmarks')}
					class={toolBtn}><BookOpen class="h-5 w-5" aria-hidden="true" /></button
				>
				<button
					type="button"
					onclick={() =>
						explain(
							localize('Καρτέλες: ανοιχτές σελίδες. Έχεις μία.', 'Tabs: open pages. You have one.')
						)}
					aria-label={localize('Καρτέλες', 'Tabs')}
					class={toolBtn}><Copy class="h-5 w-5" aria-hidden="true" /></button
				>
			</div>
		</div>
	{/if}
</div>
