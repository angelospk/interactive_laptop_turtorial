<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Laptop from '@lucide/svelte/icons/laptop';
	import Smartphone from '@lucide/svelte/icons/smartphone';
	import TabletSmartphone from '@lucide/svelte/icons/tablet-smartphone';
	import HelpCircle from '@lucide/svelte/icons/circle-help';
	import { detectDevice, type Device } from '$lib/utils/deviceDetect';
	import { invalidateAll } from '$app/navigation';
	import { tick } from 'svelte';
	import * as m from '$lib/paraglide/messages.js';
	import { localProgress, type SkillLevel } from '$lib/localProgress.svelte';
	import { IS_STATIC_SITE, apiUrl } from '$lib/runtimeConfig';
	import { trackEvent } from '$lib/analytics';
	import { localize } from '$lib/i18n/ui';
	import SkillLevelPicker from '$lib/components/SkillLevelPicker.svelte';
	import { Button } from '$lib/components/ui/button';

	type ChoosableDevice = Exclude<Device, 'unknown'>;

	// Two modes:
	//  • First-time onboarding (layout): open defaults true, not dismissable —
	//    the user must confirm a device before continuing.
	//  • Change-later (header chip): parent binds `open`, passes the current
	//    device and `dismissable` so the modal can be closed without choosing.
	// Auto-detect is only a HINT here — the user confirms (elderly-UX, ROADMAP §3).
	let {
		open = $bindable(true),
		currentDevice = null,
		dismissable = false
	}: {
		open?: boolean;
		currentDevice?: ChoosableDevice | null;
		dismissable?: boolean;
	} = $props();

	let helpOpen = $state(false);
	let saving = $state<ChoosableDevice | null>(null);
	let error = $state<string | null>(null);
	// On the static first run, device choice leads to a second step (skill level).
	// Nothing is saved until that step is decided or skipped.
	let step = $state<'device' | 'level'>('device');
	let pendingDevice = $state<ChoosableDevice | null>(null);
	let levelTitle = $state<HTMLElement | null>(null);
	const hasSkillStep = IS_STATIC_SITE && !dismissable;
	const showingLevelStep = $derived(hasSkillStep && step === 'level');
	// Deliberately $state + $effect (not $derived): detection must wait until after
	// hydration so the client's first render matches the server's ('unknown').
	// eslint-disable-next-line svelte/prefer-writable-derived -- avoid SSR/hydration mismatch
	let guess = $state<Device>('unknown');

	$effect(() => {
		guess = detectDevice().device;
	});

	// Which option to highlight: the already-chosen device wins over the guess.
	const highlighted = $derived<Device>(currentDevice ?? guess);

	// Written as things to look at, not as jargon: a learner who knows the word
	// "macOS" does not need this panel.
	const DEVICE_CLUES = [
		{ label: m.device_mac, hint: m.device_clue_mac },
		{ label: m.device_windows, hint: m.device_clue_windows },
		{ label: m.device_iphone, hint: m.device_clue_iphone },
		{ label: m.device_android, hint: m.device_clue_android }
	];

	const OPTIONS: { device: ChoosableDevice; label: () => string; icon: typeof Monitor }[] = [
		{ device: 'windows', label: m.device_windows, icon: Monitor },
		{ device: 'android', label: m.device_android, icon: Smartphone },
		{ device: 'iphone', label: m.device_iphone, icon: TabletSmartphone },
		{ device: 'mac', label: m.device_mac, icon: Laptop }
	];

	async function choose(device: ChoosableDevice) {
		if (hasSkillStep) {
			pendingDevice = device;
			error = null;
			step = 'level';
			await tick();
			levelTitle?.focus();
			return;
		}
		saving = device;
		error = null;
		if (IS_STATIC_SITE) {
			localProgress.setDevice(device);
			open = false;
			saving = null;
			return;
		}
		try {
			const res = await fetch(apiUrl('/api/user/device'), {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ device })
			});
			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				throw new Error(data.error ?? m.device_error());
			}
			open = false;
			await invalidateAll();
		} catch (e) {
			error = e instanceof Error ? e.message : m.device_error();
		} finally {
			// The change-device dialog stays mounted: a stale `saving` would leave
			// every choice disabled the next time it opens.
			saving = null;
		}
	}

	function chooseLevel(level: SkillLevel) {
		if (!pendingDevice) return;
		localProgress.setSkillLevel(level);
		trackEvent('level_selected', { level });
		localProgress.setDevice(pendingDevice);
		open = false;
	}

	function skipLevel() {
		if (!pendingDevice) return;
		localProgress.setDevice(pendingDevice);
		open = false;
	}

	function backToDevice() {
		step = 'device';
		pendingDevice = null;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="max-h-[calc(100dvh-1rem)] max-w-2xl overflow-y-auto p-4 sm:p-6"
		interactOutsideBehavior={dismissable ? 'close' : 'ignore'}
		escapeKeydownBehavior={dismissable ? 'close' : 'ignore'}
		showCloseButton={dismissable}
	>
		<Dialog.Header>
			{#if showingLevelStep}
				<Dialog.Title bind:ref={levelTitle} tabindex={-1} class="text-2xl">
					{localize('Πόσο εξοικειωμένος νιώθεις;', 'How familiar do you feel?')}
				</Dialog.Title>
				<Dialog.Description class="text-base">
					{localize(
						'Για να σου δείξουμε όσα χρειάζεσαι και τίποτα παραπάνω. Το αλλάζεις όποτε θέλεις.',
						'So we show you what you need and nothing more. You can change it whenever you like.'
					)}
				</Dialog.Description>
			{:else}
				<Dialog.Title class="text-2xl">
					{currentDevice ? m.device_question_change() : m.device_question()}
				</Dialog.Title>
				<Dialog.Description class="text-base">
					{m.device_question_help()}
				</Dialog.Description>
			{/if}
		</Dialog.Header>

		{#if showingLevelStep}
			<div class="py-2">
				<SkillLevelPicker current={localProgress.skill?.level ?? null} onPick={chooseLevel} />
			</div>
			<div class="mt-2 flex flex-wrap justify-end gap-3">
				<Button variant="outline" onclick={backToDevice} class="h-12 px-5 text-base">
					{localize('Πίσω', 'Back')}
				</Button>
				<Button variant="ghost" onclick={skipLevel} class="h-12 px-5 text-base">
					{localize('Παράλειψη', 'Skip')}
				</Button>
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-4 py-2 sm:grid-cols-2">
				{#each OPTIONS as opt (opt.device)}
					{@const isCurrent = currentDevice === opt.device}
					{@const isHint = !currentDevice && guess === opt.device}
					<button
						type="button"
						onclick={() => choose(opt.device)}
						disabled={saving !== null}
						class="relative flex flex-row items-center gap-4 rounded-2xl border-2 border-gray-200 p-4 text-left transition hover:border-blue-500 hover:bg-blue-50 focus-visible:ring-4 focus-visible:ring-blue-300 focus-visible:outline-none disabled:opacity-50 sm:flex-col sm:gap-3 sm:p-6 sm:text-center"
						class:border-blue-500={highlighted === opt.device}
						class:bg-blue-50={highlighted === opt.device}
					>
						{#if isCurrent}
							<span
								class="absolute -top-3 right-3 rounded-full bg-emerald-600 px-3 py-1 text-sm font-semibold text-white sm:right-auto"
							>
								{m.device_yours()}
							</span>
						{:else if isHint}
							<span
								class="absolute -top-3 right-3 rounded-full bg-blue-600 px-3 py-1 text-sm font-semibold text-white sm:right-auto"
							>
								{m.device_probably()}
							</span>
						{/if}
						<opt.icon class="size-10 shrink-0 text-blue-700 sm:size-14" aria-hidden="true" />
						<span class="text-lg font-semibold text-gray-900">{opt.label()}</span>
						{#if saving === opt.device}
							<span class="text-sm text-blue-600">{m.device_saving()}</span>
						{/if}
					</button>
				{/each}
			</div>

			<!--
			Auto-detection is a hint, never the answer, and a learner who cannot name
			their device cannot confirm a hint either. These are the clues they can
			check on the machine in front of them.
		-->
			<div class="rounded-xl bg-gray-50 p-4">
				<button
					type="button"
					onclick={() => (helpOpen = !helpOpen)}
					aria-expanded={helpOpen}
					aria-controls="device-help"
					class="flex min-h-12 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-base font-semibold text-blue-800 hover:bg-blue-50 focus-visible:ring-4 focus-visible:ring-blue-300 focus-visible:outline-none"
				>
					<span class="inline-flex items-center gap-2">
						<HelpCircle class="size-5 shrink-0" aria-hidden="true" />
						{m.device_unsure()}
					</span>
					<span aria-hidden="true">{helpOpen ? '▲' : '▼'}</span>
				</button>

				{#if helpOpen}
					<ul id="device-help" class="mt-3 grid gap-3 px-2 text-base text-gray-800">
						{#each DEVICE_CLUES as clue (clue.hint)}
							<li>
								<strong class="font-semibold">{clue.label()}:</strong>
								{clue.hint()}
							</li>
						{/each}
					</ul>
				{/if}
			</div>

			{#if error}
				<p class="text-center text-sm font-medium text-red-600" role="alert">{error}</p>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>
