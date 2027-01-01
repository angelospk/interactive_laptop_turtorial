<script lang="ts">
	import { tick } from 'svelte';
	import {
		ArrowLeft,
		ChevronLeft,
		ChevronDown,
		Reply,
		Forward,
		SendHorizontal,
		CircleArrowUp
	} from '@lucide/svelte';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { practiceInbox, type MailPracticeConfig } from '$lib/lessons/mailPractice';
	import { localize } from '$lib/i18n/ui';
	import type { Lesson } from '$lib/db/schema';
	import LessonTemplate from '../LessonTemplate.svelte';

	interface Props {
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
	}
	let { lesson, onComplete, onBack }: Props = $props();
	const config = $derived(lesson.config as unknown as MailPracticeConfig);
	const ios = $derived(config.variant === 'ios');
	const feedback = getPracticeFeedback();
	const mails = practiceInbox();
	const target = mails[1];
	const example = localize('Μου άρεσαν πολύ, ευχαριστώ!', 'I loved them, thank you!');
	type Screen = 'inbox' | 'message' | 'compose' | 'review' | 'sent';
	let screen = $state<Screen>('inbox');
	let mail = $state.raw(target);
	let details = $state(false);
	let menu = $state(false);
	let draft = $state('');
	let hint = $state('');
	let completed = $state(false);
	let heading: HTMLElement;
	const ready = $derived(!!draft.trim());
	const correct = $derived(mail === target);
	const inbox = localize('Εισερχόμενα', 'Inbox');
	const reply = localize('Απάντηση', 'Reply');
	const title = $derived(
		{
			inbox,
			message: mail.subject,
			compose: reply,
			review: localize('Έλεγχος πριν την αποστολή', 'Check before sending'),
			sent: localize('Το μήνυμα στάλθηκε στην Ελένη', 'Message sent to Eleni')
		}[screen]
	);

	function show(next: Screen) {
		screen = next;
		menu = false;
		hint = '';
		tick().then(() => heading?.focus());
	}
	function miss(reason: string) {
		hint = reason;
		feedback.miss();
	}
	function advance(next: Screen) {
		show(next);
		feedback.progress();
	}
	function open(item: typeof mail) {
		mail = item;
		details = false;
		show('message');
		if (item === target) feedback.progress();
		else
			miss(
				localize(
					'Πατήστε «Εισερχόμενα» και βρείτε τις φωτογραφίες της Ελένης.',
					'Go back to Inbox and find Eleni’s photos.'
				)
			);
	}
	function edit(value: string) {
		if (!ready && value.trim()) feedback.progress();
		draft = value;
		hint = '';
	}
	function finish() {
		if (completed) return;
		completed = true;
		onComplete(100);
	}
</script>

