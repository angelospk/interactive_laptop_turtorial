<script lang="ts">
	import { appState } from '$lib/appState.svelte';
	import { Button } from '$lib/components/ui/button';
	import { toast } from 'svelte-sonner';
	import {
		Card,
		CardContent,
		CardHeader,
		CardTitle,
		CardDescription
	} from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { CheckCircle, XCircle } from '@lucide/svelte';
	import { localize } from '$lib/i18n/ui';

	type Challenge = {
		id: number;
		title: string;
		instruction: string;
		target: string;
		completed: boolean;
		progressValue: number;
		validateFn?: (input: string) => boolean;
	};

	let challenges = $state<Challenge[]>([
		{
			id: 1,
			title: localize('Το Όνομά μου', 'My Name'),
			instruction: localize("Γράψε τη λέξη 'καλημέρα'", "Type the word 'morning'"),
			target: localize('καλημέρα', 'morning'),
			completed: false,
			progressValue: 15
		},
		{
			id: 2,
			title: localize('Φώναξέ το', 'Shout It'),
			instruction: localize(
				"Γράψε τη λέξη 'ΕΛΛΑΔΑ' με κεφαλαία",
				"Type the word 'GREECE' in capitals"
			),
			target: localize('ΕΛΛΑΔΑ', 'GREECE'),
			completed: false,
			progressValue: 30
		},
		{
			id: 3,
			title: localize('Αθήνα (Shift)', 'Athens (Shift)'),
			instruction: localize(
				"Γράψε τη λέξη 'Αθήνα' (Shift + 'α')",
				"Type the word 'Athens' (Shift + 'a')"
			),
			target: localize('Αθήνα', 'Athens'),
			completed: false,
			progressValue: 40
		},
		{
			id: 4,
			title: localize('Ο Τονισμός', 'The Accent'),
			instruction: localize(
				"Γράψε τη λέξη 'παιδί' (πάτα πρώτα τον τόνο ';', μετά το 'ι')",
				"Type the word 'child' (press the accent key first, then 'i')"
			),
			target: localize('παιδί', 'child'),
			completed: false,
			progressValue: 60
		},
		{
			id: 5,
			title: localize('Ο Διορθωτής', 'The Fixer'),
			instruction: localize(
				"Διόρθωσε τη λέξη 'Καλημέρραα' σε 'Καλημέρα'",
				"Fix the word 'Mornning' to 'Morning'"
			),
			target: localize('Καλημέρα', 'Morning'),
			completed: false,
			progressValue: 75,
			validateFn: (input) => input === localize('Καλημέρα', 'Morning')
		},
		{
			id: 6,
			title: localize('Ο Δίγλωσσος', 'The Bilingual'),
			instruction: localize(
				"Γράψε 'Hello' (ίσως χρειαστεί να αλλάξεις γλώσσα με Alt+Shift)",
				"Type 'Hello' (you may need to switch language with Alt+Shift)"
			),
			target: 'Hello',
			completed: false,
			progressValue: 90
		},
		{
			id: 7,
			title: localize('Το Παπάκι', 'The Rubber Duck'),
			instruction: localize(
				"Γράψε το email 'test@example.com' (Shift + 2 για το '@')",
				"Type the email 'test@example.com' (Shift + 2 for '@')"
			),
			target: 'test@example.com',
			completed: false,
			progressValue: 100
		}
	]);

	let currentChallengeIndex = $state(0);
	let inputValue = $state('');
	let initialValueForCorrection = $state('');

	let currentChallenge = $derived(challenges[currentChallengeIndex]);
	let isCorrect = $derived(inputValue === currentChallenge.target);

	function setupCurrentChallenge() {
		inputValue = '';
		if (currentChallenge.id === 5) {
			// Correction challenge
			initialValueForCorrection = localize('Καλημέρραα', 'Mornning');
			inputValue = initialValueForCorrection;
		}
	}

	function checkAnswer() {
		let isValid = false;
		if (currentChallenge.validateFn) {
			isValid = currentChallenge.validateFn(inputValue);
		} else {
			isValid = isCorrect;
		}

		if (isValid) {
			currentChallenge.completed = true;
			toast.success(
				localize(
					`Άσκηση ${currentChallenge.id}: Επιτυχία!`,
					`Exercise ${currentChallenge.id}: Success!`
				)
			);
			appState.updateProgress('module2', currentChallenge.progressValue);

			if (currentChallengeIndex < challenges.length - 1) {
				currentChallengeIndex++;
				setupCurrentChallenge();
			} else {
				toast.info(
					localize(
						'Ολοκλήρωσες όλες τις ασκήσεις πληκτρολογίου!',
						'You finished all the typing exercises!'
					)
				);
			}
		} else {
			toast.error(localize('Δεν είναι σωστό. Προσπάθησε ξανά!', "That's not right. Try again!"));
		}
	}

	$effect(setupCurrentChallenge);
</script>

<Card class="mx-auto max-w-xl">
	<CardHeader>
		<CardTitle>{currentChallenge.id}. {currentChallenge.title}</CardTitle>
		<CardDescription>{currentChallenge.instruction}</CardDescription>
	</CardHeader>
	<CardContent>
		<div class="relative">
			<Input
				type="text"
				bind:value={inputValue}
				onkeydown={(e) => {
					if (e.key === 'Enter') checkAnswer();
				}}
				class={`p-6 text-xl ${isCorrect ? 'border-green-500' : ''} ${!isCorrect && inputValue.length > 0 ? 'border-red-500' : ''}`}
				placeholder={localize('Γράψε εδώ...', 'Type here...')}
				autocomplete="off"
				autocorrect="off"
				autocapitalize="off"
			/>
			<div class="absolute top-1/2 right-4 -translate-y-1/2">
				{#if isCorrect}
					<CheckCircle class="text-green-500" />
				{:else if inputValue.length > 0}
					<XCircle class="text-red-500" />
				{/if}
			</div>
		</div>

		<div class="mt-4 flex items-center justify-between">
			<div class="flex gap-1">
				{#each challenges as challenge, i (challenge.id)}
					<button
						class="h-4 w-4 rounded-full transition-colors"
						class:bg-green-500={challenge.completed}
						class:bg-blue-500={!challenge.completed && i === currentChallengeIndex}
						class:bg-slate-300={!challenge.completed && i !== currentChallengeIndex}
						onclick={() => {
							currentChallengeIndex = i;
							setupCurrentChallenge();
						}}
						title={challenge.title}
					></button>
				{/each}
			</div>
			<Button onclick={checkAnswer} disabled={!isCorrect}>{localize('Επόμενο', 'Next')}</Button>
		</div>
	</CardContent>
</Card>
