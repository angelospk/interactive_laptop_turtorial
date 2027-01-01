<script lang="ts">
	import { localize } from '$lib/i18n/ui';
	import { fitFlyout } from './fitFlyout';

	/**
	 * The flyout behind the taskbar clock: today's full date and a month
	 * calendar, like Windows 11. Display only — a lesson never asks for it,
	 * but a learner who clicks the clock (everyone does) should see what
	 * Windows shows there instead of nothing.
	 */
	let { now = new Date() } = $props<{ now?: Date }>();

	const WEEKDAYS = [
		localize('Δε', 'Mon'),
		localize('Τρ', 'Tue'),
		localize('Τε', 'Wed'),
		localize('Πε', 'Thu'),
		localize('Πα', 'Fri'),
		localize('Σα', 'Sat'),
		localize('Κυ', 'Sun')
	];
	const locale = localize('el-GR', 'en-US');

	const year = $derived(now.getFullYear());
	const month = $derived(now.getMonth());
	const today = $derived(now.getDate());

	// Monday-first grid: leading blanks, then 1..n.
	const cells = $derived.by(() => {
		const first = new Date(year, month, 1).getDay(); // 0 = Sunday
		const lead = (first + 6) % 7;
		const days = new Date(year, month + 1, 0).getDate();
		const out: (number | null)[] = Array(lead).fill(null);
		for (let d = 1; d <= days; d++) out.push(d);
		while (out.length % 7) out.push(null);
		return out;
	});

	const monthLabel = $derived(now.toLocaleDateString(locale, { month: 'long', year: 'numeric' }));
	const fullDate = $derived(
		now.toLocaleDateString(locale, {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		})
	);
</script>

<!-- stops click from reaching the backdrop -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
	class="absolute right-2 bottom-14 z-50 w-88 max-w-[calc(100%-1rem)] overflow-y-auto rounded-xl border border-(--win-line) bg-(--win-flyout) p-4 [font-family:Segoe_UI,system-ui,sans-serif] text-(--win-text) shadow-2xl backdrop-blur-xl"
	role="dialog"
	aria-label={localize('Ημερολόγιο', 'Calendar')}
	tabindex="-1"
	data-testid="calendar-flyout"
	onclick={(e) => e.stopPropagation()}
	{@attach fitFlyout}
>
	<p class="text-3xl font-light tabular-nums">
		{now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
	</p>
	<p
		class="mb-3 border-b border-(--win-line) pb-3 text-[0.9375rem] text-(--win-accent) first-letter:uppercase"
	>
		{fullDate}
	</p>

	<div
		class="mb-2 flex items-center justify-between text-[0.9375rem] font-semibold first-letter:uppercase"
	>
		<span>{monthLabel}</span>
	</div>
	<div class="grid grid-cols-7 gap-y-0.5 text-center text-sm">
		{#each WEEKDAYS as d (d)}
			<span class="py-1 text-(--win-text-2)">{d}</span>
		{/each}
		{#each cells as day, i (i)}
			<span
				class="mx-auto flex h-9 w-9 items-center justify-center rounded-full tabular-nums {day ===
				today
					? 'bg-(--win-accent) font-semibold text-(--win-on-accent)'
					: 'text-(--win-text)'}"
				aria-current={day === today ? 'date' : undefined}
			>
				{day ?? ''}
			</span>
		{/each}
	</div>
</div>
