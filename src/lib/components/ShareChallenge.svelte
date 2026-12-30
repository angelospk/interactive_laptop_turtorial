<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { browser } from '$app/environment';
	import { Button } from '$lib/components/ui/button';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import { trackEvent } from '$lib/analytics';
	import { CHALLENGE_PARAM, cleanName, encodeChallenge } from '$lib/challenge/codec';
	import { shareText } from '$lib/challenge/shareText';

	const SHARE_NAME_STORAGE_KEY = 'ilp-share-name-v1';

	let {
		lessonId,
		lessonTitle,
		score,
		durationSec
	}: {
		lessonId: string;
		lessonTitle: string;
		score: number;
		durationSec: number;
	} = $props();

	const uid = $props.id();
	const panelId = `${uid}-panel`;
	const nameId = `${uid}-name`;

	let open = $state(false);
	let name = $state('');
	let canShare = $state(false);
	let shareFailed = $state(false);
	let copied = $state(false);
	let copyBlocked = $state(false);
	let copyBox = $state<HTMLTextAreaElement | null>(null);

	const message = $derived(shareText(lessonTitle, durationSec));
	const challengeUrl = $derived(
		browser
			? `${window.location.origin}${resolve('/challenge')}?${CHALLENGE_PARAM}=${encodeChallenge({
					lessonId,
					score,
					durationSec,
					from: name
				})}`
			: ''
	);
	const fullMessage = $derived(`${message}\n${challengeUrl}`);
	const whatsappHref = $derived(`https://wa.me/?text=${encodeURIComponent(fullMessage)}`);
	const viberHref = $derived(`viber://forward?text=${encodeURIComponent(fullMessage)}`);

	onMount(() => {
		canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
		try {
			const saved = localStorage.getItem(SHARE_NAME_STORAGE_KEY);
			if (saved) name = cleanName(saved) ?? '';
		} catch {
			// Storage blocked: sharing still works without a saved name.
		}
	});

	function updateName(value: string) {
		name = value;
		if (!browser) return;
		try {
			const cleaned = cleanName(value);
			if (cleaned) localStorage.setItem(SHARE_NAME_STORAGE_KEY, cleaned);
			else if (!value.trim()) localStorage.removeItem(SHARE_NAME_STORAGE_KEY);
		} catch {
			// ignore
		}
	}

	async function share() {
		trackEvent('share_challenge', { channel: 'share' });
		try {
			await navigator.share({ text: message, url: challengeUrl });
		} catch (error) {
			if ((error as { name?: string } | null)?.name === 'AbortError') return;
			shareFailed = true;
		}
	}

	async function copy() {
		trackEvent('share_challenge', { channel: 'copy' });
		copyBlocked = false;
		try {
			if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
				throw new Error('Clipboard unavailable');
			}
			await navigator.clipboard.writeText(fullMessage);
			copied = true;
		} catch {
			copyBlocked = true;
			await tick();
			copyBox?.focus();
			copyBox?.select();
		}
	}
</script>

<div class="w-full">
	<Button
		variant="outline"
		aria-expanded={open}
		aria-controls={panelId}
		class="key min-h-12 px-5 text-base"
		onclick={() => (open = !open)}
	>
		{localize("Στείλ' το σε κάποιον", 'Send it to someone')}
	</Button>

	{#if open}
		<div
			id={panelId}
			class="mt-4 space-y-3 rounded-[14px] border border-hairline bg-card p-4 text-left"
		>
			<div>
				<label for={nameId} class="block text-base font-medium text-foreground">
					{localize('Το όνομά σου (αν θέλεις)', 'Your name (optional)')}
				</label>
				<input
					id={nameId}
					type="text"
					maxlength="20"
					autocomplete="given-name"
					value={name}
					oninput={(event) => updateName(event.currentTarget.value)}
					class="mt-1 min-h-12 w-full rounded-[10px] border border-hairline bg-background px-3 text-base text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
				/>
			</div>

			<p
				class="rounded-[10px] border border-hairline bg-desk px-3 py-2 text-base leading-relaxed whitespace-pre-line text-foreground"
			>
				{message}
			</p>

			<div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
				{#if canShare && !shareFailed}
					<Button class="key key-primary min-h-12 px-5 text-base" onclick={share}>
						{localize('Αποστολή', 'Share')}
					</Button>
				{:else}
					<Button
						href={whatsappHref}
						target="_blank"
						rel="noopener"
						class="key min-h-12 px-5 text-base"
						onclick={() => trackEvent('share_challenge', { channel: 'whatsapp' })}
					>
						WhatsApp
					</Button>
					<Button
						href={viberHref}
						class="key min-h-12 px-5 text-base"
						onclick={() => trackEvent('share_challenge', { channel: 'viber' })}
					>
						Viber
					</Button>
				{/if}
			</div>

			{#if copyBlocked}
				<div class="space-y-2">
					<p class="text-base text-foreground" role="status">
						{localize(
							'Πάτησε παρατεταμένα και διάλεξε Αντιγραφή.',
							'Press and hold, then choose Copy.'
						)}
					</p>
					<textarea
						bind:this={copyBox}
						readonly
						aria-label={localize('Μήνυμα για αντιγραφή', 'Message to copy')}
						value={fullMessage}
						rows="3"
						class="w-full rounded-[10px] border border-hairline bg-background px-3 py-2 text-base text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
						onfocus={(event) => event.currentTarget.select()}
					></textarea>
				</div>
			{/if}

			<Button variant="outline" class="key min-h-12 px-5 text-base" onclick={copy}>
				{localize('Αντιγραφή', 'Copy')}
			</Button>

			{#if copied}
				<p class="text-base font-medium text-success" role="status">
					{localize(
						'Αντιγράφηκε! Τώρα κάνε επικόλληση στο μήνυμά σου.',
						'Copied! Now paste it into your message.'
					)}
				</p>
			{/if}
		</div>
	{/if}
</div>
