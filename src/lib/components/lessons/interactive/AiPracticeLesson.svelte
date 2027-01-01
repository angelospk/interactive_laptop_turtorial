<script lang="ts">
	import { tick } from 'svelte';
	import {
		ArrowUp,
		Check,
		ChevronDown,
		SendHorizontal,
		Sparkle,
		MessageSquarePlus,
		Mic,
		WandSparkles
	} from '@lucide/svelte';
	import type { Lesson } from '$lib/db/schema';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { dialogues, promptHint, type AssistantName } from '$lib/lessons/aiPractice';
	import LessonTemplate from '../LessonTemplate.svelte';

	let {
		lesson,
		onComplete,
		onBack
	}: { lesson: Lesson; onComplete: (score: number) => void; onBack: () => void } = $props();
	const name = $derived((lesson.config as { assistant: AssistantName }).assistant);
	const scene = $derived(dialogues[name]);
	const gemini = $derived(name === 'gemini');
	const practice = getPracticeFeedback();
	let stage = $state<'start' | 'check' | 'follow' | 'finish'>('start');
	let input = $state('');
	let hint = $state('');
	let prompt = $state('');
	let followup = $state('');
	let finished = $state(false);
	let dictating = $state(false);
	let dictationIssue = $state('');
	let mic = $state<HTMLButtonElement>();
	let transcript = $state<HTMLElement>();
	const misheardTime = $derived(gemini ? '19:00' : '07:00');
	const misheard = $derived(scene.example.replace(scene.correct, misheardTime));

	async function showDictation() {
		dictating = true;
		dictationIssue = '';
		hint = '';
		await tick();
		transcript?.focus();
	}
	async function closeDictation(useText: boolean) {
		dictating = false;
		if (useText) {
			input = scene.example;
			practice.progress();
		}
		await tick();
		(useText ? composer : mic)?.focus();
	}
	let composer = $state<HTMLTextAreaElement>();
	let heading = $state<HTMLElement>();
	const sample = $derived(stage === 'start' ? scene.example : scene.refinement);
	const instructions = $derived(
		stage === 'start'
			? scene.start
			: stage === 'check'
				? scene.check
				: stage === 'follow'
					? scene.follow
					: scene.finish
	);

	function advance(next: typeof stage) {
		stage = next;
		dictating = false;
		input = hint = '';
		practice.progress();
		tick().then(() => heading?.focus());
	}
	function send() {
		if ((stage !== 'start' && stage !== 'follow') || !input.trim()) return;
		hint = promptHint(input, name, stage === 'follow');
		if (hint) {
			practice.miss();
			composer?.focus();
			return;
		}
		if (stage === 'start') {
			prompt = input.trim();
			advance('check');
		} else {
			followup = input.trim();
			advance('finish');
		}
	}
	function choose(time: string) {
		if (time === scene.correct) advance('follow');
		else {
			hint = scene.retry;
			practice.miss();
		}
	}
	function reset() {
		prompt = followup = '';
		advance('start');
	}
	function complete() {
		if (finished || stage !== 'finish') return;
		finished = true;
		onComplete(100);
	}
</script>

