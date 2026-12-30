<script module lang="ts">
	export interface SiteTourStep {
		id: string;
		target: string;
		title: string;
		text: string;
	}
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import GuideSpotlight from '$lib/components/lessons/GuideSpotlight.svelte';
	import type { TargetAttribute } from '$lib/guides/target';
	import { localize } from '$lib/i18n/ui';
	import { placeBubble, type Box, type Placement } from '$lib/wizard/placeBubble';

	let {
		container,
		steps,
		open = $bindable(false)
	}: {
		container: HTMLElement | undefined;
		steps: readonly SiteTourStep[];
		open?: boolean;
	} = $props();

	const attribute: TargetAttribute = 'data-wizard-target';

	let visibleIds = $state<string[]>([]);
	let currentId = $state<string | null>(null);
	let box = $state<Box | null>(null);
	let bubbleEl = $state<HTMLElement | null>(null);
	let bubbleSize = $state({ width: 0, height: 0 });
	let viewport = $state({ width: 0, height: 0 });
	let wasOpen = false;

	let availableSteps = $derived(steps.filter((step) => visibleIds.includes(step.id)));
	let currentStep = $derived(
		availableSteps.find((step) => step.id === currentId) ?? availableSteps[0] ?? null
	);
	let activeIndex = $derived(currentStep ? availableSteps.indexOf(currentStep) : -1);
	let isLast = $derived(activeIndex >= 0 && activeIndex === availableSteps.length - 1);

	function visibleTarget(root: HTMLElement, name: string): HTMLElement | null {
		for (const el of root.querySelectorAll<HTMLElement>(`[${attribute}="${name}"]`)) {
			const r = el.getBoundingClientRect();
			if (r.width === 0 || r.height === 0) continue;
			const style = getComputedStyle(el);
			if (style.display === 'none' || style.visibility === 'hidden') continue;
			return el;
		}
		return null;
	}

	// Targets inside folded details or for another skill level have no box,
	// so their steps drop out instead of framing empty space.
	function refresh() {
		if (!container) {
			if (visibleIds.length) visibleIds = [];
			return;
		}
		const next = steps
			.filter((step) => visibleTarget(container, step.target))
			.map((step) => step.id);
		if (next.length !== visibleIds.length || next.some((id, i) => id !== visibleIds[i])) {
			visibleIds = next;
		}
	}

	$effect(() => {
		if (open && !wasOpen) {
			wasOpen = true;
			untrack(() => {
				currentId = null;
				box = null;
				refresh();
			});
		} else if (!open && wasOpen) {
			wasOpen = false;
			untrack(() => {
				visibleIds = [];
				box = null;
				currentId = null;
			});
		}
	});

	$effect(() => {
		const root = container;
		void open;
		void steps;
		if (!open || !root) {
			untrack(() => {
				if (!container) box = null;
			});
			return;
		}
		untrack(refresh);

		let rafId = 0;
		const schedule = () => {
			if (rafId) return;
			rafId = requestAnimationFrame(() => {
				rafId = 0;
				refresh();
			});
		};

		const mutations = new MutationObserver(schedule);
		mutations.observe(root, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['class', 'style', 'hidden', 'open', 'aria-expanded']
		});
		const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
		resize?.observe(root);
		window.addEventListener('resize', schedule);

		return () => {
			if (rafId) cancelAnimationFrame(rafId);
			mutations.disconnect();
			resize?.disconnect();
			window.removeEventListener('resize', schedule);
		};
	});

	// Bring each new target comfortably into view before the card settles beside it.
	$effect(() => {
		if (!open || !container || !currentStep) return;
		const root = container;
		const target = currentStep.target;
		untrack(() => {
			const el = visibleTarget(root, target);
			if (!el) return;
			const r = el.getBoundingClientRect();
			const margin = 96;
			const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
			if (r.top < margin || r.bottom > viewportHeight - margin) {
				el.scrollIntoView({ behavior: 'smooth', block: 'center' });
			}
		});
	});

	function measure() {
		const b = bubbleEl?.getBoundingClientRect();
		const bw = b?.width ?? 0;
		const bh = b?.height ?? 0;
		if (bubbleSize.width !== bw || bubbleSize.height !== bh) bubbleSize = { width: bw, height: bh };
		if (typeof window !== 'undefined') {
			const vw = window.innerWidth;
			const vh = window.innerHeight;
			if (viewport.width !== vw || viewport.height !== vh) viewport = { width: vw, height: vh };
		}
	}

	$effect(() => {
		if (!open || !container) return;
		const el = bubbleEl;
		void currentStep?.id;
		void box;
		void el;
		untrack(measure);

		const resize =
			typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
		resize?.observe(container);
		if (el) resize?.observe(el);
		window.addEventListener('resize', measure);

		return () => {
			resize?.disconnect();
			window.removeEventListener('resize', measure);
		};
	});

	// placeBubble works in viewport coordinates; the card is absolute inside the
	// container, so convert its result back to the container's coordinate space.
	let placement = $derived.by((): Placement | null => {
		if (!box || !container || !bubbleEl || bubbleSize.width === 0) return null;
		if (viewport.width === 0 || viewport.height === 0) return null;
		const c = container.getBoundingClientRect();
		const target = {
			top: c.top + box.top,
			left: c.left + box.left,
			width: box.width,
			height: box.height
		};
		const p = placeBubble(target, viewport, bubbleSize);
		return { ...p, top: p.top - c.top, left: p.left - c.left };
	});

	function handleBox(next: Box | null) {
		box = next;
	}

	function close() {
		open = false;
	}

	function previous() {
		if (activeIndex <= 0) return;
		const prev = availableSteps[activeIndex - 1];
		if (prev) currentId = prev.id;
	}

	function next() {
		if (activeIndex < 0) return;
		if (isLast) {
			close();
			return;
		}
		const following = availableSteps[activeIndex + 1];
		if (following) currentId = following.id;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!open || event.key !== 'Escape') return;
		event.preventDefault();
		close();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	{#if currentStep}
		<GuideSpotlight
			{container}
			target={currentStep.target}
			attribute="data-wizard-target"
			dim={false}
			onBox={handleBox}
		/>
	{/if}
	<div
		bind:this={bubbleEl}
		role="dialog"
		aria-labelledby="site-tour-title"
		aria-describedby="site-tour-text"
		class="pointer-events-auto z-40 w-[min(22rem,calc(100vw-2rem))] rounded-[14px] border-2 border-brand bg-card px-5 py-4 text-foreground shadow-md {placement
			? 'absolute'
			: 'fixed bottom-4 left-1/2 -translate-x-1/2'}"
		style:top={placement ? `${placement.top}px` : undefined}
		style:left={placement ? `${placement.left}px` : undefined}
		data-testid="site-tour"
	>
		{#if placement}
			<span
				class="tour-arrow"
				class:arrow-below={placement.side === 'below'}
				class:arrow-above={placement.side === 'above'}
				style:left="{placement.arrowLeft}px"
				aria-hidden="true"
			></span>
		{/if}
		{#if currentStep}
			<div class="flex items-center justify-between gap-3">
				<p class="text-base text-muted-foreground tabular-nums" data-testid="site-tour-counter">
					{localize(
						`Βήμα ${activeIndex + 1} από ${availableSteps.length}`,
						`Step ${activeIndex + 1} of ${availableSteps.length}`
					)}
				</p>
				<button
					type="button"
					class="inline-flex min-h-12 items-center justify-center rounded-xl px-3 text-base font-semibold text-brand underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
					onclick={close}
					data-testid="site-tour-close"
				>
					{localize('Κλείσιμο', 'Close')}
				</button>
			</div>
			<h2
				id="site-tour-title"
				class="mt-1 text-xl leading-7 font-semibold text-foreground"
				aria-live="polite"
				data-testid="site-tour-title"
			>
				{currentStep.title}
			</h2>
			<p
				id="site-tour-text"
				class="mt-2 text-lg leading-relaxed text-foreground"
				data-testid="site-tour-text"
			>
				{currentStep.text}
			</p>
			<div class="mt-4 flex flex-wrap items-center justify-between gap-2">
				{#if activeIndex > 0}
					<button
						type="button"
						class="inline-flex min-h-12 items-center justify-center rounded-xl border border-hairline bg-card px-4 text-base font-medium text-foreground hover:bg-foreground/5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
						onclick={previous}
						data-testid="site-tour-prev"
					>
						{localize('Προηγούμενο', 'Previous')}
					</button>
				{/if}
				<button
					type="button"
					class="ms-auto inline-flex min-h-12 items-center justify-center rounded-xl bg-brand px-5 text-base font-semibold text-brand-foreground hover:bg-brand/90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
					onclick={next}
					data-testid="site-tour-next"
				>
					{isLast ? localize('Τέλος', 'Done') : localize('Επόμενο', 'Next')}
				</button>
			</div>
		{:else}
			<div class="flex items-center justify-between gap-3">
				<h2 id="site-tour-title" class="text-xl leading-7 font-semibold text-foreground">
					{localize('Πώς λειτουργεί η σελίδα', 'How this page works')}
				</h2>
				<button
					type="button"
					class="inline-flex min-h-12 items-center justify-center rounded-xl px-3 text-base font-semibold text-brand underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
					onclick={close}
					data-testid="site-tour-close"
				>
					{localize('Κλείσιμο', 'Close')}
				</button>
			</div>
			<p id="site-tour-text" class="mt-2 text-lg leading-relaxed text-foreground">
				{localize('Δεν βρήκαμε κάτι να σου δείξουμε εδώ.', 'We found nothing to show you here.')}
			</p>
		{/if}
	</div>
{/if}

<style>
	.tour-arrow {
		position: absolute;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		background: var(--card);
		border: 2px solid var(--brand);
		transform: rotate(45deg);
	}
	.tour-arrow.arrow-below {
		top: -8px;
		border-right-color: transparent;
		border-bottom-color: transparent;
	}
	.tour-arrow.arrow-above {
		bottom: -8px;
		border-top-color: transparent;
		border-left-color: transparent;
	}
</style>
