<script lang="ts">
	import type { MacSimApp } from '$lib/lessons/macSim';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { AppIcon } from '$lib/components/ui/app-icon';

	/**
	 * The macOS Dock. A small dot under an icon means the app is RUNNING — it stays
	 * there after the window is closed (red button) and disappears only on Quit.
	 * That contrast is the visual anchor for the close ≠ quit lesson.
	 *
	 * Icons are squircle tiles drawn by AppIcon (vector glyphs for the known apps,
	 * the config emoji on a kind-coloured tile otherwise), grow a little on hover
	 * and show their name. Past the separator, as on a real Mac, sit the minimized
	 * windows and the Trash.
	 */
	let {
		apps,
		dockAppIds,
		runningAppIds = [],
		minimizedAppIds = [],
		highlightAppId = null,
		disabled = false,
		onOpen
	} = $props<{
		apps: MacSimApp[];
		dockAppIds: string[];
		runningAppIds?: string[];
		/** Apps whose window is minimized: each waits as a small window next to the Trash. */
		minimizedAppIds?: string[];
		highlightAppId?: string | null;
		disabled?: boolean;
		onOpen: (appId: string) => void;
	}>();

	const dockApps = $derived(
		dockAppIds
			.map((id: string) => apps.find((a: MacSimApp) => a.id === id))
			.filter((a: MacSimApp | undefined): a is MacSimApp => Boolean(a))
	);

	const TILE: Record<string, string> = {
		finder: 'bg-gradient-to-b from-[#4fb2ff] to-[#1a73e8]',
		settings: 'bg-gradient-to-b from-[#8e8e93] to-[#5c5c61]',
		browser: 'bg-gradient-to-b from-[#56c0ff] to-[#1877f2]',
		notes: 'bg-gradient-to-b from-[#fff4a3] to-[#f6d35c]',
		placeholder: 'bg-gradient-to-b from-white to-neutral-200'
	};

	const minimizedApps = $derived(apps.filter((a: MacSimApp) => minimizedAppIds.includes(a.id)));

	let trashNotice = $state('');

	function open(appId: string) {
		trashNotice = '';
		onOpen(appId);
	}

	// Icons grow from their base and stay under the pointer: an icon that jumps
	// away on hover is hard to hit with an unsteady hand.
	const magnify =
		'origin-bottom transition-transform duration-150 hover:scale-[1.3] focus-visible:ring-4 focus-visible:ring-[#0a60ff] focus-visible:outline-none disabled:cursor-not-allowed motion-reduce:transition-none motion-reduce:hover:scale-100';
	const tooltip =
		'pointer-events-none absolute bottom-full z-10 mb-5 rounded-[6px] bg-[#f6f6f6] px-2.5 py-1 text-[13px] whitespace-nowrap text-neutral-900 opacity-0 shadow-[0_0_0_0.5px_rgba(0,0,0,0.3),0_4px_12px_rgba(0,0,0,0.3)] after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-[5px] after:border-transparent after:border-t-[#f6f6f6] group-focus-within:opacity-100 group-hover:opacity-100';
</script>

<div
	class="absolute inset-x-0 bottom-1.5 flex flex-col items-center gap-1"
	role="toolbar"
	aria-label={localize('Dock, γραμμή εφαρμογών', 'Dock, app bar')}
>
	{#if trashNotice}
		<p
			class="rounded-[8px] bg-neutral-900/90 px-3 py-2 text-sm text-white"
			role="status"
			aria-live="polite"
		>
			{trashNotice}
		</p>
	{/if}
	<div
		class="flex items-end gap-1.5 rounded-[18px] border border-white/35 bg-white/30 px-2 pt-2 pb-1 shadow-[0_0_0_0.5px_rgba(0,0,0,0.25),0_10px_30px_rgba(0,0,0,0.3)] backdrop-blur-2xl"
		data-mac-dock
	>
		{#each dockApps as app (app.id)}
			{@const running = runningAppIds.includes(app.id)}
			<div class="group relative flex flex-col items-center">
				<!-- Name tooltip, like the Dock shows on hover -->
				<span class={tooltip} aria-hidden="true">
					{app.label}
				</span>
				<button
					type="button"
					data-guide={`dock-${app.id}`}
					{disabled}
					aria-label={running ? `${app.label} (${localize('ανοιχτό', 'open')})` : app.label}
					class={cn(
						'flex rounded-[12px] shadow-md',
						magnify,
						highlightAppId === app.id &&
							'ring-4 ring-[#0a60ff] ring-offset-2 ring-offset-transparent motion-safe:animate-pulse'
					)}
					onclick={() => open(app.id)}
				>
					<AppIcon
						id={app.id}
						kind={app.kind}
						emoji={app.icon}
						platform="mac"
						fallbackClass={TILE[app.kind ?? 'placeholder'] ?? TILE.placeholder}
						class="h-12 w-12 rounded-[12px] text-2xl ring-1 ring-black/10 ring-inset"
					/>
				</button>
				<span
					class={cn(
						'mt-1 h-1 w-1 rounded-full transition',
						running ? 'bg-neutral-800' : 'bg-transparent'
					)}
					aria-hidden="true"
				></span>
			</div>
		{/each}

		<div class="mx-1 mb-1 h-11 w-px self-center bg-white/45" aria-hidden="true"></div>

		{#each minimizedApps as app (app.id)}
			<div class="group relative flex flex-col items-center">
				<span class={tooltip} aria-hidden="true">{app.label}</span>
				<button
					type="button"
					{disabled}
					aria-label={`${localize('Επαναφορά παραθύρου:', 'Restore window:')} ${app.label}`}
					class={cn('relative flex h-12 w-14 items-center rounded-[6px]', magnify)}
					onclick={() => open(app.id)}
				>
					<span
						class="flex h-9 w-full flex-col overflow-hidden rounded-[5px] bg-white shadow-md ring-1 ring-black/20"
						aria-hidden="true"
					>
						<span class="flex h-2.5 items-center gap-0.5 bg-[#e4e4e7] px-1">
							<span class="h-1 w-1 rounded-full bg-[#ff5f57]"></span>
							<span class="h-1 w-1 rounded-full bg-[#febc2e]"></span>
							<span class="h-1 w-1 rounded-full bg-[#28c840]"></span>
						</span>
					</span>
					<AppIcon
						id={app.id}
						kind={app.kind}
						emoji={app.icon}
						platform="mac"
						fallbackClass={TILE[app.kind ?? 'placeholder'] ?? TILE.placeholder}
						class="absolute right-0 bottom-0 h-6 w-6 rounded-[6px] text-xs shadow"
					/>
				</button>
				<span class="mt-1 h-1 w-1" aria-hidden="true"></span>
			</div>
		{/each}

		<div class="group relative flex flex-col items-center">
			<span class={tooltip} aria-hidden="true">{localize('Κάδος', 'Trash')}</span>
			<button
				type="button"
				{disabled}
				aria-label={localize('Κάδος', 'Trash')}
				class={cn('flex rounded-[12px]', magnify)}
				onclick={() =>
					(trashNotice = localize(
						'Ο Κάδος είναι άδειος. Εδώ πάνε τα αρχεία που σβήνεις, μέχρι να τον αδειάσεις.',
						'The Trash is empty. Deleted files go here until you empty it.'
					))}
			>
				<AppIcon id="trash" emoji="🗑️" platform="mac" class="h-12 w-12 rounded-[12px]" />
			</button>
			<span class="mt-1 h-1 w-1" aria-hidden="true"></span>
		</div>
	</div>
</div>