<LessonTemplate {lesson} {onBack}>
	<article class="chat" class:gemini data-testid="ai-chat">
		<header>
			<h2>
				{#if gemini}<Sparkle
						class="text-blue-600"
						fill="currentColor"
						aria-hidden="true"
					/>{/if}{scene.name}
			</h2>
			<span class="practice">Προσομοίωση</span>
			{#if prompt}
				<button
					type="button"
					class="restart"
					onclick={reset}
					aria-label="Νέα συνομιλία από την αρχή"
					><MessageSquarePlus aria-hidden="true" /><span class="max-sm:sr-only">Νέα συνομιλία</span
					></button
				>
			{/if}
		</header>
		<div class="content">
			{#snippet source()}
				<blockquote><strong>{scene.sourceTitle}</strong> {scene.source}</blockquote>
			{/snippet}
			{#if !prompt}
				<h3 class="welcome">{gemini ? 'Πού θα πάμε σήμερα;' : 'Πώς μπορώ να βοηθήσω;'}</h3>
				<p class="notice">
					Δοκιμή με έτοιμες απαντήσεις. Τίποτα δεν στέλνεται. Αφήστε έξω τα προσωπικά στοιχεία.
				</p>
			{:else}
				<details>
					<summary>Η πρώτη ερώτησή σας <ChevronDown class="inline" aria-hidden="true" /></summary>
					<p class="user">{prompt}</p>
				</details>
				{#if followup}<details>
						<summary>Η πρώτη απάντηση <ChevronDown class="inline" aria-hidden="true" /></summary>
						<p>{scene.reply}</p>
					</details>
					<p class="user">{followup}</p>{/if}
				<div class="answer">
					<strong
						>{#if gemini}<Sparkle
								fill="currentColor"
								class="inline size-5 text-blue-600"
								aria-hidden="true"
							/>{/if}
						{scene.name}</strong
					>
					<p>{followup ? scene.revised : scene.reply}</p>
				</div>
			{/if}
			{@render source()}
			<section class="task">
				<h3 tabindex="-1" bind:this={heading}>
					<span
						>Βήμα {stage === 'start' ? 1 : stage === 'check' ? 2 : stage === 'follow' ? 3 : 4} από 4</span
					>{instructions}
				</h3>
				{#if dictating}
					<div class="dictation">
						<h4 tabindex="-1" bind:this={transcript}>Δοκιμή υπαγόρευσης</h4>
						<p class="notice">Το μικρόφωνο είναι κλειστό. Εδώ βλέπετε ένα παράδειγμα.</p>
						<p><strong>Είπατε</strong> «{scene.example}»</p>
						<p><strong>Το κινητό έγραψε</strong> «{misheard}»</p>
						<p>Ελέγξτε την ώρα. Ποια θα βάλετε στο μήνυμα;</p>
						<div class="choices">
							<button
								type="button"
								onclick={() => {
									dictationIssue =
										'Η υπαγόρευση άλλαξε την ώρα. Συγκρίνετε το κείμενο με αυτό που είπατε.';
									practice.miss();
								}}>Κρατώ {misheardTime}</button
							>
							<button
								type="button"
								data-coach="Συγκρίνετε τις δύο ώρες. Διορθώστε το κείμενο πριν το στείλετε."
								data-coach-clip="common.coach.check"
								onclick={() => closeDictation(true)}>Διορθώνω σε {scene.correct}</button
							>
						</div>
						<p role="status" class="hint">{dictationIssue}</p>
						<button class="cancel" type="button" onclick={() => closeDictation(false)}
							>Επιστροφή χωρίς αλλαγή</button
						>
					</div>
				{:else if stage === 'start' || stage === 'follow'}
					<button
						type="button"
						class="example"
						data-coach={!input.trim() || hint
							? 'Πατήστε το παράδειγμα για να μπει στο πλαίσιο. Μπορείτε να το αλλάξετε.'
							: undefined}
						data-coach-clip="common.coach.example"
						onclick={() => {
							input = sample;
							hint = '';
							composer?.focus();
						}}
					>
						<WandSparkles aria-hidden="true" class="size-5 shrink-0" />
						<span><strong>Χρήση παραδείγματος</strong> {sample}</span>
					</button>
					<form
						onsubmit={(event) => {
							event.preventDefault();
							send();
						}}
					>
						<textarea
							rows="2"
							maxlength="350"
							aria-label="Το μήνυμά σας"
							placeholder={gemini ? 'Ρωτήστε το Gemini' : 'Ρωτήστε οτιδήποτε'}
							autocomplete="off"
							spellcheck="false"
							bind:this={composer}
							bind:value={input}
							oninput={() => (hint = '')}
							onkeydown={(event) => {
								if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
									event.preventDefault();
									send();
								}
							}}
						></textarea>
						{#if stage === 'start' && !input.trim()}
							<button
								type="button"
								class="mic"
								bind:this={mic}
								title="Δοκιμή υπαγόρευσης χωρίς μικρόφωνο"
								aria-label="Δοκιμή υπαγόρευσης χωρίς μικρόφωνο"
								onclick={showDictation}><Mic aria-hidden="true" /></button
							>
						{/if}
						<button
							type="submit"
							class="send"
							disabled={!input.trim()}
							aria-label="Αποστολή στην άσκηση"
							data-coach={input.trim() && !hint
								? 'Διαβάστε το μήνυμα και πατήστε το βέλος.'
								: undefined}
							data-coach-clip="common.coach.send"
						>
							{#if gemini}<SendHorizontal aria-hidden="true" />{:else}<ArrowUp
									aria-hidden="true"
								/>{/if}
						</button>
					</form>
					{#if stage === 'start' && !input.trim()}
						<button type="button" class="dictation-link" onclick={showDictation}
							>Δοκιμάστε υπαγόρευση χωρίς ηχογράφηση</button
						>
					{/if}
				{:else if stage === 'check'}
					<div class="choices">
						{#each scene.choices as time (time)}
							<button
								type="button"
								data-coach={time === scene.correct
									? 'Δείτε την ώρα στο αρχικό κείμενο και πατήστε την ίδια ώρα.'
									: undefined}
								data-coach-clip="common.coach.check"
								onclick={() => choose(time)}>{time}</button
							>
						{/each}
					</div>
				{:else}
					<button
						type="button"
						class="complete"
						disabled={finished}
						data-coach={finished
							? undefined
							: 'Ελέγξτε τη διορθωμένη ώρα και ολοκληρώστε τη δοκιμή.'}
						data-coach-clip="common.coach.check"
						onclick={complete}
					>
						<Check aria-hidden="true" />{scene.accept}
					</button>
				{/if}
				<p role="status" class="hint">{hint}</p>
			</section>
			<details class="voice">
				<summary>Πώς μιλάω στην εφαρμογή;</summary>
				<p>
					{gemini
						? 'Ανοίξτε το Gemini. Πατήστε το μικρόφωνο, αν υπάρχει, και μιλήστε. Η ζωντανή συνομιλία Live είναι ξεχωριστή.'
						: 'Ανοίξτε το ChatGPT και επιλέξτε τη Φωνή δίπλα στο πλαίσιο. Πείτε «Απάντησέ μου στα ελληνικά». Τερματίστε τη συνομιλία όταν τελειώσετε.'}
				</p>
				<p>
					Δώστε άδεια μικροφώνου μόνο αν θέλετε. Αν η εφαρμογή δεν σας καταλάβει, γράψτε την
					ερώτηση. Εδώ το μικρόφωνο μένει κλειστό.
				</p>
			</details>
		</div>
	</article>
</LessonTemplate>

<style>
	.chat {
		--ink: #171717;
		--muted: #53575f;
		--subtle: #f2f3f5;
		--line: #c8cbd0;
		--accent: #191919;
		background: white;
		color: var(--ink);
		border: 1px solid #d6dbe2;
		border-radius: 1rem;
		max-width: 70rem;
		margin: auto;
		min-height: 100%;
		font-size: 1.125rem;
		line-height: 1.48;
		overflow-wrap: anywhere;
	}
	.gemini {
		--ink: #19232e;
		--accent: #0b57d0;
		--subtle: #ebf1fa;
		--line: #b6c4d6;
		background: #fbfcff;
	}
	header,
	h2,
	button,
	form,
	.choices {
		display: flex;
		align-items: center;
		gap: 0.65rem;
	}
	header {
		padding: 0.5rem 1rem;
		min-height: 4rem;
		border-block-end: 1px solid #dde1e6;
		flex-wrap: wrap;
	}
	h2 {
		font-size: 1.25rem;
		font-weight: 650;
	}
	.gemini h2 {
		color: #384c63;
		font-weight: 500;
	}
	.practice,
	.notice,
	details {
		font-size: 1rem;
		color: var(--muted);
	}
	.content {
		padding: clamp(0.65rem, 2vw, 1.5rem);
		max-width: 47rem;
		margin: auto;
		display: grid;
		gap: 0.85rem;
		grid-template-columns: minmax(0, 1fr);
	}
	.welcome {
		text-align: center;
		font-size: clamp(1.4rem, 3vw, 1.9rem);
		line-height: 1.25;
		font-weight: 600;
		padding-block-start: 0.5rem;
	}
	.gemini .welcome {
		color: #2653ae;
	}
	.notice {
		text-align: center;
		text-wrap: pretty;
	}
	blockquote {
		padding: 0.75rem 1rem;
		background: var(--subtle);
		border-inline-start: 4px solid #5b7d9d;
		border-radius: 0.2rem 0.7rem 0.7rem 0.2rem;
	}
	blockquote strong,
	.example strong,
	h3 span {
		display: block;
		font-size: 1rem;
	}
	.user {
		background: var(--subtle);
		border-radius: 1.3rem;
		padding: 0.7rem 1rem;
		margin-inline-start: auto;
		max-width: 90%;
		color: var(--ink);
	}
	.answer p,
	details p {
		white-space: pre-line;
	}
	.task {
		display: grid;
		gap: 0.7rem;
		grid-template-columns: minmax(0, 1fr);
	}
	h3 {
		font-weight: 550;
		scroll-margin-block: 6rem;
	}
	h3 span {
		color: #30547e;
	}
	button {
		min-height: 48px;
		min-width: 48px;
		justify-content: center;
		cursor: pointer;
		border-radius: 1.5rem;
		font: inherit;
		padding: 0.45rem 1rem;
	}
	.restart {
		margin-inline-start: auto;
		padding: 0.45rem;
	}
	.restart:hover,
	.example:hover,
	.choices button:hover {
		background: #e2edfa;
	}
	.example,
	.choices button {
		border: 1px solid #8698ac;
		text-align: start;
		padding: 0.55rem 0.95rem;
		color: #204b7d;
		border-radius: 1rem;
	}
	.example {
		align-items: flex-start;
		justify-content: flex-start;
	}
	.example :global(svg) {
		margin-top: 0.15rem;
	}
	form {
		border: 1px solid #8a9099;
		align-items: flex-end;
		border-radius: 1.6rem;
		box-shadow: 0 3px 12px #17314f12;
		padding: 0.55rem;
	}
	.gemini form {
		background: #edf2fa;
		border-color: #94a9c5;
	}
	textarea {
		flex: 1;
		min-width: 0;
		field-sizing: content;
		max-height: 12rem;
		resize: vertical;
		font: inherit;
		background: transparent;
		border: 0;
		padding: 0.3rem 0.6rem;
		color: inherit;
	}
	textarea::placeholder {
		color: #555c68;
	}
	.send,
	.complete {
		background: var(--accent);
		color: white;
		font-weight: 600;
	}
	.send {
		padding: 0;
		flex-shrink: 0;
	}
	.mic {
		color: var(--ink);
		border: 1px solid var(--line);
		padding: 0.45rem;
	}
	.dictation {
		display: grid;
		gap: 0.8rem;
		min-width: 0;
		background: var(--subtle);
		border-radius: 1rem;
		padding: 1rem;
	}
	.dictation h4 {
		font-weight: 650;
	}
	.dictation .notice {
		text-align: start;
	}
	.dictation-link,
	.cancel {
		color: #204b7d;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		font-size: 1rem;
		padding-inline: 0.2rem;
		justify-content: start;
	}
	@media (max-width: 29rem) {
		form {
			flex-wrap: wrap;
			justify-content: flex-end;
			gap: 0.45rem;
		}
		textarea {
			flex: 1 0 100%;
			width: 100%;
		}
	}
	.send:disabled {
		background: #dcdee2;
		color: #646973;
		cursor: default;
	}
	.choices {
		flex-wrap: wrap;
	}
	.choices button {
		min-width: 7rem;
		font-weight: 600;
	}
	.hint:not(:empty) {
		border-radius: 0.7rem;
		padding: 0.65rem;
		background: #fff2da;
		color: #753500;
	}
	.hint:empty {
		display: none;
	}
	summary {
		list-style: none;
		cursor: pointer;
		min-height: 48px;
		display: flex;
		align-items: center;
		gap: 0.4rem;
		color: #204b7d;
		font-weight: 550;
	}
	.voice summary {
		list-style: revert;
		display: list-item;
		padding-block: 0.65rem;
	}
	.voice p + p {
		margin-block-start: 0.5rem;
	}
	button:focus-visible,
	summary:focus-visible,
	textarea:focus-visible {
		outline: 3px solid #0b57d0;
		outline-offset: 3px;
	}
	@media (max-width: 450px) {
		header {
			padding: 0.35rem 0.65rem;
			gap: 0.45rem;
		}
		.chat {
			font-size: 1.05rem;
		}
		.practice {
			font-size: 0.95rem;
		}
		.content {
			gap: 0.65rem;
		}
	}
</style>
