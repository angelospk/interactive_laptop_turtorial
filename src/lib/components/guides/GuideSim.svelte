<script lang="ts">
	/**
	 * The demo a guide walks through. Every simulation reports what the learner
	 * does as a `GuideEvent`, so a practical step can wait for it.
	 * Loaded lazily per `sim` so opening a simple guide does not pull every
	 * desktop/mobile/Mac simulator into one bundle.
	 */
	import type { Component } from 'svelte';
	import type { Lesson } from '$lib/db/schema';
	import type { GuideEvent, GuideSim } from '$lib/guides';
	import { localize } from '$lib/i18n/ui';

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	type SimComponent = Component<any>;

	const simLoaders: Record<GuideSim, () => Promise<{ default: SimComponent }>> = {
		browser: () => import('$lib/components/apps/BrowserApp.svelte'),
		desktop: () => import('$lib/components/lessons/interactive/DesktopLesson.svelte'),
		phone: () => import('$lib/components/lessons/interactive/MobileSimLesson.svelte'),
		mac: () => import('$lib/components/lessons/interactive/MacSimLesson.svelte'),
		gov: () => import('./GovGuideSim.svelte'),
		health: () => import('./HealthGuideSim.svelte'),
		'mouse-pad': () => import('./MousePad.svelte'),
		'keyboard-pad': () => import('./KeyboardPad.svelte')
	};

	// Plain object cache: intentionally non-reactive, and lint-clean in a .svelte module.
	const simCache: Partial<Record<GuideSim, SimComponent>> = {};

	let { sim, config, target, onEvent } = $props<{
		sim: GuideSim;
		config: Record<string, unknown>;
		/** The current step's target: a sim with screens can show the right one. */
		target?: string | null;
		onEvent: (event: GuideEvent) => void;
	}>();

	let loadedSim = $state<GuideSim | null>(null);
	let LoadedComponent = $state.raw<SimComponent | null>(null);
	let loadFailed = $state(false);
	let retryToken = $state(0);

	function retryLoad() {
		loadFailed = false;
		retryToken++;
	}

	$effect(() => {
		const requested = sim as GuideSim;
		const attempt = retryToken;
		const cached = simCache[requested];
		if (cached) {
			loadedSim = requested;
			LoadedComponent = cached;
			loadFailed = false;
			return;
		}
		let active = true;
		loadFailed = false;
		loadedSim = null;
		LoadedComponent = null;
		simLoaders[requested]()
			.then((mod) => {
				simCache[requested] = mod.default;
				if (!active || attempt !== retryToken) return;
				loadedSim = requested;
				LoadedComponent = mod.default;
			})
			.catch((err) => {
				console.error(`[GuideSim] Failed to load simulator "${requested}":`, err);
				if (!active || attempt !== retryToken) return;
				loadFailed = true;
			});
		return () => {
			active = false;
		};
	});

	const report = (type: string, data?: Record<string, unknown>) => onEvent({ ...data, type });

	// The desktop, the phone and the Mac are lesson components: embedded, they never complete.
	const asLesson = (lessonType: string) =>
		({
			id: `guide-${lessonType}`,
			moduleId: '',
			lessonKey: 'guide-sim',
			titleKey: '',
			descriptionKey: null,
			difficulty: 'beginner',
			orderIndex: 0,
			lessonType,
			config,
			enabled: true,
			requiredLessonId: null
		}) as unknown as Lesson;
	const noop = () => {};
</script>

{#if loadFailed}
	<div
		class="flex h-full flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center text-base text-slate-700"
		role="alert"
	>
		<p>
			{localize('Δεν ήταν δυνατή η φόρτωση της προσομοίωσης.', "The simulation couldn't load.")}
		</p>
		<button
			type="button"
			class="min-h-12 rounded-lg border-2 border-slate-400 bg-white px-5 py-2 text-base font-semibold hover:bg-slate-50 focus-visible:ring-4 focus-visible:ring-blue-300 focus-visible:outline-none"
			onclick={retryLoad}
		>
			{localize('Δοκιμάστε ξανά', 'Try again')}
		</button>
	</div>
{:else if !LoadedComponent || loadedSim !== sim}
	<div
		class="flex h-full items-center justify-center bg-slate-50 p-6 text-base text-slate-600"
		role="status"
		aria-live="polite"
	>
		{localize('Φόρτωση προσομοίωσης…', 'Loading simulation…')}
	</div>
{:else if sim === 'browser'}
	<LoadedComponent {config} guideTarget={target} onAction={report} />
{:else if sim === 'desktop'}
	<LoadedComponent
		lesson={asLesson('desktop-simulation')}
		embedded
		guideTarget={target}
		onEvent={report}
		onComplete={noop}
		onBack={noop}
	/>
{:else if sim === 'phone'}
	<LoadedComponent
		lesson={asLesson('mobile-sim')}
		embedded
		onEvent={report}
		onComplete={noop}
		onBack={noop}
	/>
{:else if sim === 'mac'}
	<LoadedComponent
		lesson={asLesson('mac-simulation')}
		embedded
		guideTarget={target}
		onEvent={report}
		onComplete={noop}
		onBack={noop}
	/>
{:else if sim === 'gov' || sim === 'health'}
	<LoadedComponent {config} {target} onEvent={report} />
{:else if sim === 'mouse-pad' || sim === 'keyboard-pad'}
	<LoadedComponent {onEvent} />
{/if}
