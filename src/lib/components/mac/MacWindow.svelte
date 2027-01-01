<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import { getMacShell, publishMacWindow } from './macShell.svelte';
	import { TEXT_SCALE } from './macState.svelte';

	/**
	 * A single macOS window with the three "traffic light" controls. Close (red)
	 * only closes the WINDOW — quitting is a separate action owned by the menu bar
	 * / ⌘Q, which is the whole teaching point of the Mac track (CURRICULUM_PLAN §5).
	 * The green button zooms: the window fills the space between the menu bar and
	 * the Dock, and shrinks back on the next click.
	 *
	 * The dots are drawn at macOS size (14px) but each button's hit area is 36×44px,
	 * so an unsteady hand still lands on the right one.
	 */
	let {
		coachClose,
		coachMinimize,
		title,
		zoomed = false,
		sidebarClass,
		compact = false,
		onClose,
		onMinimize,
		onZoom,
		children,
		class: className
	} = $props<{
		coachClose?: boolean;
		coachMinimize?: boolean;
		title: string;
		zoomed?: boolean;
		/** Width class of the app's sidebar: its colour then runs up behind the traffic lights. */
		sidebarClass?: string;
		/** A small fixed-width window (Calculator) instead of one that fills the desktop. */
		compact?: boolean;
		onClose: () => void;
		onMinimize: () => void;
		onZoom: () => void;
		children?: Snippet;
		class?: string;
	}>();

	// The menu bar's «Κλείσιμο παραθύρου», «Ελαχιστοποίηση» and «Ζουμ» press these same buttons.
	publishMacWindow({
		close: () => onClose(),
		minimize: () => onMinimize(),
		zoom: () => onZoom()
	});

	// Accessibility → text size enlarges what is inside the window.
	const shell = getMacShell();
	// Copied, not read through the prop: the host's value is gone by the time a closing
	// window takes its commands back.
	$effect(() => {
		if (shell) shell.zoomed = zoomed;
	});
	const scale = $derived(TEXT_SCALE[shell?.machine?.textSize ?? 'medium']);

	// One window frame serves every app, so each app that comes in starts from its top.
	const startAtTop = (node: HTMLElement) => {
		if (title) node.scrollTop = 0;
	};

	const light =
		'flex h-11 w-9 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a60ff]';
	const dot =
		'flex h-3.5 w-3.5 items-center justify-center rounded-full ring-1 ring-black/15 ring-inset transition group-hover:brightness-95 text-[9px] leading-none font-bold text-black/60';
</script>

<div
	class={cn(
		'mac-window @container absolute flex flex-col overflow-hidden rounded-[11px] bg-white shadow-[0_0_0_0.5px_rgba(0,0,0,0.35),0_22px_60px_rgba(0,0,0,0.45)] transition-[inset] duration-150 motion-reduce:transition-none',
		zoomed
			? 'inset-x-0 top-11 bottom-[5.25rem]'
			: compact
				? 'top-12 bottom-24 left-1/2 w-64 -translate-x-1/2'
				: 'inset-x-2 top-12 bottom-24 sm:inset-x-12',
		className
	)}
	role="group"
	aria-label={title}
	data-mac-window
	data-zoomed={zoomed ? 'true' : 'false'}
>
	<!-- Title bar with traffic lights. Double-click zooms, as on a Mac; the green button is the keyboard path. -->
	<div
		class="relative flex h-11 shrink-0 items-center bg-[#f6f6f6] pr-4 pl-1.5"
		ondblclick={onZoom}
		role="group"
		aria-label={localize('Γραμμή τίτλου', 'Title bar')}
	>
		{#if sidebarClass}
			<!-- Scaled and measured like the content below, so the two always line up. A narrow
			     window has no side column: the app puts it on top. -->
			<div class="@container absolute inset-0" style:zoom={scale} aria-hidden="true">
				<div class="hidden @lg:contents">
					<div
						class={cn(
							'absolute inset-y-0 left-0 border-r border-black/10 bg-[#ebebee]',
							sidebarClass
						)}
					></div>
				</div>
			</div>
		{/if}
		<!-- Hovering any light shows the sign of all three, as on a Mac. -->
		<div class="group relative flex items-center">
			<button
				type="button"
				data-coach={coachClose
					? localize('Πατήστε το κόκκινο κουμπί.', 'Click the red button.')
					: undefined}
				data-guide="mac-close"
				aria-label={localize('Κλείσιμο παραθύρου', 'Close window')}
				title={localize(
					'Κλείσιμο παραθύρου (το πρόγραμμα μένει ανοιχτό)',
					'Close window (the app stays open)'
				)}
				class={light}
				onclick={(e) => {
					e.stopPropagation();
					onClose();
				}}
				ondblclick={(e) => e.stopPropagation()}
			>
				<span class={cn(dot, 'bg-[#ff5f57]')}>
					<span
						class="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
						aria-hidden="true">✕</span
					>
				</span>
			</button>
			<button
				type="button"
				data-coach={coachMinimize
					? localize('Ελαχιστοποιήστε με το κίτρινο κουμπί.', 'Minimize with the yellow button.')
					: undefined}
				data-guide="mac-minimize"
				aria-label={localize('Ελαχιστοποίηση παραθύρου', 'Minimize window')}
				title={localize(
					'Ελαχιστοποίηση (το παράθυρο κρύβεται στο Dock)',
					'Minimize (the window hides in the Dock)'
				)}
				class={light}
				onclick={(e) => {
					e.stopPropagation();
					onMinimize();
				}}
				ondblclick={(e) => e.stopPropagation()}
			>
				<span class={cn(dot, 'bg-[#febc2e]')}>
					<span
						class="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
						aria-hidden="true">–</span
					>
				</span>
			</button>
			<button
				type="button"
				data-guide="mac-zoom"
				aria-label={zoomed
					? localize('Επαναφορά μεγέθους παραθύρου', 'Restore window size')
					: localize('Μεγιστοποίηση παραθύρου', 'Maximize window')}
				title={zoomed
					? localize('Επαναφορά μεγέθους', 'Restore size')
					: localize('Μεγιστοποίηση', 'Maximize')}
				class={light}
				onclick={(e) => {
					e.stopPropagation();
					onZoom();
				}}
				ondblclick={(e) => e.stopPropagation()}
			>
				<span class={cn(dot, 'bg-[#28c840]')}>
					<span
						class="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
						aria-hidden="true">{zoomed ? '−' : '+'}</span
					>
				</span>
			</button>
		</div>
		<div
			class="relative flex min-w-0 flex-1 items-center justify-center text-[13px] font-semibold text-neutral-700"
		>
			<span class="truncate">{title}</span>
		</div>
		{#if !compact}<div class="w-[6.75rem] shrink-0 @max-sm:hidden" aria-hidden="true"></div>{/if}
	</div>

	<!-- Content -->
	<div class="relative flex-1 overflow-auto bg-white" style:zoom={scale} {@attach startAtTop}>
		{@render children?.()}
	</div>
</div>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.mac-window {
			animation: mac-window-in 140ms ease-out;
		}
	}
	@keyframes mac-window-in {
		from {
			opacity: 0;
		}
	}
</style>
