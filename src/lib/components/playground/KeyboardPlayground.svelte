<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import { Check, Eraser, Sparkles } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { localize } from '$lib/i18n/ui';
	import LessonWizard from '../lessons/LessonWizard.svelte';
	import type { WizardStep } from '$lib/wizard/types';
	import {
		GREEK_KEY_ROWS,
		PRACTICE_PROMPTS,
		backspaceAtCursor,
		countCharacters,
		countWords,
		hasGreekTonos,
		insertAtCursor,
		matchesPrompt,
		resolveKeyId,
		resolveTypedKey,
		type GreekKeyDef
	} from './helpers';

	let text = $state('');
	let textarea = $state<HTMLTextAreaElement | null>(null);
	let caretStart = $state(0);
	let caretEnd = $state(0);
	let caretKnown = $state(false);

	let pressedKeys = $state<string[]>([]);
	let capsLock = $state(false);
	let shiftHeld = $state(false);
	let screenShift = $state(false);
	let screenTonosPending = $state(false);
	let used = $state({
		capitals: false,
		tonos: false,
		space: false,
		backspace: false,
		enter: false
	});
	let activePrompt = $state<string | null>(null);
	let area = $state<HTMLElement>();
	let wizard = $state<ReturnType<typeof LessonWizard>>();
	let wizardOpen = $state(false);
	const keyboardSteps: WizardStep[] = [
		{ id: 'type', target: 'pg-text', action: 'type', task: { type: 'pg-typed' } },
		{ id: 'enter', target: 'pg-key-Enter', action: 'press', task: { type: 'pg-enter' } }
	];

	const characters = $derived(countCharacters(text));
	const words = $derived(countWords(text));
	const upperMode = $derived((screenShift || shiftHeld) !== capsLock);

	const capitalsActive = $derived(shiftHeld || screenShift || capsLock);
	const tonosActive = $derived(
		screenTonosPending || pressedKeys.includes('Semicolon') || hasGreekTonos(text)
	);
	const spaceActive = $derived(pressedKeys.includes('Space'));
	const backspaceActive = $derived(pressedKeys.includes('Backspace'));
	const enterActive = $derived(pressedKeys.includes('Enter'));

	const capitalsUsed = $derived(used.capitals || capitalsActive);
	const tonosUsed = $derived(used.tonos || tonosActive);
	const spaceUsed = $derived(used.space || spaceActive);
	const backspaceUsed = $derived(used.backspace || backspaceActive);
	const enterUsed = $derived(used.enter || enterActive);

	const promptMatched = $derived(activePrompt ? matchesPrompt(text, activePrompt) : false);

	const flashTimers: Record<string, ReturnType<typeof setTimeout>> = {};

	function rememberCaret() {
		if (!textarea) return;
		caretStart = textarea.selectionStart ?? text.length;
		caretEnd = textarea.selectionEnd ?? caretStart;
		caretKnown = true;
	}

	function currentSelection() {
		if (!caretKnown) return { start: text.length, end: text.length };
		return {
			start: Math.min(caretStart, text.length),
			end: Math.min(caretEnd, text.length)
		};
	}

	async function focusTextareaAt(position: number) {
		await tick();
		textarea?.focus({ preventScroll: true });
		textarea?.setSelectionRange(position, position);
		caretStart = position;
		caretEnd = position;
		caretKnown = true;
	}

	async function refocusTextarea() {
		const { start, end } = currentSelection();
		await tick();
		textarea?.focus({ preventScroll: true });
		textarea?.setSelectionRange(start, end);
		caretStart = start;
		caretEnd = end;
		caretKnown = true;
	}

	async function applyEdit(edit: { value: string; cursor: number }) {
		text = edit.value;
		caretStart = edit.cursor;
		caretEnd = edit.cursor;
		caretKnown = true;
		if (edit.value.length > 0) wizard?.report({ type: 'pg-typed' });
		await focusTextareaAt(edit.cursor);
	}

	function flashKey(id: string) {
		if (!pressedKeys.includes(id)) pressedKeys = [...pressedKeys, id];
		const previous = flashTimers[id];
		if (previous) clearTimeout(previous);
		flashTimers[id] = setTimeout(() => {
			pressedKeys = pressedKeys.filter((key) => key !== id);
			delete flashTimers[id];
		}, 160);
	}

	function handleKeydown(event: KeyboardEvent) {
		const id = resolveKeyId(event.key, event.code);
		if (id === 'Enter') wizard?.report({ type: 'pg-enter' });

		if (id) {
			if (!pressedKeys.includes(id)) pressedKeys = [...pressedKeys, id];
			if (id === 'Space') used.space = true;
			else if (id === 'Backspace') used.backspace = true;
			else if (id === 'Enter') used.enter = true;
			else if (id === 'Semicolon') used.tonos = true;
			else if (id === 'ShiftLeft' || id === 'CapsLock') used.capitals = true;
		}

		if (event.key === 'Shift') {
			shiftHeld = true;
			used.capitals = true;
		}

		if (id === 'CapsLock' && !event.repeat) {
			// Browsers differ on whether getModifierState reports the old or new
			// lock state on this keydown; this covers both (and synthetic events).
			const reported =
				typeof event.getModifierState === 'function' ? event.getModifierState('CapsLock') : null;
			if (reported === null) capsLock = !capsLock;
			else capsLock = reported === capsLock ? !capsLock : reported;
		}

		// A physical key means the learner is typing on the real keyboard now,
		// so the on-screen Shift / tonos toggles should not linger.
		if (id && id !== 'Semicolon' && id !== 'ShiftLeft' && id !== 'CapsLock') {
			screenTonosPending = false;
			screenShift = false;
		}
	}

	function handleKeyup(event: KeyboardEvent) {
		const id = resolveKeyId(event.key, event.code);
		if (id) pressedKeys = pressedKeys.filter((key) => key !== id);
		if (event.key === 'Shift') shiftHeld = false;
	}

	function handleWindowBlur() {
		pressedKeys = [];
		shiftHeld = false;
	}

	async function pressKey(key: GreekKeyDef) {
		flashKey(key.id);

		if (key.action === 'shift') {
			screenShift = !screenShift;
			used.capitals = true;
			await refocusTextarea();
			return;
		}
		if (key.action === 'caps') {
			capsLock = !capsLock;
			used.capitals = true;
			await refocusTextarea();
			return;
		}
		if (key.action === 'tonos') {
			screenTonosPending = !screenTonosPending;
			used.tonos = true;
			await refocusTextarea();
			return;
		}

		const { start, end } = currentSelection();

		if (key.action === 'space') {
			used.space = true;
			await applyEdit(insertAtCursor(text, ' ', start, end));
			return;
		}
		if (key.action === 'enter') {
			used.enter = true;
			wizard?.report({ type: 'pg-enter' });
			await applyEdit(insertAtCursor(text, '\n', start, end));
			return;
		}
		if (key.action === 'backspace') {
			used.backspace = true;
			await applyEdit(backspaceAtCursor(text, start, end));
			return;
		}
		if (key.lower === undefined) return;

		const result = resolveTypedKey(key, {
			shift: screenShift || shiftHeld,
			capsLock,
			tonosPending: screenTonosPending
		});
		if (screenTonosPending) used.tonos = true;
		screenTonosPending = result.tonosPending;
		screenShift = false;
		await applyEdit(insertAtCursor(text, result.insert, start, end));
	}

	async function choosePrompt(prompt: string) {
		activePrompt = prompt;
		const end = text.length;
		caretStart = end;
		caretEnd = end;
		caretKnown = true;
		await focusTextareaAt(end);
	}

	async function clearText() {
		text = '';
		caretStart = 0;
		caretEnd = 0;
		caretKnown = false;
		screenShift = false;
		screenTonosPending = false;
		await tick();
		textarea?.focus({ preventScroll: true });
		textarea?.setSelectionRange(0, 0);
		caretStart = 0;
		caretEnd = 0;
		caretKnown = true;
	}

	function isKeyActive(key: GreekKeyDef): boolean {
		if (key.action === 'shift') {
			return shiftHeld || screenShift || pressedKeys.includes('ShiftLeft');
		}
		if (key.action === 'caps') return capsLock || pressedKeys.includes('CapsLock');
		if (key.action === 'tonos') return screenTonosPending || pressedKeys.includes('Semicolon');
		return pressedKeys.includes(key.id);
	}

	function isToggleKey(key: GreekKeyDef): boolean {
		return key.action === 'shift' || key.action === 'caps' || key.action === 'tonos';
	}

	function togglePressed(key: GreekKeyDef): boolean {
		if (key.action === 'shift') return screenShift;
		if (key.action === 'caps') return capsLock;
		if (key.action === 'tonos') return screenTonosPending;
		return false;
	}

	function keyFace(key: GreekKeyDef): string {
		if (!key.lower || !key.upper || key.lower === key.upper) return key.label;
		return upperMode ? key.upper : key.label;
	}

	onDestroy(() => {
		for (const timer of Object.values(flashTimers)) clearTimeout(timer);
	});
