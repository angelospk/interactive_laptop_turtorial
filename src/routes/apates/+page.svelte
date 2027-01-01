<script lang="ts">
	import { resolve } from '$lib/i18n/paths';
	import LanguageToggle from '$lib/components/LanguageToggle.svelte';
	import TextSizeToggle from '$lib/components/TextSizeToggle.svelte';
	import { tick } from 'svelte';
	import ScamSpotterLesson from '$lib/components/lessons/interactive/ScamSpotterLesson.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { ShieldAlert, Mail, MessageSquare, MessageCircle, Phone } from 'lucide-svelte';
	import { localize } from '$lib/i18n/ui';
	import ShareChallenge from '$lib/components/ShareChallenge.svelte';

	let { data } = $props();

	// null = δείξε τη λίστα· αλλιώς ο δείκτης του τρέχοντος exercise
	let selected = $state<number | null>(null);
	let lastScore = $state<number | null>(null);
	// Το exercise που μόλις τελείωσε· μένει και μετά το handleBack που σβήνει το selected.
	let finishedIndex = $state<number | null>(null);

	const exercises = $derived(data.exercises);

	function start(i: number) {
		lastScore = null;
		finishedIndex = null;
		selected = i;
	}

	// The drill keeps its result on screen; the learner leaves it when done
	// reading, and the list then remembers the score.
	function handleComplete(score: number) {
		lastScore = score;
		finishedIndex = selected;
	}

	// Back on the list, the keyboard lands on the exercise they came from rather
	// than at the top of a page that was rebuilt under them.
	// Pre-filled with null: `bind:ref` refuses an undefined slot.
	let startButtons = $state<(HTMLElement | null)[]>(data.exercises.map(() => null));
	async function handleBack() {
		const from = selected;
		selected = null;
		await tick();
		if (from !== null) startButtons[from]?.focus();
	}

	const channelIcons = { email: Mail, sms: MessageSquare, viber: MessageCircle, phone: Phone };
	const channelTitles = {
		email: localize('Απάτες σε Email', 'Email scams'),
		sms: localize('Απάτες σε SMS & μηνύματα', 'SMS & message scams'),
		viber: localize('Απάτες σε Viber & μηνύματα', 'Viber & message scams'),
		phone: localize('Απάτες σε τηλεφωνικές κλήσεις', 'Phone call scams')
	};

	function channelOf(ex: (typeof exercises)[number]) {
		return (ex.config?.cards?.[0]?.channel ?? 'email') as keyof typeof channelIcons;
	}
	function iconFor(ex: (typeof exercises)[number]) {
		return channelIcons[channelOf(ex)] ?? Mail;
	}
	function titleFor(ex: (typeof exercises)[number]) {
		if (ex.id === 'module10-lesson14') {
			return localize('Μοιάζει με τη φωνή του εγγονιού μου', 'It sounds like my grandchild');
		}
		return channelTitles[channelOf(ex)] ?? localize('Απάτες', 'Scams');
	}
</script>

<svelte:head>
	<title>{localize('Απάτη ή Όχι; — Δωρεάν εξάσκηση', 'Scam or Not? — Free practice')}</title>
	<meta
		name="description"
		content={localize(
			'Εξασκηθείτε να ξεχωρίζετε τις ηλεκτρονικές απάτες σε email, SMS, Viber και τηλεφωνικές κλήσεις. Χωρίς λογαριασμό, δωρεάν.',
			'Practice telling scams (phishing) apart in emails and SMS. No account, free.'
		)}
	/>
</svelte:head>