<LessonTemplate {lesson} {onBack}>
	<div class={['mail-lesson', { ios }]}>
		<div class="intro">
			<p class="eyebrow">{ios ? 'Mail · iPhone' : 'Gmail · Android'}</p>
			<p class="safe-note">
				{localize(
					'Προσομοίωση. Κανείς δεν θα λάβει μήνυμα.',
					'Practice only. Nobody will receive a message.'
				)}
			</p>
		</div>
		<div class="phone">
			<header class="app-header">
				{#if screen === 'message'}
					<button
						type="button"
						class="text-button"
						onclick={() => show('inbox')}
						data-coach={!correct ? localize('Πατήστε «Εισερχόμενα».', 'Press Inbox.') : undefined}
					>
						{#if ios}<ChevronLeft aria-hidden="true" />{:else}<ArrowLeft
								aria-hidden="true"
							/>{/if}{inbox}
					</button>
				{:else if screen === 'compose'}
					<button type="button" class="text-button" onclick={() => show('message')}
						><ChevronLeft aria-hidden="true" />{localize('Πίσω', 'Back')}</button
					>
				{/if}
				<h2 tabindex="-1" bind:this={heading}>{title}</h2>
			</header>
			<section class="screen-content">
				{#if screen === 'inbox'}
					<p>{config.prompt}</p>
					<div class="mail-list">
						{#each mails as item (item.address)}
							<button
								type="button"
								class="mail-row"
								onclick={() => open(item)}
								data-coach={item === target
									? localize(
											'Ανοίξτε τις φωτογραφίες της Ελένης.',
											'Open Eleni’s message about photos.'
										)
									: undefined}
							>
								{#if !ios}<span class="avatar" aria-hidden="true">{item.sender[0]}</span>{/if}
								<span class="mail-copy"
									><strong>{item.sender}</strong><span>{item.subject}</span>{#if ios}<span
											class="preview">{item.body}</span
										>{/if}</span
								>
								<time>{item.time}</time>
							</button>
						{/each}
					</div>
				{:else if screen === 'message'}
					<h3>{mail.sender}</h3>
					<button
						class="text-button"
						type="button"
						aria-expanded={details}
						data-coach-clip="common.coach.sender"
						data-coach={correct && !details
							? localize('Δείτε τις διευθύνσεις.', 'Show the addresses.')
							: undefined}
						onclick={() => {
							details = !details;
							menu = false;
							if (correct) {
								hint = '';
								if (details) feedback.progress();
							}
						}}
					>
						{ios ? localize('Προς εμένα', 'To me') : localize('προς εμένα', 'to me')}
						<ChevronDown aria-hidden="true" />
						{details ? localize('Απόκρυψη', 'Hide') : localize('Στοιχεία', 'Details')}
					</button>
					{#if details}
						<div class="details">
							<p>{localize('Από', 'From')} · {mail.address}</p>
							<p>{localize('Προς', 'To')} · alex@example.test</p>
						</div>
					{/if}
					<p class="message-body">{mail.body}</p>
					{#if correct}
						{#if !details}
							<p>
								{localize(
									'Ανοίξτε τα «Στοιχεία» για να δείτε ποιος έγραψε και ποιος έλαβε το μήνυμα.',
									'Open Details to see who sent and received the message.'
								)}
							</p>
						{:else if ios && !menu}
							<button
								type="button"
								class="text-button"
								data-coach={localize('Πατήστε το κυρτό βέλος.', 'Press the curved arrow.')}
								onclick={() => {
									menu = true;
									feedback.progress();
								}}
								><Reply aria-hidden="true" />{localize(
									'Επιλογές απάντησης',
									'Reply options'
								)}</button
							>
						{:else}
							<div class="actions">
								<button
									type="button"
									class="secondary"
									data-coach={localize('Πατήστε «Απάντηση».', 'Press Reply.')}
									onclick={() => advance('compose')}><Reply aria-hidden="true" />{reply}</button
								>
								<button
									type="button"
									class="secondary"
									onclick={() =>
										miss(
											localize(
												'Η «Προώθηση» στέλνει το αρχικό μήνυμα σε άλλον. Πατήστε «Απάντηση» για την Ελένη.',
												'Forward shares the original with someone else. Press Reply to write to Eleni.'
											)
										)}><Forward aria-hidden="true" />{localize('Προώθηση', 'Forward')}</button
								>
								{#if ios}<button
										type="button"
										class="text-button"
										onclick={() => {
											menu = false;
											hint = '';
										}}>{localize('Ακύρωση', 'Cancel')}</button
									>{/if}
							</div>
						{/if}
					{/if}
				{:else if screen === 'compose' || screen === 'review'}
					<p><strong>{localize('Προς', 'To')}</strong> · {mail.sender} &lt;{mail.address}&gt;</p>
					<p>Re: {mail.subject}</p>
					{#if screen === 'compose'}
						<label
							>{localize('Η απάντησή σας', 'Your reply')}
							<textarea
								value={draft}
								oninput={(e) => edit(e.currentTarget.value)}
								autocomplete="off"
								spellcheck="false"
								rows="3"
								data-coach={!ready
									? localize(
											'Γράψτε «Ευχαριστώ» ή βάλτε το παράδειγμα.',
											'Type “Thanks” or use the example.'
										)
									: undefined}
								data-coach-action="type"
							></textarea>
						</label>
						<p class="step-note">
							{localize('Μη γράψετε προσωπικά στοιχεία.', 'Leave out personal information.')}
						</p>
						<div class="actions">
							{#if !ready}<button type="button" class="secondary" onclick={() => edit(example)}
									>{localize('Βάλτε το παράδειγμα', 'Use example')} · «{example}»</button
								>{/if}
							<button
								type="button"
								class="primary"
								data-coach={ready ? localize('Πατήστε «Έλεγχος».', 'Press Review.') : undefined}
								onclick={() =>
									ready
										? advance('review')
										: miss(
												localize(
													'Γράψτε λίγες λέξεις ή βάλτε το παράδειγμα.',
													'Write a few words or use the example.'
												)
											)}>{localize('Έλεγχος', 'Review')}</button
							>
						</div>
					{:else}
						<p class="review-body">{draft}</p>
						<p>
							{localize(
								'Ελέγξτε τη διεύθυνση της Ελένης και το κείμενο. Στο κινητό σας η αποστολή μπορεί να γίνει αμέσως.',
								'Check Eleni’s address and your text. On your phone, Send may send immediately.'
							)}
						</p>
						<div class="actions">
							<button type="button" class="secondary" onclick={() => show('compose')}
								>{localize('Αλλαγή', 'Edit')}</button
							>
							<button
								type="button"
								class="primary"
								data-coach={localize('Πατήστε «Αποστολή».', 'Press Send.')}
								onclick={() => advance('sent')}
								>{#if ios}<CircleArrowUp aria-hidden="true" />{:else}<SendHorizontal
										aria-hidden="true"
									/>{/if}{localize('Αποστολή', 'Send')}</button
							>
						</div>
					{/if}
				{:else}
					<p>
						{localize(
							'Η απάντηση πήγε μόνο στην Ελένη μέσα στην προσομοίωση.',
							'Your reply went only to Eleni in the simulation.'
						)}
					</p>
					<button
						class="primary"
						type="button"
						disabled={completed}
						data-coach={!completed
							? localize('Πατήστε «Ολοκλήρωση».', 'Press Complete.')
							: undefined}
						onclick={finish}>{localize('Ολοκλήρωση', 'Complete')}</button
					>
				{/if}
				<p class="status" role="status">{hint}</p>
			</section>
		</div>
	</div>
</LessonTemplate>

<style>
	.mail-lesson {
		max-width: 31rem;
		margin: auto;
		font-size: 1.125rem;
		line-height: 1.45;
		overflow-wrap: anywhere;
		padding-block: 0.5rem 1rem;
	}
	.intro {
		text-align: center;
		margin-bottom: 0.75rem;
		color: var(--foreground);
	}
	.eyebrow,
	label,
	strong,
	h2,
	h3 {
		font-weight: 700;
	}
	.phone {
		background: white;
		color: #192333;
		border: 1px solid #8797ab;
		border-radius: 1.25rem;
		color-scheme: light;
	}
	.app-header {
		padding: 0.75rem;
		background: #e8f0fe;
		border-radius: 1.25rem 1.25rem 0 0;
	}
	h2,
	h3 {
		font-size: 1.25rem;
	}
	.ios .app-header {
		background: #f5f5f7;
		border-bottom: 1px solid #ccd1d9;
	}
	.ios h2 {
		font-size: 1.45rem;
	}
	.screen-content,
	.mail-list,
	.mail-copy {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.65rem;
	}
	.screen-content {
		padding: 0.85rem;
	}
	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-wrap: wrap;
		gap: 0.45rem;
		min-height: 48px;
		min-width: 48px;
		max-width: 100%;
		padding: 0.45rem 0.7rem;
		border-radius: 1.5rem;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	button:focus-visible,
	textarea:focus-visible {
		outline: 3px solid #874100;
		outline-offset: 2px;
	}
	button:hover {
		background: #e2edff;
	}
	.mail-row {
		display: flex;
		text-align: left;
		justify-content: flex-start;
		border-radius: 0.75rem;
		padding: 0.65rem 0.35rem;
		border-bottom: 1px solid #b7c3d3;
	}
	.mail-copy {
		flex: 1 1 9rem;
		gap: 0.1rem;
		font-weight: 400;
	}
	.avatar {
		display: grid;
		place-items: center;
		width: 2.4rem;
		height: 2.4rem;
		border-radius: 50%;
		background: #c9e6da;
		color: #154832;
	}
	.mail-row:nth-child(2) .avatar {
		background: #e5ddff;
		color: #452f7e;
	}
	.mail-row:last-child .avatar {
		background: #ffdfbc;
		color: #663a09;
	}
	time,
	.preview,
	.step-note {
		font-size: 1rem;
		color: #495767;
	}
	.ios .mail-row {
		border-radius: 0;
		align-items: flex-start;
	}
	.ios button {
		border-radius: 0.7rem;
	}
	.text-button {
		color: #094da3;
		justify-self: start;
	}
	.details,
	.review-body {
		padding: 0.65rem;
		background: #f1f5fb;
		border-radius: 0.5rem;
		white-space: pre-wrap;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}
	.secondary {
		border: 1px solid #56647a;
		color: #173c75;
	}
	.primary {
		background: #104fa9;
		color: white;
	}
	.primary:hover {
		background: #123a79;
	}
	textarea {
		display: block;
		width: 100%;
		min-width: 0;
		font: inherit;
		font-weight: 400;
		background: white;
		padding: 0.5rem;
		border: 2px solid #56647a;
		border-radius: 0.5rem;
		resize: vertical;
	}
	.status {
		color: #843900;
		font-weight: 600;
	}
	.status:empty {
		margin-top: -0.65rem;
	}
</style>
