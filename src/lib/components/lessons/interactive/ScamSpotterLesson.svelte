<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import { Check, CircleCheck, CircleX, Lightbulb, TriangleAlert } from 'lucide-svelte';
	import type { Lesson } from '$lib/db/schema';
	import type { WizardStep } from '$lib/wizard/types';
	import LessonWizard from '../LessonWizard.svelte';
	import ScamMessage, { type ScamCard } from './scam/ScamMessage.svelte';
	import { localize } from '$lib/i18n/ui';

	// Only `config` is needed, so accept any lesson-shaped object that carries it
	// (full DB Lesson from the registry, or the trimmed ScamExercise from /apates).
	let { lesson, onComplete, onBack } = $props<{
		lesson: Pick<Lesson, 'config'> & { id?: string };
		onComplete: (score: number) => void;
		onBack: () => void;
	}>();

	const config = $derived(lesson.config as { instructions?: string; cards?: ScamCard[] });
	const cards = $derived(Array.isArray(config?.cards) ? config.cards : []);
	const total = $derived(cards.length);

	let index = $state(0);
	let correctCount = $state(0);
	// null = not answered yet; otherwise the user's verdict (true = "scam")
	let answer = $state<boolean | null>(null);
	let finished = $state(false);
	let completed = $state(false); // guards against double onComplete

	const card = $derived(cards[index] as ScamCard | undefined);
	const wasCorrect = $derived(answer !== null && card ? answer === card.isScam : false);
	const isLast = $derived(index >= total - 1);

	function choose(verdict: boolean) {
		if (answer !== null || !card) return; // already answered
		// Closed, not finished: its «Πολύ ωραία!» would contradict a wrong answer.
		wizardOpen = false;
		answer = verdict;
		if (verdict === card.isScam) correctCount++;
		focusAfterUpdate(() => feedbackEl);
	}

	function next() {
		if (answer === null) return;
		if (isLast) {
			finish();
			return;
		}
		index++;
		answer = null;
		focusAfterUpdate(() => titleEl);
	}

	// «Δείξτε μου πώς»: first the message, then the answers.
	const wizardSteps: WizardStep[] = [
		{
			id: 'message',
			target: 'scam-message',
			action: 'press',
			text: localize(
				'Κοιτάξτε ποιος το στέλνει και τι σας ζητά. Μετά πατήστε «Το είδα».',
				'Look at who sent it and what it asks for. Then press "I have looked".'
			),
			task: { type: 'message-seen' },
			quiet: true
		},
		{
			id: 'verdict',
			target: 'scam-verdict',
			action: 'press',
			text: localize(
				'Τι πιστεύετε; Πατήστε «Απάτη» ή «Νόμιμο».',
				'What do you think? Press "Scam" or "Legitimate".'
			),
			task: { type: 'verdict' }
		}
	];
	let area = $state<HTMLElement>();
	let verdictEl = $state<HTMLElement | null>(null);
	let wizard = $state<ReturnType<typeof LessonWizard>>();
	let wizardOpen = $state(false);
	let messageSeen = $state(false);
	// Every time the helper opens, it starts from the message again.
	$effect(() => {
		if (!wizardOpen) messageSeen = false;
	});
	/** The helper is on its first step: the message alone, the answers come after. */
	const lookingAtMessage = $derived(wizardOpen && !messageSeen && answer === null);

	function markSeen() {
		messageSeen = true;
		wizard?.report({ type: 'message-seen' });
		// «Το είδα» goes away, so the focus moves on to the answers.
		focusAfterUpdate(() => verdictEl);
	}

	// The screen changes under the learner three times per message. Focus goes
	// where the new content starts, so the keyboard and a screen reader follow.
	let titleEl = $state<HTMLElement | null>(null);
	let feedbackEl = $state<HTMLElement | null>(null);
	let doneEl = $state<HTMLElement | null>(null);
	const focusAfterUpdate = (el: () => HTMLElement | null) => tick().then(() => el()?.focus());
	onMount(() => focusAfterUpdate(() => titleEl));

	function finish() {
		if (completed) return;
		completed = true;
		finished = true;
		const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;
		focusAfterUpdate(() => doneEl);
		// Reported now, not after a pause: any way of leaving the result (Back here,
		// Next/Previous in the lesson runner) would otherwise lose it.
		onComplete(score);
	}
