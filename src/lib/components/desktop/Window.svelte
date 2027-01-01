<script lang="ts">
	import { Minus, Square, X, Copy } from 'lucide-svelte';
	import type { Icon as LucideIcon } from 'lucide-svelte';
	import { onDestroy, type Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import AppIcon from './AppIcon.svelte';

	/**
	 * A Windows 11 application window: 32px title bar with the app icon and
	 * name on the left, the three caption buttons on the right (minimise,
	 * maximise/restore, close — close turns red on hover, exactly like Windows),
	 * rounded corners and a soft shadow. Dragging the title bar moves it;
	 * double-clicking the title bar toggles maximise, as on a real PC.
	 * A minimised window is hidden, not destroyed: the text in Word or the open
	 * browser tabs are still there when it comes back.
	 */
	let {
		coachStep,
		title,
		appId = '',
		icon,
		isOpen = false,
		isMinimized = false,
		isMaximized = false,
		active = true,
		zIndex = 1,
		initialX = 50,
		initialY = 50,
		initialWidth = 600,
		initialHeight = 400,
		onMinimize,
		onMaximize,
		onClose,
		onFocus,
		children,
		class: className
	} = $props<{
		coachStep?: string;
		title: string;
		/** Picks the coloured program icon; `icon` is the fallback. */
		appId?: string;
		icon: typeof LucideIcon | undefined;
		isOpen: boolean;
		isMinimized: boolean;
		isMaximized: boolean;
		/** The frontmost window has a bright title; the others fade, like Windows. */
		active?: boolean;
		/** Place in the stack of open windows: the one in front has the highest. */
		zIndex?: number;
		initialX?: number;
		initialY?: number;
		initialWidth?: number;
		initialHeight?: number;
		onMinimize: () => void;
		onMaximize: () => void;
		onClose: () => void;
		onFocus?: () => void;
		children?: Snippet;
		class?: string;
	}>();

	let x = $state(initialX);
	let y = $state(initialY);
	let isDragging = $state(false);
	let frame = $state<HTMLElement>();
	let dragOffset = { x: 0, y: 0 };

	function startDrag(e: MouseEvent) {
		onFocus?.();
		if (isMaximized) return;
		isDragging = true;
		// Calculate offset relative to the window's top-left corner
		dragOffset.x = e.clientX - x;
		dragOffset.y = e.clientY - y;

		window.addEventListener('mousemove', onDrag);
		window.addEventListener('mouseup', stopDrag);
	}

	function onDrag(e: MouseEvent) {
		if (!isDragging) return;
		// Part of the title bar always stays on the desktop, above the taskbar,
		// so a window can never be dragged out of reach.
		const desktop = frame?.offsetParent;
		const maxX = desktop ? Math.max(0, desktop.clientWidth - 160) : Infinity;
		const maxY = desktop ? Math.max(0, desktop.clientHeight - 92) : Infinity;
		x = Math.min(maxX, Math.max(0, e.clientX - dragOffset.x));
		y = Math.min(maxY, Math.max(0, e.clientY - dragOffset.y));
	}

	function stopDrag() {
		isDragging = false;
		window.removeEventListener('mousemove', onDrag);
		window.removeEventListener('mouseup', stopDrag);
	}

	onDestroy(stopDrag);

	// Caption buttons: Windows 11 draws them 46×32; here they are 48×44 so an
	// unsteady hand can hit them (the project's 44px minimum target size).
	const captionButton =
		'flex h-11 w-12 items-center justify-center text-neutral-700 transition-colors hover:bg-black/[0.08] active:bg-black/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500';
</script>

<!-- Maximized stops at the taskbar (h-12 = 3rem) like the real thing: running
     to the bottom put the end of every page, and the download lesson's "Λήψη"
     button, behind it. -->
{#if isOpen}
	<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<div
		class={cn(
			'absolute flex flex-col overflow-hidden bg-white [font-family:Segoe_UI,system-ui,sans-serif] ',
			!isDragging &&
				'transition-[left,top,width,height] duration-150 ease-out motion-reduce:transition-none',
			isMaximized
				? 'rounded-none border-0 shadow-none'
				: active
					? 'rounded-lg border border-black/25 shadow-[0_18px_48px_rgba(0,0,0,0.38),0_2px_6px_rgba(0,0,0,0.2)]'
					: 'rounded-lg border border-black/15 shadow-[0_6px_18px_rgba(0,0,0,0.22)]',
			className
		)}
		style="
			left: {isMaximized ? 0 : x}px;
			top: {isMaximized ? 0 : y}px;
			width: {isMaximized ? '100%' : `min(${initialWidth}px, calc(100% - ${initialX}px))`};
			height: {isMaximized
			? 'calc(100% - 3rem)'
			: `min(${initialHeight}px, calc(100% - 3rem - ${initialY}px))`};
			z-index: {zIndex};
		"
		style:display={isMinimized ? 'none' : undefined}
		bind:this={frame}
		onclick={(e) => e.stopPropagation()}
		onmousedown={() => onFocus?.()}
		role="application"
		aria-label={title}
		data-window
		data-active={active ? 'true' : 'false'}
	>
		<!-- Title Bar -->
		<!-- simulated surface / mouse-skill drill: the mouse gesture is the lesson -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<div
			class={cn(
				'flex h-11 shrink-0 items-center justify-between border-b border-black/5 pl-3 select-none',
				isMaximized ? '' : 'cursor-move',
				active ? 'bg-[#e8eff8]' : 'bg-[#f3f3f3]'
			)}
			onmousedown={startDrag}
			ondblclick={() => onMaximize()}
			role="group"
			aria-label={localize('Γραμμή τίτλου', 'Title bar')}
			data-titlebar
			data-guide="window-title"
		>
			<div
				class={cn(
					'flex min-w-0 items-center text-sm leading-tight',
					active ? 'text-neutral-900' : 'text-neutral-600'
				)}
			>
				<AppIcon id={appId} fallback={icon} class="mr-2.5 h-5 w-5 shrink-0" />
				<span class="truncate">{title}</span>
			</div>
			<div class="flex h-full items-stretch">
				<button
					type="button"
					class={captionButton}
					data-coach={coachStep === 'minimize-app'
						? localize('Πατήστε «Ελαχιστοποίηση».', 'Press Minimize.')
						: undefined}
					data-guide="window-minimize"
					aria-label={localize('Ελαχιστοποίηση', 'Minimize')}
					title={localize('Ελαχιστοποίηση', 'Minimize')}
					onmousedown={(e) => e.stopPropagation()}
					ondblclick={(e) => e.stopPropagation()}
					onclick={(e) => {
						e.stopPropagation();
						onMinimize();
					}}
				>
					<Minus class="h-4 w-4" strokeWidth={1.6} />
				</button>
				<button
					type="button"
					class={captionButton}
					data-coach={coachStep === 'maximize-app'
						? localize('Πατήστε «Μεγιστοποίηση».', 'Press Maximize.')
						: undefined}
					data-guide="window-maximize"
					aria-label={isMaximized
						? localize('Επαναφορά μεγέθους', 'Restore')
						: localize('Μεγιστοποίηση', 'Maximize')}
					title={isMaximized
						? localize('Επαναφορά μεγέθους', 'Restore')
						: localize('Μεγιστοποίηση', 'Maximize')}
					onmousedown={(e) => e.stopPropagation()}
					ondblclick={(e) => e.stopPropagation()}
					onclick={(e) => {
						e.stopPropagation();
						onMaximize();
					}}
				>
					{#if isMaximized}
						<Copy class="h-3.5 w-3.5 -scale-x-100" strokeWidth={1.6} />
					{:else}
						<Square class="h-3.5 w-3.5" strokeWidth={1.6} />
					{/if}
				</button>
				<button
					type="button"
					class={cn(captionButton, 'hover:bg-[#c42b1c] hover:text-white active:bg-[#a52317]')}
					data-coach={coachStep === 'close-app'
						? localize('Πατήστε «Κλείσιμο».', 'Press Close.')
						: undefined}
					data-guide="window-close"
					aria-label={localize('Κλείσιμο παραθύρου', 'Close window')}
					title={localize('Κλείσιμο', 'Close')}
					onmousedown={(e) => e.stopPropagation()}
					ondblclick={(e) => e.stopPropagation()}
					onclick={(e) => {
						e.stopPropagation();
						onClose();
					}}
				>
					<X class="h-4 w-4" strokeWidth={1.6} />
				</button>
			</div>
		</div>

		<!-- Content -->
		<div class="relative flex-1 overflow-hidden bg-white">
			{@render children?.()}
		</div>
	</div>
{/if}