{#if selected !== null}
	{#key selected}
		<ScamSpotterLesson
			lesson={exercises[selected]}
			onComplete={handleComplete}
			onBack={handleBack}
		/>
	{/key}
{:else}
	<div class="mx-auto max-w-2xl px-4 py-8 sm:px-6">
		<div class="mb-4 flex flex-wrap items-center justify-end gap-3">
			<TextSizeToggle /><LanguageToggle />
		</div>
		<div class="mb-6 flex items-center gap-3">
			<ShieldAlert class="h-9 w-9 text-indigo-700" />
			<h1 class="text-3xl font-bold">{localize('Απάτη ή Όχι;', 'Scam or Not?')}</h1>
		</div>

		<details
			class="mb-6 rounded-lg border border-indigo-300 bg-indigo-50 px-4 text-lg text-indigo-950"
		>
			<summary class="min-h-12 cursor-pointer py-3 font-semibold focus-visible:outline-2">
				{localize(
					'Πληρώσατε ήδη ή δώσατε στοιχεία; Δείτε τι να κάνετε',
					'Already paid or shared information? See what to do'
				)}
			</summary>
			<ol class="mb-4 list-decimal space-y-3 pl-6">
				<li>
					{localize(
						'Διακόψτε την επικοινωνία. Μη στείλετε άλλα χρήματα ή κωδικούς.',
						'Stop contact. Do not send more money or codes.'
					)}
				</li>
				<li>
					{localize(
						'Αν πληρώσατε ή δώσατε τραπεζικά στοιχεία, καλέστε αμέσως την τράπεζα στον αριθμό της κάρτας σας. Ζητήστε να ασφαλίσει τον λογαριασμό σας και ρωτήστε αν μπορεί να σταματήσει την πληρωμή.',
						'If you paid or shared bank details, call your bank immediately using the number on your card. Ask them to secure your account and check if they can stop the payment.'
					)}
				</li>
				<li>
					{localize(
						'Αν δώσατε κωδικό πρόσβασης, αλλάξτε τον από την επίσημη εφαρμογή. Αλλάξτε τον και όπου αλλού χρησιμοποιήσατε τον ίδιο κωδικό.',
						'If you shared a password, change it in the official app. Change it wherever else you used it.'
					)}
				</li>
				<li>
					{localize(
						'Κρατήστε τα μηνύματα, την ώρα της κλήσης και τυχόν αποδείξεις πληρωμής. Αναφέρετε το περιστατικό στην Αστυνομία.',
						'Keep the messages, the time of the call and any payment receipts. Report the incident to the police.'
					)}
				</li>
			</ol>
		</details>

		<p class="mb-6 text-lg leading-relaxed text-muted-foreground">
			{localize(
				'Κάθε μέρα φτάνουν ψεύτικα μηνύματα που προσπαθούν να σας ξεγελάσουν. Εδώ εξασκείστε να τα ξεχωρίζετε — ',
				'Every day fake messages try to trick you. Here you practice telling them apart — '
			)}<strong>{localize('δωρεάν και χωρίς λογαριασμό', 'free and with no account')}</strong
			>{localize(
				'. Διαβάστε κάθε μήνυμα και αποφασίστε: είναι απάτη ή νόμιμο;',
				'. Read each message and decide: is it a scam or legitimate?'
			)}
		</p>

		{#if lastScore !== null}
			<div class="mb-6 rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-green-800">
				<p role="status">
					{localize(
						'Μπράβο! Ολοκληρώσατε με σκορ ',
						'Well done! You completed it with a score of '
					)}<strong>{lastScore}%</strong>{localize(
						'. Δοκιμάστε ξανά ή κάντε την άλλη άσκηση.',
						'. Try again or do the other exercise.'
					)}
				</p>
				{#if finishedIndex !== null && exercises[finishedIndex]}
					{@const finished = exercises[finishedIndex]}
					<div class="mt-4 border-t border-green-300 pt-4">
						<ShareChallenge
							lessonId={finished.id}
							lessonTitle={titleFor(finished)}
							score={lastScore}
							durationSec={0}
						/>
					</div>
				{/if}
			</div>
		{/if}

		<div class="grid gap-4 sm:grid-cols-2">
			{#each exercises as ex, i (ex.id)}
				{@const Icon = iconFor(ex)}
				<Card class="transition-shadow hover:shadow-md">
					<CardHeader>
						<CardTitle class="flex items-center gap-2 text-xl">
							<Icon class="h-5 w-5 text-indigo-700" />
							{titleFor(ex)}
						</CardTitle>
					</CardHeader>
					<CardContent>
						<p class="mb-4 text-sm text-muted-foreground">
							{localize(
								`${ex.config?.cards?.length ?? 0} μηνύματα για εξάσκηση.`,
								`${ex.config?.cards?.length ?? 0} messages to practice.`
							)}
						</p>
						<Button bind:ref={startButtons[i]} class="h-12 w-full text-lg" onclick={() => start(i)}
							>{localize('Ξεκινήστε', 'Start')}</Button
						>
					</CardContent>
				</Card>
			{/each}
		</div>

		<p class="mt-8 text-center text-base text-muted-foreground">
			{localize('Θέλετε περισσότερο υλικό; Δείτε τη ', 'Want more material? See the ')}
			<a class="inline-block py-2 text-primary underline" href={resolve('/library')}
				>{localize('Βιβλιοθήκη Θεωρίας', 'Theory Library')}</a
			>.
		</p>
	</div>
{/if}
