<script lang="ts">
	import TouchPractice from '$lib/components/TouchPractice.svelte';
	import { phoneSurface } from '$lib/lessons/phoneSurface.svelte';
	const screen = phoneSurface();
	import LanguageToggle from '$lib/components/LanguageToggle.svelte';
	import TextSizeToggle from '$lib/components/TextSizeToggle.svelte';
	import MousePlayground from '$lib/components/playground/MousePlayground.svelte';
	import KeyboardPlayground from '$lib/components/playground/KeyboardPlayground.svelte';
	import { Button } from '$lib/components/ui/button';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import { ArrowLeft, Check, Keyboard, Mouse } from '@lucide/svelte';
	import { tick } from 'svelte';

	type PlaygroundTab = 'mouse' | 'keyboard';

	let activeTab = $state<PlaygroundTab>('mouse');
	let mouseTab = $state<HTMLButtonElement | null>(null);
	let keyboardTab = $state<HTMLButtonElement | null>(null);

	async function selectTab(tab: PlaygroundTab, moveFocus = false) {
		activeTab = tab;
		if (moveFocus) {
			await tick();
			(tab === 'mouse' ? mouseTab : keyboardTab)?.focus();
		}
	}

	function handleTabKeydown(event: KeyboardEvent) {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		selectTab(activeTab === 'mouse' ? 'keyboard' : 'mouse', true);
	}
</script>

<svelte:head>
	<title>{localize('Ελεύθερη εξάσκηση', 'Free practice')}</title>
	<meta
		name="description"
		content="Δοκιμάστε την αφή στο κινητό ή το ποντίκι και το πληκτρολόγιο στον υπολογιστή, χωρίς χρονόμετρο."
	/>
</svelte:head>

<main class="min-h-[100dvh] bg-desk">
	<div class="mx-auto max-w-3xl px-4 py-6 sm:px-6 md:py-10">
		<header class="mb-6 flex flex-wrap items-center justify-between gap-3">
			<Button
				variant="outline"
				href={resolve('/')}
				class="shadow-soft h-12 gap-2 rounded-full px-5 text-base"
			>
				<ArrowLeft class="h-5 w-5 shrink-0" strokeWidth={1.75} />
				{localize('Πίσω στην αρχική', 'Back to home')}
			</Button>
			<div class="flex flex-wrap items-center gap-3">
				<TextSizeToggle />
				<LanguageToggle />
			</div>
		</header>

		<div class="mb-6">
			<h1 class="text-3xl font-extrabold text-foreground sm:text-4xl">
				{localize('Ελεύθερη Εξάσκηση', 'Free Practice')}
			</h1>
		</div>
		{#if screen.platform}
			<TouchPractice />
			<p class="mt-5 text-lg leading-relaxed">
				{localize(
					'Για ποντίκι και πληκτρολόγιο συνεχίστε στον υπολογιστή.',
					'Continue on a computer to practise mouse and keyboard skills.'
				)}
			</p>
			<a
				href={resolve('/modules/[id]/[lesson]', { id: 'module1', lesson: 'guide' })}
				class="inline-flex min-h-12 items-center text-lg font-medium text-brand underline underline-offset-4"
			>
				{localize('Πώς συνεχίζω στον υπολογιστή;', 'How do I continue on a computer?')}
			</a>
		{:else if screen.ready}
			<div class="mb-6">
				<p class="mt-2 text-xl font-semibold text-foreground/80">
					{localize('Ποντίκι & Πληκτρολόγιο', 'Mouse & Keyboard')}
				</p>
				<p
					class="mt-4 rounded-2xl border-2 border-brand/20 bg-brand/[0.06] px-5 py-4 text-lg leading-relaxed text-foreground sm:text-xl"
				>
					{localize(
						'Εδώ δεν υπάρχουν λάθη ούτε χρονόμετρο. Δοκιμάστε ελεύθερα το ποντίκι και το πληκτρολόγιό σας!',
						'There are no mistakes and no timer here. Try the mouse and keyboard freely!'
					)}
				</p>
			</div>

			<div
				class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
				role="tablist"
				aria-label={localize('Επιλέξτε τι θέλετε να δοκιμάσετε', 'Choose what to try')}
			>
				<button
					bind:this={mouseTab}
					type="button"
					role="tab"
					id="tab-mouse"
					aria-selected={activeTab === 'mouse'}
					aria-controls="playground-panel"
					tabindex={activeTab === 'mouse' ? 0 : -1}
					class="key flex min-h-16 items-center justify-center gap-3 rounded-2xl px-5 text-xl font-semibold sm:text-2xl"
					class:key-primary={activeTab === 'mouse'}
					data-testid="tab-mouse"
					onclick={() => selectTab('mouse')}
					onkeydown={handleTabKeydown}
				>
					<Mouse class="h-7 w-7 shrink-0" strokeWidth={1.75} />
					{localize('Ποντίκι', 'Mouse')}
					{#if activeTab === 'mouse'}
						<Check class="h-5 w-5 shrink-0" strokeWidth={2.5} />
					{/if}
				</button>
				<button
					bind:this={keyboardTab}
					type="button"
					role="tab"
					id="tab-keyboard"
					aria-selected={activeTab === 'keyboard'}
					aria-controls="playground-panel"
					tabindex={activeTab === 'keyboard' ? 0 : -1}
					class="key flex min-h-16 items-center justify-center gap-3 rounded-2xl px-5 text-xl font-semibold sm:text-2xl"
					class:key-primary={activeTab === 'keyboard'}
					data-testid="tab-keyboard"
					onclick={() => selectTab('keyboard')}
					onkeydown={handleTabKeydown}
				>
					<Keyboard class="h-7 w-7 shrink-0" strokeWidth={1.75} />
					{localize('Πληκτρολόγιο', 'Keyboard')}
					{#if activeTab === 'keyboard'}
						<Check class="h-5 w-5 shrink-0" strokeWidth={2.5} />
					{/if}
				</button>
			</div>

			<div
				id="playground-panel"
				role="tabpanel"
				aria-labelledby={activeTab === 'mouse' ? 'tab-mouse' : 'tab-keyboard'}
				tabindex="0"
				class="rounded-2xl"
			>
				{#if activeTab === 'mouse'}
					<MousePlayground />
				{:else}
					<KeyboardPlayground />
				{/if}
			</div>

			<p class="mt-8 text-center text-base text-muted-foreground">
				{localize('Θέλετε να ξαναδείτε τα βασικά βήματα; ', 'Want to review the basics? ')}
				<a
					class="inline-block py-2 font-semibold text-brand underline"
					href={resolve('/modules/[id]', { id: 'module1' })}
				>
					{localize('Ξεκινήστε από τις ενότητες', 'Start from the modules')}
				</a>
				.
			</p>
		{/if}
	</div>
</main>

<style>
	[role='tabpanel']:focus-visible {
		outline: 3px solid var(--brand);
		outline-offset: 4px;
	}
</style>
