<script lang="ts">
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	const practiceFeedback = getPracticeFeedback();
	import type { Lesson } from '$lib/db/schema';
	import { onDestroy } from 'svelte';
	import LessonTemplate from '../LessonTemplate.svelte';
	import { phoneSurface } from '$lib/lessons/phoneSurface.svelte';
	const surface = phoneSurface();
	const flat = $derived(!!surface.platform);
	import LessonWizard from '../LessonWizard.svelte';
	import { Button } from '$lib/components/ui/button';
	import type { WizardStep } from '$lib/wizard/types';
	import MobileFrame from '$lib/components/mobile/MobileFrame.svelte';
	import MobileHomeScreen from '$lib/components/mobile/MobileHomeScreen.svelte';
	import { localize } from '$lib/i18n/ui';

	interface App {
		id: string;
		label: string;
		icon: string; // emoji, rendered large
	}
	interface MobileTapConfig {
		prompt: string;
		apps: App[];
		targetAppId: string;
		successMessage?: string;
		hint?: string;
		variant?: 'android' | 'ios';
	}

	interface Props {
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}

	let { lesson, onComplete, onBack }: Props = $props();

	const config = lesson.config as unknown as MobileTapConfig;
	const apps = config.apps ?? [];
	const target = $derived(apps.find((a) => a.id === config.targetAppId));
	const variant = config.variant ?? 'android';
	// The same home screen the goal-driven lessons use, so lesson 1 looks like
	// lessons 2+. Tile colours per well-known app id (the mobile-tap config has none).
	const TILE_COLOR: Record<string, string> = {
		phone: 'bg-green-500',
		messages: 'bg-blue-500',
		viber: 'bg-purple-500',
		camera: 'bg-slate-600',
		photos: 'bg-amber-400',
		settings: 'bg-slate-400',
		store: 'bg-sky-500',
		browser: 'bg-blue-400',
		facetime: 'bg-emerald-500'
	};
	const homeApps = apps.map((a) => ({ ...a, color: TILE_COLOR[a.id] ?? 'bg-white/90' }));
	const dockAppIds = apps
		.filter((a) => a.id !== config.targetAppId)
		.slice(0, 3)
		.map((a) => a.id);

	let wrongTaps = $state(0);
	let showHint = $state(false);
	let done = $state(false);
	let feedback = $state(''); // announced via aria-live

	const wizardSteps: WizardStep[] = [
		{ id: 'first', target: 'tap-target', action: 'press', task: { type: 'tap-hit' } }
	];
	let area = $state<HTMLElement>();
	let wizard = $state<ReturnType<typeof LessonWizard>>();
	let wizardOpen = $state(false);

	// MobileHomeScreen marks app buttons with data-guide; tag the primary target
	// with the wizard attribute while it is on screen so the spotlight can find it.
	$effect(() => {
		if (!area || done) return;
		const targetButton = area.querySelector<HTMLElement>(
			`[data-guide="app-${config.targetAppId}"]`
		);
		if (!targetButton) return;
		targetButton.setAttribute('data-wizard-target', 'tap-target');
		return () => targetButton.removeAttribute('data-wizard-target');
	});

	// The success delay must not fire after the lesson is left/unmounted, or it
	// would call onComplete on a stale lesson (codex/coderabbit).
	let completeTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(completeTimer));

	// Elderly-friendly scoring: full marks first try, gentle penalty otherwise.
	// The hint is shown automatically after 2 misses, so it never costs score.
	function scoreFor(wrong: number): number {
		return wrong === 0 ? 100 : 80;
	}

	function tap(app: App) {
		if (done) return;

		if (app.id === config.targetAppId) {
			practiceFeedback.progress();
			wizard?.report({ type: 'tap-hit' });
			done = true;
			feedback =
				config.successMessage ?? localize('Μπράβο! Το βρήκες.', 'Well done! You found it.');
			// Small pause so the success message is seen before advancing.
			clearTimeout(completeTimer);
			completeTimer = setTimeout(() => onComplete(scoreFor(wrongTaps)), 900);
			return;
		}

		practiceFeedback.miss();
		wrongTaps += 1;
		feedback = localize(
			`Όχι αυτό. Ψάξε το «${target?.label ?? ''}».`,
			`Not that one. Look for "${target?.label ?? ''}".`
		);
		// After a couple of misses, highlight the correct icon (never punish, guide).
		if (wrongTaps >= 2) showHint = true;
	}
</script>

<LessonTemplate {lesson} {onBack}>
	<div
		class={flat
			? 'relative flex h-full w-full flex-col items-center gap-2 py-1'
			: 'relative flex w-full flex-col items-center gap-4 py-4'}
		bind:this={area}
	>
		<p class="max-w-md text-center text-lg font-semibold text-foreground">{config.prompt}</p>
		{#if !done}
			<Button variant="outline" class="min-h-12" onclick={() => (wizardOpen = true)}>
				{localize('Δείξτε μου πώς', 'Show me how')}
			</Button>
		{/if}

		<MobileFrame {variant} {flat} class="my-2">
			<MobileHomeScreen
				{variant}
				apps={homeApps}
				{dockAppIds}
				onOpenApp={(id) => {
					const app = apps.find((a) => a.id === id);
					if (app) tap(app);
				}}
				highlightAppId={showHint && !done ? config.targetAppId : null}
				disabled={done}
			/>
		</MobileFrame>

		<!-- Calm, non-blocking feedback (aria-live so it is announced) -->
		<p
			class="min-h-[1.75rem] text-center text-base font-medium"
			class:text-emerald-600={done}
			class:text-amber-700={!done && feedback}
			role="status"
			aria-live="polite"
		>
			{feedback}
		</p>

		{#if showHint && !done && config.hint}
			<p class="text-center text-sm text-muted-foreground">{config.hint}</p>
		{/if}

		{#if !done}
			<LessonWizard
				bind:this={wizard}
				bind:open={wizardOpen}
				container={area}
				steps={wizardSteps}
				lessonId={lesson.id}
			/>
		{/if}
	</div>
</LessonTemplate>
