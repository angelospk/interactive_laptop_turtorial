<script lang="ts">
	import Minus from '@lucide/svelte/icons/minus';
	import MousePointer2 from '@lucide/svelte/icons/mouse-pointer-2';
	import Square from '@lucide/svelte/icons/square';
	import X from '@lucide/svelte/icons/x';
	import LessonSteps from './LessonSteps.svelte';
	import { moduleIcon } from '$lib/config/moduleIcons';
	import { getSimulationPlatform } from '$lib/config/moduleOrganization';
	import * as m from '$lib/paraglide/messages.js';

	// The practice screen, with the lesson that comes next open on it. Its chrome
	// follows the module's simulated platform, so an Android learner does not meet
	// a Windows desktop here (the lesson itself uses the same platform).
	let {
		moduleId,
		moduleTitle,
		label,
		title,
		done,
		total
	}: {
		moduleId: string;
		moduleTitle: string;
		/** What `title` is: "Επόμενο μάθημα". */
		label: string;
		title: string;
		done?: number;
		total?: number;
	} = $props();

	const Icon = $derived(moduleIcon(moduleId));
	const platform = $derived(getSimulationPlatform(moduleId));
	const variant = $derived(
		platform === 'android' || platform === 'iphone'
			? 'phone'
			: platform === 'mac'
				? 'mac'
				: 'windows'
	);
	// Neighbours on the taskbar/dock: the subjects of other modules.
	const TASKBAR = ['module4', 'module5', 'module6', 'word'].map((id) => ({
		id,
		icon: moduleIcon(id)
	}));
</script>

<div class="screen min-w-0 wrap-anywhere" data-device={variant}>
	<div class="wallpaper">
		<div class="window">
			<div class="title-bar">
				{#if variant === 'mac'}
					<span class="traffic-lights" aria-hidden="true">
						<span class="dot red"></span>
						<span class="dot yellow"></span>
						<span class="dot green"></span>
					</span>
				{/if}
				<Icon class="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
				<span class="min-w-0 wrap-anywhere">{moduleTitle}</span>
				{#if variant === 'windows'}
					<span class="ms-auto hidden shrink-0 items-center gap-3 sm:flex" aria-hidden="true">
						<Minus class="h-3.5 w-3.5" strokeWidth={1.5} />
						<Square class="h-3 w-3" strokeWidth={1.5} />
						<X class="h-4 w-4" strokeWidth={1.5} />
					</span>
				{:else if variant === 'phone'}
					<span class="ms-auto shrink-0 text-base font-medium text-muted-foreground">
						{platform === 'android' ? 'Android' : 'iPhone'}
					</span>
				{/if}
			</div>
			<div class="p-4 sm:p-5">
				<p class="text-base text-muted-foreground">{label}</p>
				<p class="mt-1 text-xl leading-7 font-semibold text-foreground">{title}</p>
				{#if total}
					<div class="mt-4">
						<LessonSteps done={done ?? 0} {total} />
						<p class="mt-2 text-base text-muted-foreground tabular-nums">
							{m.lessons_done_of({ done: String(done ?? 0), total: String(total) })}
						</p>
					</div>
				{/if}
			</div>
			{#if variant !== 'phone'}
				<MousePointer2 class="pointer" strokeWidth={1.5} aria-hidden="true" />
			{/if}
		</div>
		{#if variant === 'windows'}
			<div class="taskbar" aria-hidden="true">
				<svg viewBox="0 0 16 16" class="h-4 w-4" fill="var(--brand)">
					<path d="M0 0h7.5v7.5H0zM8.5 0H16v7.5H8.5zM0 8.5h7.5V16H0zM8.5 8.5H16V16H8.5z" />
				</svg>
				{#each TASKBAR as app (app.id)}
					<app.icon class="h-4 w-4 text-foreground/70" strokeWidth={1.75} />
				{/each}
			</div>
		{:else if variant === 'mac'}
			<div class="dock" aria-hidden="true">
				{#each TASKBAR as app (app.id)}
					<app.icon class="h-4 w-4 text-foreground/80" strokeWidth={1.75} />
				{/each}
			</div>
		{:else}
			<div class="home-indicator" aria-hidden="true"></div>
		{/if}
	</div>
</div>

<style>
	.screen {
		padding: 0.5rem;
		border-radius: 1rem;
		background: var(--foreground);
		box-shadow:
			inset 0 1px 0 oklch(1 0 0 / 0.16),
			0 12px 28px -8px oklch(0.25 0.02 260 / 0.28);
	}

	.wallpaper {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		min-block-size: 17rem;
		padding-block-start: 1.5rem;
		overflow: hidden;
		border-radius: 0.5rem;
		background: var(--brand);
	}

	.window {
		position: relative;
		inline-size: min(100% - 2rem, 26rem);
		margin: auto;
		border-radius: 0.5rem;
		background: var(--card);
		box-shadow: 0 10px 28px rgb(6 20 56 / 0.4);
	}

	.title-bar {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-block-size: 2.25rem;
		padding-inline: 0.75rem;
		border-start-start-radius: 0.5rem;
		border-start-end-radius: 0.5rem;
		border-block-end: 1px solid var(--hairline);
		background: var(--desk);
		font-size: 1rem;
		padding-block: 0.5rem;
		color: var(--foreground);
	}

	.window :global(.pointer) {
		position: absolute;
		inset-block-end: -0.75rem;
		inset-inline-end: 2.5rem;
		inline-size: 1.75rem;
		block-size: 1.75rem;
		fill: #fff;
		color: oklch(0.2 0.02 260);
		filter: drop-shadow(0 2px 2px rgb(6 20 56 / 0.35));
	}

	.taskbar {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 1rem;
		min-block-size: 2.25rem;
		background: var(--desk);
	}

	.traffic-lights {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.dot {
		inline-size: 0.65rem;
		block-size: 0.65rem;
		border-radius: 999px;
	}
	.dot.red {
		background: #ff5f57;
	}
	.dot.yellow {
		background: #febc2e;
	}
	.dot.green {
		background: #28c840;
	}

	/* Mac Dock and window. */
	.screen[data-device='mac'] .window {
		border-radius: 0.75rem;
	}
	.screen[data-device='mac'] .title-bar {
		border-start-start-radius: 0.75rem;
		border-start-end-radius: 0.75rem;
	}
	.dock {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.9rem;
		inline-size: fit-content;
		block-size: 2.5rem;
		margin-inline: auto;
		padding-inline: 1rem;
		border-radius: 0.9rem;
		background: var(--desk);
	}

	/* Phone: a rounded device frame, no desktop pointer or taskbar. */
	.screen[data-device='phone'] {
		padding: 0.6rem;
		border-radius: 2rem;
	}
	.screen[data-device='phone'] .wallpaper {
		min-block-size: 15rem;
		gap: 1rem;
		padding-block: 1rem 0.5rem;
		border-radius: 1.5rem;
	}
	.screen[data-device='phone'] .window {
		inline-size: min(100% - 1.5rem, 21rem);
		border-radius: 1.1rem;
	}
	.screen[data-device='phone'] .title-bar {
		min-block-size: 2.1rem;
		border-start-start-radius: 1.1rem;
		border-start-end-radius: 1.1rem;
		background: var(--desk);
		border-block-end-color: transparent;
	}
	.home-indicator {
		inline-size: 7rem;
		block-size: 0.3rem;
		margin: 0 auto 0.25rem;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.85);
	}
</style>