</script>

<div class="flex min-h-full w-full justify-center bg-desk p-2 sm:p-4">
	<div
		class="flex w-full max-w-2xl flex-col self-start rounded-[14px] border border-hairline bg-card text-foreground"
	>
		<header
			class="flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2 border-b border-hairline px-4 py-3 sm:px-6"
		>
			<h2
				bind:this={titleEl}
				tabindex="-1"
				class="text-2xl font-semibold focus-visible:outline-none"
			>
				{localize('Απάτη ή Όχι;', 'Scam or Not?')}
			</h2>
			{#if total > 1 && !finished}
				<p class="text-base text-muted-foreground tabular-nums">
					{localize('Μήνυμα', 'Message')}
					{index + 1}
					{localize('από', 'of')}
					{total}
				</p>
			{/if}
			{#if !finished && card && answer === null}
				<Button
					variant="outline"
					class="ml-auto min-h-12 text-base"
					onclick={() => (wizardOpen = true)}
				>
					{localize('Δείξτε μου πώς', 'Show me how')}
				</Button>
			{/if}
		</header>

		<!-- While the helper is open, the space at the bottom is for its bubble. -->
		<div bind:this={area} class="relative space-y-5 px-3 py-5 sm:px-6 {wizardOpen ? 'pb-56' : ''}">
			{#if total === 0}
				<p class="text-center text-lg text-muted-foreground">
					{localize('Δεν υπάρχει διαθέσιμο περιεχόμενο.', 'No content available.')}
				</p>
			{:else if finished}
				<div class="py-8 text-center">
					<CircleCheck class="mx-auto mb-4 size-14 text-success" aria-hidden="true" />
					<h2
						bind:this={doneEl}
						tabindex="-1"
						class="mb-2 text-2xl font-semibold focus-visible:outline-none"
					>
						{localize('Ολοκληρώθηκε!', 'Completed!')}
					</h2>
					<p class="text-xl">
						{localize('Σωστές απαντήσεις:', 'Correct answers:')}
						{correctCount} / {total}
					</p>
				</div>
			{:else if card}
				{#if config.instructions}
					<p class="text-lg leading-snug">{config.instructions}</p>
				{/if}

				<div data-wizard-target="scam-message" class="space-y-3">
					<ScamMessage {card} />
					{#if lookingAtMessage}
						<button
							type="button"
							class="key key-primary mx-auto block min-h-12 px-8 text-lg font-semibold"
							onclick={markSeen}
						>
							{localize('Το είδα', 'I have looked')}
						</button>
					{/if}
				</div>

				{#if answer === null && !lookingAtMessage}
					<div
						bind:this={verdictEl}
						data-wizard-target="scam-verdict"
						role="group"
						tabindex="-1"
						aria-label={localize('Η απάντησή σας', 'Your answer')}
						class="grid grid-cols-2 gap-3 focus-visible:outline-none"
					>
						<button type="button" onclick={() => choose(true)} class="key verdict verdict-scam">
							<TriangleAlert class="size-6 shrink-0" aria-hidden="true" />
							{localize('Απάτη', 'Scam')}
						</button>
						<button type="button" onclick={() => choose(false)} class="key verdict verdict-safe">
							<Check class="size-6 shrink-0" aria-hidden="true" />
							{localize('Νόμιμο', 'Legitimate')}
						</button>
					</div>
				{:else if answer !== null}
					<!-- Focused on answer, which reads it out; a live region inserted at the
					     same moment is announced unreliably, and twice when it is. -->
					<div class="overflow-hidden rounded-[14px] border border-hairline">
						<div
							bind:this={feedbackEl}
							tabindex="-1"
							class="flex items-start gap-3 px-4 py-3 text-lg leading-snug focus-visible:outline-none {wasCorrect
								? 'bg-green-100 text-green-950'
								: 'bg-amber-100 text-amber-950'}"
						>
							{#if wasCorrect}
								<CircleCheck class="mt-0.5 size-6 shrink-0" aria-hidden="true" />
							{:else}
								<CircleX class="mt-0.5 size-6 shrink-0" aria-hidden="true" />
							{/if}
							<p>
								<strong
									>{wasCorrect
										? localize('Σωστά!', 'Correct!')
										: localize('Όχι ακριβώς.', 'Not quite.')}</strong
								>
								{localize('Αυτό το μήνυμα είναι', 'This message is')}
								<strong
									>{card.isScam
										? localize('απάτη', 'a scam')
										: localize('νόμιμο', 'legitimate')}</strong
								>.
							</p>
						</div>

						<div class="space-y-4 p-4 text-lg leading-relaxed">
							<div>
								<h3 class="mb-2 font-semibold">
									{card.isScam
										? localize('Σημάδια που το προδίδουν:', 'Red flags:')
										: localize('Γιατί είναι ασφαλές:', 'Why it is safe:')}
								</h3>
								<ul class="space-y-2">
									{#each card.redFlags as flag (flag)}
										<li class="flex gap-3">
											{#if card.isScam}
												<TriangleAlert
													class="mt-1 size-5 shrink-0 text-red-700"
													aria-hidden="true"
												/>
											{:else}
												<Check class="mt-1 size-5 shrink-0 text-success" aria-hidden="true" />
											{/if}
											<span class="min-w-0 [overflow-wrap:anywhere]">{flag}</span>
										</li>
									{/each}
								</ul>
							</div>
							<p>{card.explanation}</p>
							{#if card.takeaway}
								<p class="flex gap-3 border-t border-hairline pt-4 font-medium">
									<Lightbulb class="mt-1 size-5 shrink-0 text-amber-700" aria-hidden="true" />
									<span>{card.takeaway}</span>
								</p>
							{/if}
						</div>
					</div>
				{/if}
			{/if}
			<LessonWizard
				bind:this={wizard}
				bind:open={wizardOpen}
				container={area}
				steps={wizardSteps}
				lessonId={card ? lesson.id : null}
			/>
		</div>

		<footer class="flex items-center justify-between gap-3 border-t border-hairline p-4 sm:px-6">
			{#if finished}
				<button
					type="button"
					class="key key-primary min-h-14 px-6 text-lg font-semibold"
					onclick={onBack}>{localize('Επιστροφή στις ασκήσεις', 'Back to exercises')}</button
				>
			{:else}
				<Button variant="ghost" class="min-h-12 text-lg" onclick={onBack}
					>{localize('Πίσω', 'Back')}</Button
				>
			{/if}
			{#if !finished && card && answer !== null}
				<button
					type="button"
					class="key key-primary min-h-14 px-8 text-lg font-semibold"
					onclick={next}
				>
					{isLast ? localize('Ολοκλήρωση', 'Finish') : localize('Επόμενο', 'Next')}
				</button>
			{/if}
		</footer>
	</div>
</div>

<style>
	/* `.key` in layout.css gives the press; these only colour the two answers. */
	.verdict {
		display: flex;
		min-height: 4rem;
		align-items: center;
		justify-content: center;
		gap: 0.625rem;
		padding: 0.5rem;
		border-width: 2px;
		font-size: 1.25rem;
		font-weight: 600;
	}
	.verdict.verdict-scam,
	.verdict.verdict-scam:hover {
		--key-face: oklch(0.97 0.018 25);
		--key-border: oklch(0.5 0.19 27);
		color: oklch(0.42 0.17 27);
	}
	.verdict.verdict-safe,
	.verdict.verdict-safe:hover {
		--key-face: oklch(0.97 0.025 155);
		--key-border: oklch(0.45 0.11 155);
		color: oklch(0.36 0.09 155);
	}
	.verdict.verdict-scam:hover {
		--key-face: oklch(0.94 0.035 25);
	}
	.verdict.verdict-safe:hover {
		--key-face: oklch(0.94 0.045 155);
	}
</style>
