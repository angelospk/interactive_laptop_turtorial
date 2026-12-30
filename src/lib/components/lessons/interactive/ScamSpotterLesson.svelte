<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '$lib/components/ui/card';
	import {
		ShieldAlert,
		CheckCircle2,
		XCircle,
		Mail,
		MessageSquare,
		MessageCircle,
		Phone,
		Link as LinkIcon,
		Lightbulb
	} from 'lucide-svelte';
	import type { Lesson } from '$lib/db/schema';
	import DeviceSms from './scam/DeviceSms.svelte';
	import { localize } from '$lib/i18n/ui';

	// Only `config` is read here, so accept any lesson-shaped object that carries it
	// (full DB Lesson from the registry, or the trimmed ScamExercise from /apates).
	let { lesson, onComplete, onBack } = $props<{
		lesson: Pick<Lesson, 'config'>;
		onComplete: (score: number) => void;
		onBack: () => void;
	}>();

	interface ScamCard {
		id: string;
		channel: 'email' | 'sms' | 'viber' | 'phone';
		/** SMS-only: render the bubble with Android or iOS chrome (per-device lesson). */
		deviceVariant?: 'android' | 'ios';
		from: string;
		fromAddress?: string;
		subject?: string;
		body: string;
		link?: string;
		isScam: boolean;
		redFlags: string[];
		explanation: string;
		takeaway?: string;
	}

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

