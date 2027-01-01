<script lang="ts">
	import { tick } from 'svelte';
	import { AlarmClock, Bell, MapPin, Check, MicOff } from '@lucide/svelte';
	import { localize } from '$lib/i18n/ui';
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	interface AssistantPhrase {
		id: string;
		text: string;
		correct?: boolean;
	}
	let {
		onEvent,
		intent,
		phrases = [],
		variant = 'android',
		coach = false
	}: {
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		intent: string;
		phrases?: AssistantPhrase[];
		variant?: MobileVariant;
		coach?: boolean;
	} = $props();

	const ios = $derived(variant === 'ios');
	const name = $derived(ios ? 'Siri' : 'Google Assistant');
	const task = $derived(intent === 'reminder' ? 'reminder' : intent === 'ask' ? 'ask' : 'alarm');
	const examples = $derived({
		alarm: {
			en: 'Set an alarm for 7 a.m.',
			prompt: localize(
				'Πώς θα ζητούσατε ξυπνητήρι για τις 7 το πρωί;',
				'How would you ask for a 7 a.m. alarm?'
			),
			icon: AlarmClock,
			result: '07:00',
			detail: localize('Ξυπνητήρι · πρωί', 'Alarm · morning'),
			wrong: localize(
				'Λείπει η ακριβής ώρα. Πείτε και αν είναι πρωί ή βράδυ.',
				'Give the exact time, including a.m. or p.m.'
			),
			alternative: localize(
				'Ανοίξτε Ρολόι → Ξυπνητήρι → +. Βάλτε 07:00 και πατήστε Αποθήκευση.',
				'Open Clock → Alarm → +. Set 07:00, then tap Save.'
			)
		},
		reminder: {
			en: 'Remind me to take my pill at 9 p.m.',
			prompt: localize(
				'Πώς θα ζητούσατε υπενθύμιση για το χάπι στις 9 το βράδυ;',
				'How would you ask for a pill reminder at 9 p.m.?'
			),
			icon: Bell,
			result: '21:00',
			detail: localize('Υπενθύμιση · χάπι', 'Reminder · pill'),
			wrong: localize(
				'Πείτε τι θέλετε να θυμηθείτε και ποια ώρα.',
				'Say what you want to remember and when.'
			),
			alternative: ios
				? localize(
						'Ανοίξτε Υπομνήσεις → Νέα υπόμνηση. Προσθέστε τίτλο, ημέρα και ώρα.',
						'Open Reminders → New Reminder. Add a title, date and time.'
					)
				: localize(
						'Στο Ημερολόγιο πατήστε +. Φτιάξτε μια εργασία με τίτλο, ημέρα και ώρα.',
						'In Calendar tap +. Create a task with a title, date and time.'
					)
		},
		ask: {
			en: 'Which pharmacies are open near me now?',
			prompt: localize(
				'Πώς θα βρείτε ποιο κοντινό φαρμακείο είναι ανοιχτό τώρα;',
				'How would you find a nearby pharmacy open now?'
			),
			icon: MapPin,
			result: localize('Φαρμακεία κοντά μου', 'Pharmacies nearby'),
			detail: localize(
				'Ελέγχω την εφημερία και τηλεφωνώ πριν πάω.',
				'Check the duty list and call before going.'
			),
			wrong: localize(
				'Ζητήστε φαρμακείο στην περιοχή σας, ανοιχτό τώρα.',
				'Ask for a nearby pharmacy that is open now.'
			),
			alternative: localize(
				'Δείτε τις σημερινές εφημερίες στον Φαρμακευτικό Σύλλογο της περιοχής σας. Επιβεβαιώστε με ένα τηλεφώνημα.',
				'Check today’s duty list with your local pharmacists’ association and call to confirm.'
			)
		}
	});
	const example = $derived(examples[task]);
	const choices: AssistantPhrase[] = $derived(
		phrases.length
			? phrases
			: [
					{ id: 'vague', text: localize('Ξυπνητήρι', 'Alarm') },
					{
						id: 'clear',
						text: localize('Βάλε ξυπνητήρι για τις 7 το πρωί', 'Set an alarm for 7 a.m.'),
						correct: true
					}
				]
	);
	let picked = $state<AssistantPhrase | null>(null);
	let finished = $state(false);
	let result = $state<HTMLElement>();
	let question = $state<HTMLElement>();
	function report(phrase: AssistantPhrase) {
		onEvent('mobile-assistant-command', { intent, phrase: phrase.text, correct: !!phrase.correct });
	}
	function choose(phrase: AssistantPhrase) {
		picked = phrase;
		if (phrase.correct) tick().then(() => result?.focus());
		else report(phrase);
	}
	function verify() {
		if (!picked?.correct || finished) return;
		finished = true;
		report(picked);
	}
	function retry() {
		picked = null;
		tick().then(() => question?.focus());
	}
