<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Laptop from '@lucide/svelte/icons/laptop';
	import Smartphone from '@lucide/svelte/icons/smartphone';
	import TabletSmartphone from '@lucide/svelte/icons/tablet-smartphone';
	import HelpCircle from '@lucide/svelte/icons/circle-help';
	import Check from '@lucide/svelte/icons/check';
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
		dismissable = false,
		phoneOnly = false
	}: {
		open?: boolean;
		currentDevice?: ChoosableDevice | null;
		dismissable?: boolean;
		phoneOnly?: boolean;
	} = $props();

	let choices = $state<HTMLDivElement>();
	let helpOpen = $state(false);
	let saving = $state<ChoosableDevice | null>(null);
	let error = $state<string | null>(null);
	// On the static first run, device choice leads to a second step (skill level).
	// Nothing is saved until that step is decided or skipped.
	let step = $state<'device' | 'level'>('device');
	let pendingDevice = $state<ChoosableDevice | null>(null);
	let levelTitle = $state<HTMLElement | null>(null);
	const hasSkillStep = $derived(IS_STATIC_SITE && !dismissable);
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

	const clues = $derived({
		windows: localize('Πλήκτρο με τέσσερα τετράγωνα', 'Key with four squares'),
		mac: localize('Πλήκτρο ⌘ Command', '⌘ Command key'),
		android: 'Samsung, Xiaomi, Motorola',
		iphone: localize('Κινητό με το μήλο της Apple', 'Phone with the Apple logo')
	});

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

	async function backToDevice() {
		const previous = pendingDevice;
		step = 'device';
		pendingDevice = null;
		await tick();
		choices?.querySelector<HTMLButtonElement>(`[data-device-option="${previous}"]`)?.focus();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="max-h-[calc(100dvh-1rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto bg-card p-4 wrap-anywhere sm:max-w-2xl sm:p-6"
		interactOutsideBehavior={dismissable ? 'close' : 'ignore'}
		escapeKeydownBehavior={dismissable ? 'close' : 'ignore'}
		showCloseButton={dismissable}
	>
		<Dialog.Header>
			{#if showingLevelStep}
				<Dialog.Title bind:ref={levelTitle} tabindex={-1} class="text-xl leading-tight sm:text-2xl">
					{localize('Πόσο εξοικειωμένος νιώθεις;', 'How familiar do you feel?')}
				</Dialog.Title>
				<Dialog.Description class="text-base">
					{localize(
						'Διάλεξε πώς θέλεις να ξεκινήσεις. Μπορείς να αλλάξεις επίπεδο αργότερα.',
						'Choose how to start. You can change your level later.'
					)}</Dialog.Description
				>
			{:else}
				<Dialog.Title class="pe-8 text-xl leading-tight sm:text-2xl">
					{phoneOnly
						? localize('Ποιο κινητό θέλετε να μάθετε;', 'Which phone do you want to practise with?')
						: currentDevice
							? m.device_question_change()
							: m.device_question()}
				</Dialog.Title>
				<Dialog.Description class="text-base">
					{phoneOnly
						? localize(
								'Διαλέξτε τις ασκήσεις αφής. Τα μαθήματα υπολογιστή παραμένουν στον κατάλογο.',
								'Choose touch exercises. Computer topics are still available in the catalogue.'
							)
						: m.device_question_help()}</Dialog.Description
				>
			{/if}
		</Dialog.Header>

		{#if showingLevelStep}
			<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-desk px-3 py-2">
				<strong class="text-lg font-semibold"
					>{OPTIONS.find((opt) => opt.device === pendingDevice)?.label()}</strong
				>
				<Button
					variant="outline"
					onclick={backToDevice}
					class="key h-auto min-h-12 px-3 text-base whitespace-normal"
					>{localize('Πίσω', 'Back')}</Button
				>
			</div>
			<SkillLevelPicker current={localProgress.skill?.level ?? null} onPick={chooseLevel} />
			<Button variant="ghost" onclick={skipLevel} class="h-auto min-h-12 text-base text-brand"
				>{localize('Παράλειψη', 'Skip')}</Button
			>
		{:else}
			<div bind:this={choices} class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				{#each OPTIONS.filter((opt) => !phoneOnly || opt.device === 'iphone' || opt.device === 'android') as opt (opt.device)}
					{@const isCurrent = currentDevice === opt.device}
					{@const isHint = !currentDevice && guess === opt.device}
					<button
						type="button"
						onclick={() => choose(opt.device)}
						disabled={saving !== null}
						data-device-option={opt.device}
						aria-current={isCurrent ? 'true' : undefined}
						class="flex items-center gap-3 rounded-[14px] border-2 p-3 text-left hover:border-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60 {highlighted ===
						opt.device
							? 'border-brand bg-brand/5'
							: 'border-hairline bg-card'}"
					>
						<opt.icon class="size-8 shrink-0 text-brand" aria-hidden="true" />
						<span class="min-w-0">
							<strong class="block text-lg font-semibold text-foreground">{opt.label()}</strong>
							<span class="block text-base text-muted-foreground">{clues[opt.device]}</span>
							{#if isCurrent || isHint || saving === opt.device}
								<span class="flex items-center gap-1 text-base font-medium text-brand">
									{#if isCurrent}<Check class="size-5 shrink-0" aria-hidden="true" />{/if}
									{saving === opt.device
										? m.device_saving()
										: isCurrent
											? m.device_yours()
											: m.device_probably()}
								</span>
							{/if}
						</span>
					</button>
				{/each}
			</div>

			<!--
			Auto-detection is a hint, never the answer, and a learner who cannot name
			their device cannot confirm a hint either. These are the clues they can
			check on the machine in front of them.
		-->
			<div class="rounded-xl bg-desk p-2">
				<button
					type="button"
					onclick={() => (helpOpen = !helpOpen)}
					aria-expanded={helpOpen}
					aria-controls="device-help"
					class="flex min-h-12 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-base font-semibold text-brand hover:bg-card focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
				>
					<span class="inline-flex items-center gap-2">
						<HelpCircle class="size-5 shrink-0" aria-hidden="true" />
						{m.device_unsure()}
					</span>
					<span aria-hidden="true">{helpOpen ? '▲' : '▼'}</span>
				</button>

				{#if helpOpen}
					<ul id="device-help" class="mt-3 grid gap-3 px-2 text-base text-foreground">
						{#each DEVICE_CLUES.filter((clue) => !phoneOnly || clue.label === m.device_android || clue.label === m.device_iphone) as clue (clue.hint)}
							<li>
								<strong class="font-semibold">{clue.label()}:</strong>
								{clue.hint()}
							</li>
						{/each}
					</ul>
				{/if}
			</div>

			{#if error}
				<p class="text-center text-base font-medium text-destructive" role="alert">{error}</p>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>