<div class="flex min-h-[600px] w-full items-center justify-center bg-slate-100 p-4">
	<Card class="w-full max-w-2xl shadow-lg">
		<CardHeader class="rounded-t-lg bg-indigo-700 text-white">
			<CardTitle
				bind:ref={titleEl}
				tabindex={-1}
				class="flex items-center gap-2 text-2xl focus-visible:outline-none"
			>
				<ShieldAlert class="h-6 w-6" />
				{localize('Απάτη ή Όχι;', 'Scam or Not?')}
				{#if total > 1}
					<span class="ml-auto text-sm opacity-80">{Math.min(index + 1, total)} / {total}</span>
				{/if}
			</CardTitle>
		</CardHeader>

		<CardContent class="space-y-6 p-6 sm:p-8">
			{#if total === 0}
				<p class="text-center text-slate-600">
					{localize('Δεν υπάρχει διαθέσιμο περιεχόμενο.', 'No content available.')}
				</p>
			{:else if finished}
				<div class="py-8 text-center">
					<CheckCircle2 class="mx-auto mb-4 h-14 w-14 text-green-600" />
					<h2
						bind:this={doneEl}
						tabindex="-1"
						class="mb-2 text-2xl font-bold text-slate-800 focus-visible:outline-none"
					>
						{localize('Ολοκληρώθηκε!', 'Completed!')}
					</h2>
					<p class="text-xl text-slate-700">
						{localize('Σωστές απαντήσεις:', 'Correct answers:')}
						{correctCount} / {total}
					</p>
				</div>
			{:else if card}
				{#if config.instructions}
					<p class="text-center text-base text-slate-600">{config.instructions}</p>
				{/if}

				<!-- Message card -->
				<div class="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
					{#if card.channel === 'email'}
						<div class="flex items-start gap-3 border-b border-slate-200 bg-slate-50 p-4">
							<div
								class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700"
								aria-hidden="true"
							>
								<Mail class="h-5 w-5" />
							</div>
							<div class="min-w-0 flex-1">
								<p class="font-semibold text-slate-900">{card.from}</p>
								{#if card.fromAddress}
									<p class="sender-detail text-base break-all text-slate-600">
										<span class="sr-only"
											>{localize('Διεύθυνση αποστολέα: ', 'Sender address: ')}</span
										>{card.fromAddress}
									</p>
								{/if}
							</div>
						</div>
						<div class="space-y-3 p-4">
							{#if card.subject}
								<p class="text-lg font-semibold text-slate-900">{card.subject}</p>
							{/if}
							<p class="leading-relaxed whitespace-pre-line text-slate-700">{card.body}</p>
							{#if card.link}
								<p
									class="flex items-center gap-2 rounded-md bg-slate-100 p-2 font-mono text-sm break-all text-blue-700"
								>
									<LinkIcon class="h-4 w-4 shrink-0" aria-hidden="true" />
									<span
										><span class="sr-only">{localize('Σύνδεσμος: ', 'Link: ')}</span
										>{card.link}</span
									>
								</p>
							{/if}
						</div>
					{:else if card.channel === 'viber'}
						<!-- Viber chat -->
						<div class="flex items-center gap-2 border-b border-purple-200 bg-purple-50 p-3">
							<MessageCircle class="h-5 w-5 text-purple-600" aria-hidden="true" />
							<p class="font-semibold text-slate-900">
								<span class="sr-only">{localize('Επαφή Viber: ', 'Viber contact: ')}</span
								>{card.from}
							</p>
							<span class="ml-auto text-xs font-medium text-purple-500">Viber</span>
						</div>
						<div class="bg-purple-50/40 p-4">
							<div
								class="max-w-[85%] rounded-2xl rounded-tl-sm bg-white p-3 shadow-sm ring-1 ring-purple-100"
							>
								<p class="leading-relaxed whitespace-pre-line text-slate-800">{card.body}</p>
								{#if card.link}
									<p class="mt-1 font-mono text-sm break-all text-blue-700">
										<span class="sr-only">{localize('Σύνδεσμος: ', 'Link: ')}</span>{card.link}
									</p>
								{/if}
							</div>
						</div>
					{:else if card.channel === 'phone'}
						<!-- Incoming phone call -->
						<div
							class="flex items-center gap-3 border-b border-slate-200 bg-slate-800 p-4 text-white"
						>
							<div
								class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-500/90"
								aria-hidden="true"
							>
								<Phone class="h-5 w-5" />
							</div>
							<div class="min-w-0 flex-1">
								<p class="text-xs text-slate-300">
									{localize('Εισερχόμενη κλήση', 'Incoming call')}
								</p>
								<p class="sender-detail font-semibold break-words">{card.from}</p>
								{#if card.fromAddress}
									<p class="sender-detail text-base break-all text-slate-300">{card.fromAddress}</p>
								{/if}
							</div>
						</div>
						<div class="space-y-2 p-4">
							<p class="text-sm font-medium text-slate-500">
								{localize('Ο/Η καλών λέει:', 'The caller says:')}
							</p>
							<p class="leading-relaxed whitespace-pre-line text-slate-700 italic">«{card.body}»</p>
							{#if card.link}
								<p class="font-mono text-sm break-all text-blue-700">
									<span class="sr-only">{localize('Αναφέρει: ', 'Says: ')}</span>{card.link}
								</p>
							{/if}
						</div>
					{:else if card.channel === 'sms' && card.deviceVariant}
						<DeviceSms
							deviceVariant={card.deviceVariant}
							from={card.from}
							body={card.body}
							link={card.link}
						/>
					{:else}
						<!-- SMS bubble -->
						<div class="flex items-center gap-2 border-b border-slate-200 bg-slate-50 p-3">
							<MessageSquare class="h-5 w-5 text-slate-500" aria-hidden="true" />
							<p class="font-semibold text-slate-900">
								<span class="sr-only">{localize('Αποστολέας: ', 'Sender: ')}</span>{card.from}
							</p>
						</div>
						<div class="p-4">
							<div class="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 p-3">
								<p class="leading-relaxed whitespace-pre-line text-slate-800">{card.body}</p>
								{#if card.link}
									<p class="mt-1 font-mono text-sm break-all text-blue-700">
										<span class="sr-only">{localize('Σύνδεσμος: ', 'Link: ')}</span>{card.link}
									</p>
								{/if}
							</div>
						</div>
					{/if}
				</div>

				<!-- Verdict buttons -->
				{#if answer === null}
					<div class="flex flex-col gap-3 sm:flex-row">
						<button
							type="button"
							onclick={() => choose(true)}
							class="flex-1 rounded-lg border-2 border-red-300 bg-red-50 px-4 py-4 text-lg font-semibold text-red-700 transition-colors hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
						>
							🚩 {localize('Απάτη', 'Scam')}
						</button>
						<button
							type="button"
							onclick={() => choose(false)}
							class="flex-1 rounded-lg border-2 border-green-300 bg-green-50 px-4 py-4 text-lg font-semibold text-green-700 transition-colors hover:bg-green-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
						>
							✓ {localize('Νόμιμο', 'Legitimate')}
						</button>
					</div>
				{:else}
					<!-- Feedback / reveal -->
					<!-- Focused on answer, which reads it out; a live region inserted at the
					     same moment is announced unreliably, and twice when it is. -->
					<div class="space-y-4">
						<div
							bind:this={feedbackEl}
							tabindex="-1"
							class="flex items-center gap-2 rounded-lg p-3 font-bold focus-visible:outline-none {wasCorrect
								? 'bg-green-100 text-green-800'
								: 'bg-red-100 text-red-800'}"
						>
							{#if wasCorrect}
								<CheckCircle2 class="h-6 w-6" aria-hidden="true" /> {localize('Σωστά!', 'Correct!')}
							{:else}
								<XCircle class="h-6 w-6" aria-hidden="true" /> {localize('Λάθος.', 'Wrong.')}
							{/if}
							<span class="font-medium">
								{localize('Αυτό το μήνυμα είναι', 'This message is')}
								{card.isScam ? localize('ΑΠΑΤΗ', 'A SCAM') : localize('ΝΟΜΙΜΟ', 'LEGITIMATE')}.
							</span>
						</div>

						<div class="rounded-lg border border-slate-200 bg-white p-4">
							<p class="mb-2 font-semibold text-slate-800">
								{card.isScam
									? localize('Σημάδια που το προδίδουν:', 'Red flags:')
									: localize('Γιατί είναι ασφαλές:', 'Why it is safe:')}
							</p>
							<ul class="space-y-1.5">
								{#each card.redFlags as flag (flag)}
									<li class="flex gap-2 text-slate-700">
										<span class="mt-1 shrink-0 text-slate-400" aria-hidden="true">•</span>
										<span>{flag}</span>
									</li>
								{/each}
							</ul>
							<p class="mt-3 leading-relaxed text-slate-600">{card.explanation}</p>
							{#if card.takeaway}
								<p class="mt-3 flex gap-2 rounded-md bg-amber-50 p-3 text-amber-900">
									<Lightbulb class="h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
									<span class="font-medium">{card.takeaway}</span>
								</p>
							{/if}
						</div>
					</div>
				{/if}
			{/if}
		</CardContent>

		<CardFooter class="flex justify-between rounded-b-lg border-t bg-slate-50 p-6">
			{#if finished}
				<Button size="lg" class="h-12 text-lg" onclick={onBack}
					>{localize('Επιστροφή στις ασκήσεις', 'Back to exercises')}</Button
				>
			{:else}
				<Button variant="ghost" class="h-12 text-base" onclick={onBack}
					>{localize('Πίσω', 'Back')}</Button
				>
			{/if}
			{#if !finished && card && answer !== null}
				<Button size="lg" class="h-12 text-lg" onclick={next}>
					{isLast ? localize('Ολοκλήρωση', 'Finish') : localize('Επόμενο', 'Next')}
				</Button>
			{/if}
		</CardFooter>
	</Card>
</div>
