<script lang="ts">
	import { tick } from 'svelte';
	import { CircleHelp, Volume2, X, Square } from '@lucide/svelte';
	import { createGuideAudio } from '$lib/guides/audio';
	import { hasGuideAudio } from '$lib/guides/audioManifest';
	import { localize } from '$lib/i18n/ui';
	import { watchControl, type CoachTarget } from '$lib/wizard/coach';
	import { guideMuted, helpClips } from '$lib/wizard/narration';

	let {
		root,
		fallback,
		onclose,
		focusOnOpen = true
	}: {
		root: HTMLElement | null;
		fallback: string;
		onclose: () => void;
		focusOnOpen?: boolean;
	} = $props();

	let target = $state.raw<CoachTarget | null>(null);
	let closeButton = $state<HTMLButtonElement>();
	let playing = $state(false);
	let paused = false;
	const audio = createGuideAudio({
		muted: false,
		onUnavailable: () => {
			playing = false;
		}
	});
	const clip = $derived(target && hasGuideAudio(target.clip) ? target.clip : null);

	function stop() {
		audio.stop();
		playing = false;
	}

	function speak(id: string) {
		const line = helpClips.get(id);
		if (!line || document.hidden) return;
		playing = true;
		audio.play(id, line.caption, () => {
			playing = false;
		});
	}

	$effect(() => {
		if (!root) return;
		return watchControl(root, (next) => {
			stop();
			target = next;
			if (next && hasGuideAudio(next.clip) && !paused && !guideMuted() && focusOnOpen)
				speak(next.clip);
		});
	});
	$effect(() => {
		if (focusOnOpen) tick().then(() => closeButton?.focus({ preventScroll: true }));
		return () => {
			audio.stop();
			audio.dispose?.();
		};
	});

	function onKey(event: KeyboardEvent) {
		if (event.key === 'Escape' && !event.defaultPrevented) onclose();
	}
</script>

<svelte:document
	onvisibilitychange={() => {
		if (document.hidden) stop();
	}}
	onkeydown={onKey}
/>

<aside
	class="coach"
	aria-label={localize('Βήμα βήμα', 'Step by step')}
	data-testid="simulation-coach"
>
	<CircleHelp class="size-6 shrink-0 text-brand" aria-hidden="true" />
	<p role="status" aria-live="polite" aria-atomic="true" data-testid="coach-instruction">
		{target?.text || fallback}
	</p>
	{#if clip}
		<button
			type="button"
			class="key"
			onclick={() => {
				paused = playing;
				if (playing) stop();
				else if (clip) speak(clip);
			}}
			aria-label={playing
				? localize('Διακοπή φωνής', 'Stop audio')
				: localize('Ακούστε ξανά', 'Listen again')}
		>
			{#if playing}<Square class="size-5" aria-hidden="true" />{:else}<Volume2
					class="size-5"
					aria-hidden="true"
				/>{/if}
		</button>
	{/if}
	<button
		type="button"
		bind:this={closeButton}
		class="key"
		onclick={onclose}
		aria-label={localize('Κλείσιμο βοήθειας', 'Close help')}
	>
		<X class="size-5" aria-hidden="true" /><span class="max-sm:sr-only"
			>{localize('Κλείσιμο', 'Close')}</span
		>
	</button>
</aside>

<style>
	.coach {
		flex: none;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.4rem 1rem;
		border-bottom: 2px solid var(--brand);
		background: var(--selected, #eaf3ff);
		color: var(--foreground);
		max-height: 34dvh;
		overflow-y: auto;
	}
	p {
		flex: 1;
		min-inline-size: 0;
		font-size: 1.125rem;
		line-height: 1.4;
		font-weight: 550;
		overflow-wrap: anywhere;
	}
	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		min-width: 48px;
		min-height: 48px;
		padding: 0 0.7rem;
	}
	@media (max-width: 640px) {
		.coach {
			padding: 0.375rem 0.5rem;
			gap: 0.45rem;
		}
		.coach > :global(svg) {
			display: none;
		}
	}
	:global([data-coach-current]) {
		outline: 3px solid #134ba5 !important;
		outline-offset: 3px !important;
		box-shadow:
			0 0 0 3px #ffda44,
			0 0 0 7px white,
			inset 0 0 0 3px #ffda44 !important;
		scroll-margin: 0.7rem;
	}
</style>
