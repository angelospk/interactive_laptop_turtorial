<script lang="ts">
	import { untrack } from 'svelte';
	import { findTarget, revealGuideTarget, type TargetAttribute } from '$lib/guides/target';
	import type { Box } from '$lib/wizard/placeBubble';
	/**
	 * Darkens `container` except for its `[data-guide=target]` element, which gets
	 * a thick yellow frame. Takes no clicks: the learner can still use the demo.
	 * Tracks DOM, size, scroll and transition changes on demand instead of polling
	 * every animation frame, so idle steps use zero main-thread CPU.
	 */
	let {
		container,
		target,
		attribute = 'data-guide',
		dim = true,
		onBox
	} = $props<{
		container: HTMLElement | undefined;
		target: string | null;
		attribute?: TargetAttribute;
		/** false = frame only, no dark cover. */
		dim?: boolean;
		/** Called wherever the measured box is set, including null. */
		onBox?: (box: Box | null) => void;
	}>();

	let box = $state<Box | null>(null);

	const PAD = 6;

	function applyBox(next: Box | null) {
		box = next;
		untrack(() => onBox?.(next));
	}

	$effect(() => {
		if (!container || !target) {
			applyBox(null);
			return;
		}
		const root = container;
		const currentTarget = target;
		const currentAttribute = attribute;
		// Never frame the old element under the new target's name.
		applyBox(null);

		let rafId = 0;
		let observedEl: HTMLElement | null = null;
		let currentBox: Box | null = null;
		let resizeObserver: ResizeObserver | null = null;

		function measure() {
			rafId = 0;
			const el = findTarget(root, currentTarget, currentAttribute);
			if (el !== observedEl) {
				if (resizeObserver && observedEl) resizeObserver.unobserve(observedEl);
				observedEl = el;
				if (el && currentAttribute === 'data-guide') revealGuideTarget(el, root);
				if (resizeObserver && observedEl) resizeObserver.observe(observedEl);
			}
			const next = el ? relativeBox(el, root) : null;
			// Compare against the local snapshot so this effect never reads reactive `box`.
			if (!sameBox(currentBox, next)) {
				currentBox = next;
				applyBox(next);
			}
		}

		function schedule() {
			if (rafId) return;
			rafId = requestAnimationFrame(measure);
		}

		if (typeof ResizeObserver !== 'undefined') {
			resizeObserver = new ResizeObserver(schedule);
			resizeObserver.observe(root);
		}

		const mutationObserver = new MutationObserver(schedule);
		mutationObserver.observe(root, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: [
				'class',
				'style',
				'data-guide',
				'data-wizard-target',
				'hidden',
				'open',
				'aria-expanded'
			]
		});

		root.addEventListener('scroll', schedule, { capture: true, passive: true });
		root.addEventListener('transitionend', schedule, { capture: true, passive: true });
		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', schedule, { passive: true });

		// Measure immediately on mount/target switch (untracked), then only when notified.
		untrack(measure);

		return () => {
			if (rafId) cancelAnimationFrame(rafId);
			resizeObserver?.disconnect();
			mutationObserver.disconnect();
			root.removeEventListener('scroll', schedule, { capture: true });
			root.removeEventListener('transitionend', schedule, { capture: true });
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('resize', schedule);
		};
	});

	function relativeBox(el: HTMLElement, root: HTMLElement): Box | null {
		const r = el.getBoundingClientRect();
		if (r.width === 0 && r.height === 0) return null;
		const c = root.getBoundingClientRect();
		// A spreadsheet or document is much larger than its scrolling pane.
		// Frame the visible part, keeping the taskbar outside the highlight.
		let { top, left, bottom, right } = r;
		for (let p = el.parentElement; p && p !== root; p = p.parentElement) {
			const style = getComputedStyle(p);
			const bounds = p.getBoundingClientRect();
			if (style.overflowY !== 'visible') {
				top = Math.max(top, bounds.top);
				bottom = Math.min(bottom, bounds.bottom);
			}
			if (style.overflowX !== 'visible') {
				left = Math.max(left, bounds.left);
				right = Math.min(right, bounds.right);
			}
		}
		if (bottom <= top || right <= left) return null;
		return {
			top: top - c.top - PAD,
			left: left - c.left - PAD,
			width: right - left + PAD * 2,
			height: bottom - top + PAD * 2
		};
	}

	function sameBox(a: Box | null, b: Box | null) {
		if (!a || !b) return a === b;
		return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;
	}
</script>

{#if box}
	<div
		class="spotlight pointer-events-none absolute z-30 rounded-xl transition-all duration-300 motion-reduce:transition-none"
		class:spotlight-no-dim={!dim}
		style:top="{box.top}px"
		style:left="{box.left}px"
		style:width="{box.width}px"
		style:height="{box.height}px"
		data-testid="guide-spotlight"
		data-target={target}
		aria-hidden="true"
	>
		<div class="absolute inset-0 rounded-xl border-4 border-yellow-400"></div>
	</div>
{/if}

<style>
	.spotlight {
		/* The "hole": everything outside the box is covered by its own shadow. */
		box-shadow: 0 0 0 9999px rgb(15 23 42 / 0.55);
	}
	.spotlight.spotlight-no-dim {
		box-shadow: none;
	}
</style>