</script>

<div
	class="assistant phone-text"
	class:ios
	data-testid="assistant-app"
	data-variant={variant}
	data-chrome={ios ? 'light-top' : 'dark-top'}
>
	<header>
		{#if ios}<span class="orb" aria-hidden="true"></span>{:else}<span
				class="dots"
				aria-hidden="true"><i></i><i></i><i></i><i></i></span
			>{/if}
		<h2>{name}</h2>
	</header>
	<p class="practice">
		<MicOff class="size-4 shrink-0" aria-hidden="true" />{localize(
			'Εξάσκηση χωρίς μικρόφωνο',
			'Practice without a microphone'
		)}
	</p>
	{#if picked?.correct}
		<h3 tabindex="-1" bind:this={result}>
			{localize('Παράδειγμα στα αγγλικά', 'Example in English')}
		</h3>
		<blockquote lang="en">{example.en}</blockquote>
		<div class="preview">
			<example.icon class="size-7" aria-hidden="true" />
			<strong>{example.result}</strong>
			<p>{example.detail}</p>
		</div>
		<p>
			{task === 'ask'
				? localize('Εδώ δεν γίνεται αναζήτηση τοποθεσίας.', 'Your location is not used here.')
				: localize(
						'Δείτε αν η ώρα είναι σωστή. Στο κινητό σας δεν αποθηκεύτηκε τίποτα.',
						'Check the time. Nothing was set on your phone.'
					)}
		</p>
		<p class="alternative">{example.alternative}</p>
		{#if phrases.length}
			<button
				class="verify"
				type="button"
				disabled={finished}
				onclick={verify}
				data-coach={coach && !finished
					? task === 'ask'
						? localize('Ελέγξτε την πηγή πριν ξεκινήσετε.', 'Check the source first.')
						: localize(
								'Συγκρίνετε την ώρα με αυτή που ζητήσατε.',
								'Compare the time with your request.'
							)
					: undefined}
				data-coach-clip="common.coach.check"
			>
				<Check class="size-5 shrink-0" aria-hidden="true" />
				{task === 'ask'
					? localize('Θα τηλεφωνήσω πρώτα', 'I will call first')
					: localize('Έλεγξα την ώρα', 'I checked the time')}
			</button>
		{/if}
		<button type="button" disabled={finished} onclick={retry}
			>{localize('Αλλαγή φράσης', 'Change phrase')}</button
		>
	{:else}
		<h3 tabindex="-1" bind:this={question}>{example.prompt}</h3>
		<p>
			{localize(
				'Επιλέξτε το νόημα στα ελληνικά. Θα δείτε τη φράση στα αγγλικά.',
				'Choose the meaning. You will see the English command.'
			)}
		</p>
		<div role="status">
			{#if picked}<p class="correction">{example.wrong}</p>{/if}
		</div>
		{#each choices as phrase (phrase.id)}
			<button
				type="button"
				aria-pressed={picked?.id === phrase.id}
				onclick={() => choose(phrase)}
				data-coach={coach && phrase.correct
					? picked
						? example.wrong
						: localize(
								'Διαλέξτε τη φράση που λέει ακριβώς τι θέλετε.',
								'Choose the phrase that says exactly what you want.'
							)
					: undefined}
				data-coach-clip="common.coach.phrase"
			>
				«{phrase.text}»
			</button>
		{/each}
	{/if}
	<details>
		<summary>{localize('Στο δικό σας κινητό', 'On your own phone')}</summary>
		{#if ios}
			<p>
				{localize(
					'Αν η Siri είναι ενεργή, κρατήστε πατημένο το πλαϊνό κουμπί ή το κουμπί Αφετηρίας σε παλιότερο iPhone. Η Siri δεν δέχεται ελληνικές εντολές. Η ελληνική υπαγόρευση στο πληκτρολόγιο είναι ξεχωριστή.',
					'If Siri is on, hold the side button or Home on older iPhones. Siri does not accept Greek commands. Greek keyboard dictation is separate.'
				)}
			</p>
		{:else}
			<p>
				{localize(
					'Σε παλιότερο Android μπορεί να έχετε τον Βοηθό Google. Σε νεότερο ανοίξτε το Gemini και γράψτε στα ελληνικά. Το «Hey Google» και ορισμένες εντολές δεν υποστηρίζονται στα ελληνικά.',
					'Older Android phones may use Google Assistant. On newer ones open Gemini and type. “Hey Google” and some actions are unavailable in Greek.'
				)}
			</p>
		{/if}
		{#if !picked?.correct}<p>{example.alternative}</p>{/if}
	</details>
</div>

<style>
	.assistant {
		--action: #1454a5;
		--border: #95afce;
		--panel: #fff;
		height: 100%;
		overflow: auto;
		background: #edf3fb;
		color: #142231;
		padding: calc(var(--sat, 1.8rem) + 0.8rem) 0.9rem calc(var(--sab, 1rem) + 0.9rem);
		line-height: 1.4;
		overflow-wrap: anywhere;
		overscroll-behavior: contain;
	}
	.ios {
		background: radial-gradient(ellipse at 50% 0%, #474267, transparent 58%), #161b2b;
		color: #fff;
		--panel: #303949;
		--border: #838fa8;
		--action: #fff;
	}
	header,
	.practice,
	button,
	.dots {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		justify-content: center;
	}
	h2 {
		font-size: 1.2em;
		font-weight: 600;
	}
	h3 {
		font-size: 1.1em;
		font-weight: 650;
		margin-block: 0.8rem 0.35rem;
	}
	p,
	.preview,
	details,
	blockquote {
		margin-top: 0.55rem;
	}
	.practice {
		font-size: 0.95em;
	}
	.dots {
		gap: 0.15rem;
		align-self: center;
	}
	i {
		display: block;
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 100%;
		background: #4285f4;
	}
	i:nth-child(2) {
		background: #db4437;
		transform: translateY(-0.3rem);
	}
	i:nth-child(3) {
		background: #f4b400;
	}
	i:nth-child(4) {
		background: #0f9d58;
		transform: translateY(0.25rem);
	}
	.orb {
		width: 2.2rem;
		height: 2.2rem;
		border-radius: 50%;
		background:
			radial-gradient(ellipse at 40% 60%, #fff 4%, transparent 55%),
			conic-gradient(#4effff, #a585ff, #f153c6, #2390fa, #4effff);
		box-shadow:
			0 0 15px #8fccff98,
			inset 0 0 5px white;
	}
	button,
	.preview,
	blockquote,
	.correction {
		margin-top: 0.65rem;
		background: var(--panel);
		border-radius: 1.1rem;
		padding: 0.65rem 0.8rem;
	}
	button {
		width: 100%;
		border: 1px solid var(--border);
		min-height: 52px;
		font-weight: 550;
		cursor: pointer;
	}
	button[aria-pressed='true'] {
		border: 2px solid currentColor;
	}
	button:focus-visible,
	summary:focus-visible {
		outline: 3px solid var(--action);
		outline-offset: 3px;
	}
	.verify {
		background: #1454a5;
		color: white;
	}
	.ios .verify {
		background: #badeff;
		color: #112039;
	}
	summary {
		cursor: pointer;
		min-height: 48px;
		color: var(--action);
		font-weight: 550;
		padding-block: 0.75rem;
	}
	.correction {
		background: #ffedc5;
		color: #623400;
	}
	.preview strong {
		display: block;
		font-size: 1.35em;
	}
	.preview :global(svg) {
		float: right;
	}
	.alternative {
		border-inline-start: 3px solid var(--border);
		padding-inline-start: 0.6rem;
	}
</style>
