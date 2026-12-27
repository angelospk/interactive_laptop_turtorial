<script lang="ts">
	import Minus from '@lucide/svelte/icons/minus';
	import MousePointer2 from '@lucide/svelte/icons/mouse-pointer-2';
	import Square from '@lucide/svelte/icons/square';
	import X from '@lucide/svelte/icons/x';
	import LessonSteps from './LessonSteps.svelte';
	import { moduleIcon } from '$lib/config/moduleIcons';
	import * as m from '$lib/paraglide/messages.js';

	// The practice computer, with the lesson that comes next open on it. The blue
	// field with the light flower is the wallpaper of the simulated desktop
	// (desktop/Desktop.svelte), so the learner meets the same screen in a lesson.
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
	// Neighbours on the taskbar: the subjects of other modules.
	const TASKBAR = ['module4', 'module5', 'module6', 'word'].map((id) => ({
		id,
		icon: moduleIcon(id)
	}));
</script>

<div class="screen">
	<div class="wallpaper">
		<div class="window">
			<div class="title-bar">
				<Icon class="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
				<span class="truncate">{moduleTitle}</span>
				<span class="ms-auto flex shrink-0 items-center gap-3" aria-hidden="true">
					<Minus class="h-3.5 w-3.5" strokeWidth={1.5} />
					<Square class="h-3 w-3" strokeWidth={1.5} />
					<X class="h-4 w-4" strokeWidth={1.5} />
				</span>
			</div>
			<div class="p-4 sm:p-5">
				<p class="text-sm text-muted-foreground">{label}</p>
				<p class="mt-1 text-xl leading-7 font-semibold text-foreground">{title}</p>
				{#if total}
					<div class="mt-4">
						<LessonSteps done={done ?? 0} {total} />
						<p class="mt-2 text-sm text-muted-foreground tabular-nums">
							{m.lessons_done_of({ done: String(done ?? 0), total: String(total) })}
						</p>
					</div>
				{/if}
			</div>
			<MousePointer2 class="pointer" strokeWidth={1.5} aria-hidden="true" />
		</div>
		<div class="taskbar" aria-hidden="true">
			<svg viewBox="0 0 16 16" class="h-4 w-4" fill="var(--brand)">
				<path d="M0 0h7.5v7.5H0zM8.5 0H16v7.5H8.5zM0 8.5h7.5V16H0zM8.5 8.5H16V16H8.5z" />
			</svg>
			{#each TASKBAR as app (app.id)}
				<app.icon class="h-4 w-4 text-foreground/70" strokeWidth={1.75} />
			{/each}
		</div>
	</div>
</div>

<style>
	.screen {
		padding: 0.5rem;
		border-radius: 1rem;
		background: oklch(0.24 0.012 260);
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
		background:
			radial-gradient(
				ellipse 55% 45% at 50% 78%,
				rgb(132 196 255 / 0.95) 0%,
				rgb(84 146 235 / 0.55) 35%,
				transparent 70%
			),
			radial-gradient(ellipse 40% 35% at 64% 84%, rgb(173 216 255 / 0.6) 0%, transparent 65%),
			linear-gradient(180deg, #0a2a6b 0%, #0c3f9b 45%, #0f55c4 100%);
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
		block-size: 2.25rem;
		padding-inline: 0.75rem;
		border-start-start-radius: 0.5rem;
		border-start-end-radius: 0.5rem;
		border-block-end: 1px solid var(--hairline);
		background: var(--desk);
		font-size: 0.875rem;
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
		block-size: 2.25rem;
		background: rgb(243 246 251 / 0.94);
	}
</style>