</script>

<svelte:window onkeydown={handleKeydown} onkeyup={handleKeyup} onblur={handleWindowBlur} />

<div class="relative flex flex-col gap-6" bind:this={area}>
	<div class="flex justify-end">
		<Button variant="outline" class="min-h-12" onclick={() => (wizardOpen = true)}>
			{localize('Δείξτε μου πώς', 'Show me how')}
		</Button>
	</div>
	<!-- Free typing area -->
	<section
		class="shadow-soft rounded-2xl border border-border bg-card p-5 sm:p-6"
		aria-labelledby="typing-heading"
	>
		<h2 id="typing-heading" class="text-xl font-bold text-foreground sm:text-2xl">
			{localize('Ελεύθερη πληκτρολόγηση', 'Free typing')}
		</h2>
		<p class="mt-2 text-lg leading-relaxed text-muted-foreground">
			{localize(
				'Γράψτε ό,τι θέλετε. Δεν υπάρχουν λάθη και δεν σας πιέζει κανένα χρονόμετρο.',
				'Type whatever you like. There are no mistakes and no timer.'
			)}
		</p>

		<label for="playground-typing" class="sr-only">
			{localize('Περιοχή ελεύθερης πληκτρολόγησης', 'Free typing area')}
		</label>
		<textarea
			bind:this={textarea}
			bind:value={text}
			id="playground-typing"
			rows="5"
			class="typing-area"
			placeholder={activePrompt
				? localize(`Γράψε εδώ: ${activePrompt}`, `Type here: ${activePrompt}`)
				: localize('Πατήστε εδώ και γράψτε ό,τι θέλετε…', 'Click here and type whatever you like…')}
			aria-describedby="typing-counter"
			autocapitalize="off"
			spellcheck="false"
			data-testid="typing-area"
			data-wizard-target="pg-text"
			onclick={rememberCaret}
			onfocus={rememberCaret}
			oninput={(event) => {
				rememberCaret();
				if ((event.currentTarget as HTMLTextAreaElement).value.length > 0)
					wizard?.report({ type: 'pg-typed' });
			}}
			onkeyup={rememberCaret}
			onselect={rememberCaret}
		></textarea>

		<div class="mt-3 flex flex-wrap items-center justify-between gap-3">
			<p
				id="typing-counter"
				class="text-lg font-medium text-muted-foreground"
				data-testid="typing-counter"
			>
				{localize('Χαρακτήρες:', 'Characters:')}
				<strong class="text-foreground tabular-nums">{characters}</strong>
				<span class="mx-1" aria-hidden="true">·</span>
				{localize('Λέξεις:', 'Words:')}
				<strong class="text-foreground tabular-nums">{words}</strong>
			</p>
			<button
				type="button"
				class="key clear-btn inline-flex min-h-12 items-center justify-center gap-2 px-5 text-base font-semibold"
				disabled={text.length === 0}
				data-testid="clear-typing"
				onclick={clearText}
			>
				<Eraser class="h-5 w-5 shrink-0" strokeWidth={1.75} />
				{localize('Καθαρισμός', 'Clear')}
			</button>
		</div>

		<div class="mt-6">
			<div class="mb-2 flex items-center gap-2">
				<Sparkles class="h-5 w-5 shrink-0 text-brand" strokeWidth={1.75} />
				<p class="text-base font-bold text-foreground">
					{localize('Δοκίμασε μία από τις προτάσεις:', 'Try one of these prompts:')}
				</p>
			</div>
			<div
				class="flex flex-wrap gap-2"
				role="group"
				aria-label={localize('Προτάσεις για πληκτρολόγηση', 'Typing prompts')}
			>
				{#each PRACTICE_PROMPTS as prompt, i (prompt)}
					<button
						type="button"
						class="prompt-chip inline-flex min-h-12 items-center gap-2 rounded-full border-2 px-4 py-2 text-lg font-semibold"
						class:chip-active={activePrompt === prompt}
						data-testid="prompt-chip-{i}"
						onclick={() => choosePrompt(prompt)}
					>
						{#if activePrompt === prompt}
							<Check class="h-4 w-4 shrink-0" strokeWidth={2.5} />
						{/if}
						{prompt}
					</button>
				{/each}
			</div>

			{#if activePrompt}
				<div
					class="prompt-target mt-3 rounded-2xl border-2 px-4 py-3"
					class:matched={promptMatched}
					role="status"
					aria-live="polite"
					data-testid="prompt-feedback"
				>
					<p class="text-base font-semibold text-muted-foreground">
						{localize('Δοκίμασε να γράψεις:', 'Try typing:')}
					</p>
					<p class="text-xl font-bold text-foreground">{activePrompt}</p>
					{#if promptMatched}
						<p class="mt-2 flex items-center gap-2 text-lg font-bold text-success">
							<Check class="h-5 w-5 shrink-0" strokeWidth={2.5} />
							{localize('Μπράβο! Το έγραψες!', 'Well done! You typed it!')}
						</p>
					{:else}
						<p class="mt-1 text-base text-muted-foreground">
							{localize(
								'Πάρε τον χρόνο σου. Δοκίμασε όσες φορές θέλεις.',
								'Take your time. Try as many times as you like.'
							)}
						</p>
					{/if}
				</div>
			{/if}
		</div>
	</section>

	<!-- Visual Greek keyboard and live indicators -->
	<section
		class="shadow-soft rounded-2xl border border-border bg-card p-5 sm:p-6"
		aria-labelledby="keyboard-heading"
	>
		<div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
			<h2 id="keyboard-heading" class="text-xl font-bold text-foreground sm:text-2xl">
				{localize('Ελληνικό πληκτρολόγιο', 'Greek keyboard')}
			</h2>
			<p class="text-base text-muted-foreground">
				{localize(
					'Πατήστε τα πλήκτρα στον υπολογιστή ή εδώ στην οθόνη.',
					'Press keys on your computer or here.'
				)}
			</p>
		</div>

		<ul
			class="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
			aria-label={localize('Ζωντανές ενδείξεις πλήκτρων', 'Live key indicators')}
		>
			<li
				class="badge"
				class:active={capitalsActive}
				class:used={capitalsUsed}
				data-testid="badge-capitals"
				data-pressed={capitalsActive ? 'true' : 'false'}
				data-used={capitalsUsed ? 'true' : 'false'}
			>
				<span class="badge-mark" aria-hidden="true"
					>{capitalsActive ? '●' : capitalsUsed ? '✓' : '○'}</span
				>
				<span>
					<strong>{localize('Κεφαλαία', 'Capitals')}</strong>
					<span class="badge-hint"> (Shift / Caps Lock)</span>
				</span>
			</li>
			<li
				class="badge"
				class:active={tonosActive}
				class:used={tonosUsed}
				data-testid="badge-tonos"
				data-pressed={tonosActive ? 'true' : 'false'}
				data-used={tonosUsed ? 'true' : 'false'}
			>
				<span class="badge-mark" aria-hidden="true"
					>{tonosActive ? '●' : tonosUsed ? '✓' : '○'}</span
				>
				<span>
					<strong>{localize('Τόνος', 'Tonos')}</strong>
					<span class="badge-hint"> (; + φωνήεν)</span>
				</span>
			</li>
			<li
				class="badge"
				class:active={spaceActive}
				class:used={spaceUsed}
				data-testid="badge-space"
				data-pressed={spaceActive ? 'true' : 'false'}
				data-used={spaceUsed ? 'true' : 'false'}
			>
				<span class="badge-mark" aria-hidden="true"
					>{spaceActive ? '●' : spaceUsed ? '✓' : '○'}</span
				>
				<span>
					<strong>{localize('Διάστημα', 'Space')}</strong>
					<span class="badge-hint"> (Space)</span>
				</span>
			</li>
			<li
				class="badge"
				class:active={backspaceActive}
				class:used={backspaceUsed}
				data-testid="badge-backspace"
				data-pressed={backspaceActive ? 'true' : 'false'}
				data-used={backspaceUsed ? 'true' : 'false'}
			>
				<span class="badge-mark" aria-hidden="true"
					>{backspaceActive ? '●' : backspaceUsed ? '✓' : '○'}</span
				>
				<span>
					<strong>{localize('Σβήσιμο', 'Backspace')}</strong>
					<span class="badge-hint"> (Backspace)</span>
				</span>
			</li>
			<li
				class="badge"
				class:active={enterActive}
				class:used={enterUsed}
				data-testid="badge-enter"
				data-pressed={enterActive ? 'true' : 'false'}
				data-used={enterUsed ? 'true' : 'false'}
			>
				<span class="badge-mark" aria-hidden="true"
					>{enterActive ? '●' : enterUsed ? '✓' : '○'}</span
				>
				<span>
					<strong>{localize('Νέα γραμμή', 'New line')}</strong>
					<span class="badge-hint"> (Enter)</span>
				</span>
			</li>
		</ul>

		<div
			class="kbd-scroll"
			role="group"
			aria-label={localize('Πληκτρολόγιο εξάσκησης', 'Practice keyboard')}
		>
			{#each GREEK_KEY_ROWS as row (row[0].id)}
				<div class="kbd-row">
					{#each row as key (key.id)}
						{@const active = isKeyActive(key)}
						<button
							type="button"
							class="key kbd-key"
							class:active
							data-testid="key-{key.id}"
							data-wizard-target={key.id === 'Enter' ? 'pg-key-Enter' : undefined}
							data-pressed={active ? 'true' : 'false'}
							aria-pressed={isToggleKey(key) ? togglePressed(key) : undefined}
							onclick={() => pressKey(key)}
						>
							<span class="kbd-label">{keyFace(key)}</span>
							{#if key.sublabel}
								<span class="kbd-sub">{key.sublabel}</span>
							{/if}
						</button>
					{/each}
				</div>
			{/each}
		</div>

		<p class="mt-3 text-base text-muted-foreground">
			{localize(
				'Όταν πατάς ένα πλήκτρο, ανάβει αμέσως πάνω στο πληκτρολόγιο. Μπορείς να πατήσεις και τα πλήκτρα με το ποντίκι.',
				'When you press a key, it lights up right away on the keyboard. You can click keys with the mouse too.'
			)}
		</p>
	</section>
	<LessonWizard bind:this={wizard} bind:open={wizardOpen} container={area} steps={keyboardSteps} />
</div>

<style>
	button:focus-visible {
		outline: 3px solid var(--brand);
		outline-offset: 2px;
	}

	.typing-area {
		box-sizing: border-box;
		width: 100%;
		min-height: 10rem;
		margin-top: 1rem;
		padding: 1rem;
		border: 2px solid oklch(0.47 0.03 257 / 0.55);
		border-radius: 1rem;
		background-color: var(--card);
		color: var(--foreground);
		font-family: inherit;
		font-size: 1.4rem;
		line-height: 1.6;
		resize: vertical;
	}
	.typing-area::placeholder {
		color: oklch(0.47 0.03 257 / 0.8);
	}
	.typing-area:focus-visible {
		border-color: var(--brand);
		outline: 3px solid oklch(0.47 0.165 259 / 0.35);
		outline-offset: 2px;
	}

	.prompt-chip {
		border-color: oklch(0.47 0.165 259 / 0.3);
		background-color: oklch(0.47 0.165 259 / 0.06);
		color: var(--brand);
		font-family: inherit;
		cursor: pointer;
		transition:
			background-color 150ms cubic-bezier(0.22, 1, 0.36, 1),
			border-color 150ms cubic-bezier(0.22, 1, 0.36, 1),
			color 150ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.prompt-chip:hover {
		background-color: oklch(0.47 0.165 259 / 0.12);
	}
	.prompt-chip.chip-active {
		border-color: var(--brand-edge);
		background-color: var(--brand);
		color: var(--brand-foreground);
	}
	.prompt-chip.chip-active:hover {
		background-color: oklch(0.43 0.16 259);
	}

	.prompt-target {
		border-color: oklch(0.47 0.165 259 / 0.25);
		background-color: oklch(0.97 0.015 259);
		transition:
			border-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
			background-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.prompt-target.matched {
		border-color: oklch(0.48 0.11 155 / 0.5);
		background-color: oklch(0.96 0.03 155);
	}

	.badge {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		min-height: 3rem;
		padding: 0.45rem 0.8rem;
		border: 2px solid var(--border);
		border-radius: 0.9rem;
		background-color: var(--card);
		color: var(--muted-foreground);
		font-size: 1rem;
		line-height: 1.25;
		transition:
			background-color 150ms cubic-bezier(0.22, 1, 0.36, 1),
			border-color 150ms cubic-bezier(0.22, 1, 0.36, 1),
			color 150ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.badge strong {
		font-weight: 700;
	}
	.badge-hint {
		font-weight: 500;
	}
	.badge-mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.25rem;
		flex-shrink: 0;
		font-size: 0.95rem;
	}
	.badge.used {
		border-color: oklch(0.48 0.11 155 / 0.45);
		background-color: oklch(0.96 0.03 155);
		color: var(--success);
	}
	.badge.active {
		border-color: var(--brand);
		background-color: var(--brand);
		color: var(--brand-foreground);
	}

	.kbd-scroll {
		box-sizing: border-box;
		overflow-x: auto;
		padding: 0.75rem;
		border: 1px solid var(--hairline);
		border-radius: 1rem;
		background-color: var(--desk);
	}
	.kbd-row {
		display: flex;
		gap: 0.3rem;
		min-width: 30.5rem;
	}
	.kbd-row + .kbd-row {
		margin-top: 0.3rem;
	}
	.kbd-key {
		flex: 1 1 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.05rem;
		min-width: 0;
		min-height: 2.9rem;
		padding: 0.2rem 0.15rem;
		font-family: inherit;
		line-height: 1.15;
		cursor: pointer;
	}
	.kbd-label {
		font-size: 1.1rem;
		font-weight: 700;
	}
	.kbd-sub {
		font-size: 0.68rem;
		font-weight: 600;
		white-space: nowrap;
		opacity: 0.78;
	}
	.kbd-key.active {
		--key-face: var(--brand);
		--key-edge: var(--brand-edge);
		--key-border: var(--brand-edge);
		color: var(--brand-foreground);
	}
	.kbd-key.active .kbd-sub {
		opacity: 0.9;
	}
</style>
