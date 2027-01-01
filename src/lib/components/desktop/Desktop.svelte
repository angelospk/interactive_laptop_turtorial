<script lang="ts">
	import { cn } from '$lib/utils';
	import { setContext, type Snippet } from 'svelte';
	import { osState } from '$lib/osState.svelte';
	import { localize } from '$lib/i18n/ui';
	import Wallpaper from './Wallpaper.svelte';

	/**
	 * The Windows 11 screen: wallpaper, the windows/menus the lesson places inside,
	 * and two full-screen tints driven by the shared machine state — a dim layer
	 * for the brightness slider and a warm layer for night light — so a toggle in
	 * Quick Settings visibly changes the screen the learner is looking at.
	 *
	 * The colours of the Windows chrome (taskbar, Start, flyouts) are the `--win-*`
	 * variables below: light like a new PC, dark with the dark theme or Settings' dark mode.
	 */
	let {
		children,
		backgroundUrl,
		theme = 'bloom',
		onBackgroundClick,
		menuItems = [],
		class: className
	} = $props<{
		children?: Snippet;
		/** Optional photo; without it the drawn wallpaper is used. */
		backgroundUrl?: string;
		theme?: 'bloom' | 'dark' | 'sunset';
		/** A click on the bare wallpaper (windows/menus stop propagation) — closes menus, like Windows. */
		onBackgroundClick?: () => void;
		/** Right-click on the bare wallpaper opens this menu instead of the real browser's. */
		menuItems?: { label: string; checked?: boolean; onSelect: () => void }[];
		class?: string;
	}>();

	// Task View draws the same wallpaper behind its thumbnails.
	setContext('desktop-theme', () => theme);

	// Brightness 100 → no dimming; 0 → still readable (never fully black).
	const dim = $derived(Math.min(0.75, (100 - osState.brightness) / 100));

	let menu = $state<{ x: number; y: number } | null>(null);
	const MENU_WIDTH = 256;

	function openMenu(e: MouseEvent & { currentTarget: HTMLElement }) {
		// Windows, the taskbar and the flyouts have their own right-click behaviour.
		if (!menuItems.length || e.defaultPrevented) return;
		if ((e.target as Element).closest('[data-window], [data-taskbar], [role="dialog"], input'))
			return;
		e.preventDefault();
		onBackgroundClick?.();
		const box = e.currentTarget.getBoundingClientRect();
		const height = menuItems.length * 44 + 10;
		menu = {
			x: Math.max(4, Math.min(e.clientX - box.left, box.width - MENU_WIDTH - 12)),
			y: Math.max(4, Math.min(e.clientY - box.top, box.height - height - 60))
		};
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape') menu = null;
	}}
	onpointerdown={(e) => {
		if (menu && !(e.target as Element).closest('[data-desktop-menu]')) menu = null;
	}}
/>

<!-- the wallpaper is a click-outside surface, not a control; menus have their own close paths -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	class={cn(
		'relative h-full min-h-[22rem] w-full overflow-hidden rounded-lg border-4 border-slate-800 shadow-2xl select-none',
		'bg-cover bg-center [font-family:Segoe_UI,system-ui,sans-serif]',
		theme === 'dark' ? 'bg-[#111827]' : theme === 'sunset' ? 'bg-[#6b3b69]' : 'bg-[#0b3b8c]',
		className
	)}
	style={backgroundUrl ? `background-image: url('${backgroundUrl}')` : ''}
	onclick={() => onBackgroundClick?.()}
	oncontextmenu={openMenu}
	data-desktop
	data-chrome={theme === 'dark' || osState.darkMode ? 'dark' : 'light'}
>
	{#if !backgroundUrl}
		<Wallpaper {theme} />
	{/if}

	{@render children?.()}

	{#if menu}
		<div
			role="menu"
			tabindex="-1"
			aria-label={localize('Μενού επιφάνειας εργασίας', 'Desktop menu')}
			data-desktop-menu
			{@attach (node) => node.querySelector('button')?.focus({ preventScroll: true })}
			class="absolute z-40 rounded-lg border border-(--win-line) bg-(--win-flyout) p-1 text-[0.9375rem] text-(--win-text) shadow-xl"
			style:left="{menu.x}px"
			style:top="{menu.y}px"
			style:width="{MENU_WIDTH}px"
		>
			{#each menuItems as item (item.label)}
				<button
					type="button"
					role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
					aria-checked={item.checked}
					class="flex min-h-11 w-full items-center gap-2 rounded px-3 text-left hover:bg-(--win-hover) focus-visible:ring-2 focus-visible:ring-(--win-accent) focus-visible:outline-none"
					onclick={(e) => {
						e.stopPropagation();
						menu = null;
						item.onSelect();
					}}
				>
					<span class="w-4 shrink-0" aria-hidden="true">{item.checked ? '•' : ''}</span>
					{item.label}
				</button>
			{/each}
		</div>
	{/if}

	<!-- Machine-state tints: above the windows, below nothing clickable. -->
	{#if osState.nightLight}
		<div
			class="pointer-events-none absolute inset-0 z-[60] bg-amber-400/25 mix-blend-multiply"
			data-night-light
			aria-hidden="true"
		></div>
	{/if}
	{#if dim > 0}
		<div
			class="pointer-events-none absolute inset-0 z-[60] bg-black"
			style:opacity={dim}
			data-brightness-dim
			aria-hidden="true"
		></div>
	{/if}
</div>

<style>
	[data-desktop] {
		--win-bar: rgb(238 243 249 / 0.92);
		--win-flyout: rgb(243 246 250 / 0.97);
		--win-field: #ffffff;
		--win-text: #1b1b1b;
		--win-text-2: #56595e;
		--win-line: rgb(0 0 0 / 0.12);
		--win-hover: rgb(0 0 0 / 0.06);
		--win-press: rgb(0 0 0 / 0.14);
		--win-track: #8a8f96;
		--win-thumb: #ffffff;
		--win-line-strong: rgb(0 0 0 / 0.3);
		--win-accent: #0067c0;
		--win-accent-2: #00579f;
		--win-on-accent: #ffffff;
		--win-error: #b3261e;
		--win-good: #0f7b3f;
	}
	[data-desktop][data-chrome='dark'] {
		--win-bar: rgb(32 32 32 / 0.88);
		--win-flyout: rgb(43 43 43 / 0.97);
		--win-field: #323232;
		--win-text: #ffffff;
		--win-text-2: #c5cad1;
		--win-line: rgb(255 255 255 / 0.12);
		--win-hover: rgb(255 255 255 / 0.1);
		--win-press: rgb(255 255 255 / 0.2);
		--win-track: #9aa0a8;
		--win-thumb: #454545;
		--win-line-strong: rgb(255 255 255 / 0.25);
		--win-accent: #4cc2ff;
		--win-accent-2: #6dd0ff;
		--win-on-accent: #0f172a;
		--win-error: #ffb4ab;
		--win-good: #6ee7a8;
	}
</style>
