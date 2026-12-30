<script lang="ts">
	import { untrack } from 'svelte';
	import { localProgress } from '$lib/localProgress.svelte';
	import { localize } from '$lib/i18n/ui';
	import type { TargetAttribute } from '$lib/guides/target';
	import type { GuideEvent } from '$lib/guides/types';
	import type { Clip } from '$lib/guides/script';
	import { loadGuideClips } from '$lib/guides/clipLoader';
	import { createGuideAudio } from '$lib/guides/audio';
	import {
		startWizard,
		report as machineReport,
		lineEnded,
		closeWizard,
		type WizardState
	} from '$lib/wizard/machine';
	import { placeBubble, type Box } from '$lib/wizard/placeBubble';
	import type { WizardStep } from '$lib/wizard/types';
	import GuideSpotlight from './GuideSpotlight.svelte';

	let {
		container,
		steps,
		attribute = 'data-wizard-target',
		lessonId = null,
		open = $bindable(false)
	}: {
		container: HTMLElement | undefined;
		steps: readonly WizardStep[];
		attribute?: TargetAttribute;
		lessonId?: string | null;
		open?: boolean;
	} = $props();

	function readMuted(): boolean {
		try {
			return typeof localStorage !== 'undefined' && localStorage.getItem('guide-muted') === '1';
		} catch {
			return false;
		}
	}

	const audio = createGuideAudio({ muted: readMuted() });

	let wizState = $state.raw<WizardState | null>(null);
	let clips = $state.raw<Map<string, Clip> | null>(null);
	let box = $state<Box | null>(null);
	let bubbleEl = $state<HTMLElement | null>(null);
	let containerSize = $state({ width: 0, height: 0 });
	let bubbleSize = $state({ width: 0, height: 0 });

	const clipsPromise = loadGuideClips('common').catch(() => null);

	$effect(() => {
		let alive = true;
		void clipsPromise.then((loaded) => {
			if (alive) clips = loaded;
		});
		return () => {
			alive = false;
		};
	});

	let active = $derived(open && wizState !== null && wizState.phase !== 'closed');
	let currentStep = $derived(active && wizState ? wizState.steps[wizState.index] : null);
	let target = $derived(active && currentStep ? currentStep.target : null);
	let shownClip = $derived(active && wizState ? wizState.clip : null);
	let caption = $derived(shownClip ? (clips?.get(shownClip)?.caption ?? '') : '');
	let bubbleText = $derived(
		!active || !wizState
			? ''
			: wizState.phase === 'step' && currentStep?.text
				? currentStep.text
				: caption
	);
	let placement = $derived.by(() => {
		if (!box || containerSize.width === 0 || bubbleSize.width === 0) return null;
		return placeBubble(box, containerSize, bubbleSize);
	});

	// Opens by itself once, only for a brand-new learner who has not done this lesson.
	let decided = false;
	$effect(() => {
		if (decided || !lessonId || !localProgress.hydrated) return;
		decided = true;
		if (localProgress.skillLevel === 'new' && !localProgress.progress[lessonId]?.completed)
			open = true;
	});

	let saySeq = 0;

	function stopAudio() {
		saySeq++;
		audio.stop();
	}

	function say(id: string, onEnd: () => void) {
		const seq = ++saySeq;
		const ready = clips?.get(id)?.caption;
		if (ready !== undefined) {
			audio.play(id, ready, onEnd);
			return;
		}
		void clipsPromise.then((loaded) => {
			if (seq !== saySeq) return;
			const caption = loaded?.get(id)?.caption;
			if (caption === undefined) {
				onEnd();
				return;
			}
			audio.play(id, caption, onEnd);
		});
	}

	function transition(next: WizardState) {
		const prev = wizState;
		if (next === prev) return;
		wizState = next;
		if (next.phase === 'closed') {
			stopAudio();
			open = false;
			return;
		}
		const step = next.steps[next.index];
		// A step with its own words plays no clip: screen and voice never disagree.
		if (next.phase === 'step' && step?.text) {
			stopAudio();
			return;
		}
		if (!next.clip) {
			stopAudio();
			return;
		}
		say(next.clip, () => {
			if (wizState !== next) return;
			transition(lineEnded(next));
		});
	}

	export function report(event: GuideEvent): void {
		if (!wizState || wizState.phase === 'closed') return;
		transition(machineReport(wizState, event));
	}

	function close() {
		if (wizState) transition(closeWizard(wizState));
		else open = false;
	}

	let wasOpen = false;
	$effect(() => {
		if (open) {
			if (!wasOpen) {
				wasOpen = true;
				audio.setMuted(readMuted());
				box = null;
				untrack(() => transition(startWizard(steps)));
			}
		} else if (wasOpen) {
			wasOpen = false;
			stopAudio();
			box = null;
			wizState = null;
		}
	});

	function handleBox(next: Box | null) {
		box = next;
	}

	function measure() {
		const c = container?.getBoundingClientRect();
		const cw = c?.width ?? 0;
		const ch = c?.height ?? 0;
		if (containerSize.width !== cw || containerSize.height !== ch)
			containerSize = { width: cw, height: ch };
		const b = bubbleEl?.getBoundingClientRect();
		const bw = b?.width ?? 0;
		const bh = b?.height ?? 0;
		if (bubbleSize.width !== bw || bubbleSize.height !== bh) bubbleSize = { width: bw, height: bh };
	}

	$effect(() => {
		if (!active) return;
		void bubbleText;
		void box;
		void container;
		void bubbleEl;
		untrack(measure);
		const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
		if (observer) {
			if (container) observer.observe(container);
			if (bubbleEl) observer.observe(bubbleEl);
		}
		window.addEventListener('resize', measure);
		return () => {
			observer?.disconnect();
			window.removeEventListener('resize', measure);
		};
	});

	$effect(() => () => {
		stopAudio();
	});
</script>

{#if active && wizState && currentStep}
	<GuideSpotlight {container} {target} {attribute} dim={false} onBox={handleBox} />
	<div
		bind:this={bubbleEl}
		class="pointer-events-none absolute z-40 max-w-[20rem] rounded-[14px] border-2 border-brand bg-card px-4 py-3 text-lg text-foreground shadow-md {!placement
			? 'bottom-4 left-1/2 -translate-x-1/2'
			: ''}"
		style:top={placement ? `${placement.top}px` : undefined}
		style:left={placement ? `${placement.left}px` : undefined}
		data-testid="wizard-bubble"
	>
		{#if placement}
			<span
				class="wizard-arrow"
				class:arrow-below={placement.side === 'below'}
				class:arrow-above={placement.side === 'above'}
				style:left="{placement.arrowLeft}px"
				aria-hidden="true"
			></span>
		{/if}
		<p aria-live="polite" class="leading-snug">{bubbleText}</p>
		<div class="mt-1 flex justify-end">
			<button
				type="button"
				class="pointer-events-auto inline-flex min-h-12 items-center justify-center rounded-xl px-4 text-base font-semibold text-brand underline"
				onclick={close}
				data-testid="wizard-close"
			>
				{localize('Κλείσιμο', 'Close')}
			</button>
		</div>
	</div>
{/if}

<style>
	.wizard-arrow {
		position: absolute;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		background: var(--card);
		border: 2px solid var(--brand);
		transform: rotate(45deg);
	}
	.wizard-arrow.arrow-below {
		top: -8px;
		border-right-color: transparent;
		border-bottom-color: transparent;
	}
	.wizard-arrow.arrow-above {
		bottom: -8px;
		border-top-color: transparent;
		border-left-color: transparent;
	}
</style>
