<script lang="ts">
	import { ArrowDown, Check, RotateCcw, Type } from '@lucide/svelte';
	import { tick } from 'svelte';
	import { localize } from '$lib/i18n/ui';

	const days = [
		localize('Δευτέρα', 'Monday'),
		localize('Τρίτη', 'Tuesday'),
		localize('Τετάρτη', 'Wednesday'),
		localize('Πέμπτη', 'Thursday'),
		localize('Παρασκευή', 'Friday'),
		localize('Σάββατο', 'Saturday'),
		localize('Κυριακή', 'Sunday')
	];
	let picked = $state<number | null>(null);
	let larger = $state(false);
	let list = $state<HTMLDivElement>();
	let next = $state<HTMLButtonElement>();

	async function select(index: number) {
		picked = index;
		if (index === 5) {
			await tick();
			next?.focus();
		}
	}
	async function retry() {
		picked = null;
		larger = false;
		await tick();
		if (list) list.scrollTop = 0;
		list?.querySelector('button')?.focus();
	}
</script>

<section
	class="rounded-2xl border border-hairline bg-card p-4"
	aria-labelledby="touch-title"
	data-testid="touch-practice"
>
	<h2 id="touch-title" class="text-xl font-semibold">
		{localize('Η εκδρομή του Σαββάτου', 'The Saturday outing')}
	</h2>
	<p class="my-3 text-lg leading-relaxed">
		{localize(
			'Εδώ αλλάζει μόνο το παράδειγμα. Δοκιμάστε όσες φορές θέλετε.',
			'Only the example changes. Try as many times as you like.'
		)}
	</p>
	{#if picked !== 5}
		<p id="touch-task" class="mb-3 text-lg leading-snug font-semibold">
			{localize(
				'Σύρετε το δάχτυλο προς τα πάνω μέσα στη λίστα. Βρείτε το Σάββατο και πατήστε το.',
				'Swipe up inside the list. Find Saturday and tap it.'
			)}
		</p>
		<div
			aria-describedby="touch-task"
			bind:this={list}
			class="max-h-52 overflow-y-auto overscroll-contain rounded-xl border border-slate-400 bg-white"
		>
			{#each days as day, i (day)}
				<button
					type="button"
					class="block min-h-16 w-full border-b border-hairline px-4 py-3 text-left text-xl font-medium text-brand last:border-0 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-brand aria-pressed:bg-brand/10"
					aria-pressed={i === picked}
					onclick={() => select(i)}>{day}</button
				>
			{/each}
		</div>
		<p class="mt-2 flex items-center gap-2 text-base text-muted-foreground" role="status">
			<ArrowDown class="size-5 shrink-0" aria-hidden="true" />
			{picked === null
				? localize('Υπάρχουν κι άλλες ημέρες πιο κάτω.', 'There are more days below.')
				: localize(
						`Πατήσατε «${days[picked]}». Βρείτε το Σάββατο.`,
						`You tapped ${days[picked]}. Look for Saturday.`
					)}
		</p>
	{:else}
		<div
			class="mb-4 rounded-xl border border-hairline bg-desk px-4 py-3 leading-relaxed"
			class:text-2xl={larger}
			class:text-lg={!larger}
			data-testid="sample-event"
		>
			<strong class="block">{localize('Σάββατο · 10:00', 'Saturday · 10:00')}</strong>
			{localize('Συνάντηση στην πλατεία για την εκδρομή.', 'Meet in the square for the outing.')}
		</div>
		{#if !larger}
			<p class="mb-3 text-lg">
				{localize(
					'Βρήκατε το Σάββατο. Τώρα μεγαλώστε τα γράμματα της πρόσκλησης.',
					'You found Saturday. Now make the invitation text bigger.'
				)}
			</p>
		{/if}
		<button
			class="key key-primary flex min-h-14 w-full items-center justify-center gap-2 px-3 py-2 text-lg font-semibold"
			type="button"
			bind:this={next}
			aria-pressed={larger}
			onclick={() => (larger = !larger)}
		>
			<Type class="size-6 shrink-0" aria-hidden="true" />
			{larger
				? localize('Αρχικό μέγεθος', 'Original size')
				: localize('Μεγάλωμα κειμένου', 'Enlarge text')}
		</button>
		<p role="status" class="mt-3 text-lg leading-relaxed">
			{#if larger}<Check class="me-1 inline size-5 text-emerald-800" aria-hidden="true" />{localize(
					'Μεγαλώσατε το κείμενο. Για όλη τη σελίδα πατήστε «Μεγαλύτερα γράμματα» στο επάνω μέρος.',
					'You enlarged the text. To change the whole page, tap “Larger text” at the top.'
				)}{/if}
		</p>
		<button
			type="button"
			onclick={retry}
			class="mt-3 inline-flex min-h-12 items-center gap-2 font-semibold text-brand"
		>
			<RotateCcw class="size-5" aria-hidden="true" />{localize('Ξανά από την αρχή', 'Try again')}
		</button>
	{/if}
</section>
