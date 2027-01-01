<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { adviceFor } from '$lib/helperAdvice';
	import { computeHelperInsights, type InsightLesson, type StuckLesson } from '$lib/helperInsights';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import { localProgress } from '$lib/localProgress.svelte';
	import * as m from '$lib/paraglide/messages.js';
	import { describeGap, wholeDaysBetween } from '$lib/resume';

	let {
		lessons,
		skipId = null
	}: {
		lessons: readonly InsightLesson[];
		/** The lesson already offered in the hero above, so it is not repeated. */
		skipId?: string | null;
	} = $props();

	const messages = m as unknown as Record<string, (params?: Record<string, unknown>) => string>;

	const insights = $derived(computeHelperInsights(lessons, localProgress.progress, skipId));
	const hasProgress = $derived(
		insights.completed > 0 ||
			insights.averageScore !== null ||
			insights.practiceMs !== null ||
			insights.lastActiveAt !== null ||
			insights.stuck.length > 0
	);
	const gap = $derived(
		insights.lastActiveAt ? describeGap(wholeDaysBetween(insights.lastActiveAt, new Date())) : null
	);
	const practice = $derived(formatDuration(insights.practiceMs));

	function formatDuration(ms: number | null): string | null {
		if (ms === null) return null;
		if (ms < 60_000) return localize('λιγότερο από 1 λεπτό', 'less than 1 minute');
		const totalMinutes = Math.floor(ms / 60_000);
		const hours = Math.floor(totalMinutes / 60);
		const minutes = totalMinutes % 60;
		if (hours === 0) {
			return minutes === 1
				? localize('1 λεπτό', '1 minute')
				: localize(`${minutes} λεπτά`, `${minutes} minutes`);
		}
		const hourText =
			hours === 1 ? localize('1 ώρα', '1 hour') : localize(`${hours} ώρες`, `${hours} hours`);
		if (minutes === 0) return hourText;
		const minuteText =
			minutes === 1
				? localize('1 λεπτό', '1 minute')
				: localize(`${minutes} λεπτά`, `${minutes} minutes`);
		return localize(`${hourText} και ${minuteText}`, `${hourText} and ${minuteText}`);
	}

	function lessonTitle(lesson: InsightLesson): string {
		return messages[lesson.titleKey] ? messages[lesson.titleKey]() : lesson.lessonKey;
	}

	function lessonHref(lesson: InsightLesson): string {
		return resolve('/modules/[id]/[lesson]', {
			id: lesson.moduleId,
			lesson: encodeURIComponent(lesson.lessonKey)
		});
	}

	function reasonText(item: StuckLesson): string {
		if (item.reason === 'requested-help')
			return localize(
				'Ζήτησε να δει τα βήματα. Συνεχίστε μαζί από αυτή την άσκηση.',
				'They asked to see the steps. Continue with this exercise together.'
			);
		if (item.reason === 'unfinished')
			return localize(
				'Το ξεκίνησε ξανά, αλλά δεν το ολοκλήρωσε.',
				'They restarted it, but did not finish it.'
			);
		if (item.reason === 'guide-unknown')
			return localize(
				'Στον οδηγό είπε ότι δεν το ξέρει ακόμα.',
				'In the guide they said they do not know it yet.'
			);
		if (item.attempts >= 2)
			return localize(
				`Το έχει δοκιμάσει ${item.attempts} φορές και ακόμα δυσκολεύεται.`,
				`They have tried it ${item.attempts} times and still find it hard.`
			);
		return localize(
			'Το δοκίμασε μία φορά και δυσκολεύτηκε.',
			'They tried it once and found it hard.'
		);
	}
</script>

{#if localProgress.hydrated}
	<section
		class="mt-8 rounded-[14px] border border-hairline bg-card p-5 sm:p-6"
		aria-labelledby="helper-insights-heading"
		data-testid="helper-insights"
	>
		<h2 id="helper-insights-heading" class="text-2xl font-bold text-foreground sm:text-3xl">
			{localize('Πώς τα πάει', 'How it is going')}
		</h2>

		{#if !hasProgress}
			<p class="mt-3 text-base text-muted-foreground" data-testid="helper-empty">
				{localize(
					'Δεν υπάρχει ακόμα πρόοδος σε αυτή τη συσκευή. Ανοίξτε τη σελίδα στη συσκευή όπου γίνονται τα μαθήματα.',
					'There is no progress on this device yet. Open this page on the device where the lessons are done.'
				)}
			</p>
		{:else}
			<dl class="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
				<div>
					<dt class="text-base text-muted-foreground">{localize('Μαθήματα', 'Lessons')}</dt>
					<dd
						class="mt-1 text-2xl font-bold text-foreground tabular-nums"
						data-testid="insight-lessons"
					>
						{localize(
							`${insights.completed} από ${insights.total}`,
							`${insights.completed} of ${insights.total}`
						)}
					</dd>
				</div>
				{#if insights.averageScore !== null}
					<div>
						<dt class="text-base text-muted-foreground">
							{localize('Μέσο σκορ', 'Average score')}
						</dt>
						<dd
							class="mt-1 text-2xl font-bold text-foreground tabular-nums"
							data-testid="insight-average"
						>
							{insights.averageScore}%
						</dd>
					</div>
				{/if}
				{#if practice}
					<div>
						<dt class="text-base text-muted-foreground">
							{localize('Χρόνος εξάσκησης', 'Practice time')}
						</dt>
						<dd
							class="mt-1 text-2xl font-bold text-foreground tabular-nums"
							data-testid="insight-practice"
						>
							{practice}
						</dd>
					</div>
				{/if}
				{#if gap}
					<div>
						<dt class="text-base text-muted-foreground">
							{localize('Τελευταία φορά', 'Last time')}
						</dt>
						<dd
							class="mt-1 text-2xl font-bold text-foreground tabular-nums"
							data-testid="insight-last"
						>
							{gap}
						</dd>
					</div>
				{/if}
			</dl>

			<p class="mt-4 text-base text-muted-foreground" data-testid="helper-device-note">
				{localize(
					'Η πρόοδος μένει σε αυτή τη συσκευή. Αν ανοίξετε τη σελίδα σε άλλη συσκευή, δεν θα δείτε πρόοδο.',
					'Progress stays on this device. If you open this page on another device, you will not see any progress.'
				)}
			</p>

			{#if insights.stuck.length > 0}
				<div class="mt-8">
					<h3 class="text-xl font-bold text-foreground sm:text-2xl">
						{localize('Πού χρειάζεται βοήθεια', 'Where help is needed')}
					</h3>
					<p class="mt-1 text-base text-muted-foreground">
						{localize('Τι να δείτε μαζί σε 5 λεπτά', 'What to look at together in 5 minutes')}
					</p>

					<div class="mt-4 space-y-3">
						{#each insights.stuck as item (item.lesson.id)}
							<article
								class="rounded-[14px] border border-hairline bg-card p-4 sm:p-5"
								data-testid="stuck-card"
								data-lesson-id={item.lesson.id}
							>
								<h4 class="text-lg font-semibold text-foreground">
									{lessonTitle(item.lesson)}
								</h4>
								<p class="mt-1 text-base text-foreground" data-testid="stuck-reason">
									{reasonText(item)}
								</p>
								<p class="mt-2 text-base text-muted-foreground" data-testid="stuck-advice">
									{adviceFor(item.lesson.lessonType)}
								</p>
								<Button
									href={lessonHref(item.lesson)}
									class="shadow-soft mt-4 h-14 w-full justify-center rounded-2xl text-lg"
									data-testid={`stuck-open-${item.lesson.id}`}
								>
									{localize('Δείτε το μαζί', 'Look at it together')}
								</Button>
							</article>
						{/each}
					</div>
				</div>
			{:else}
				<p class="mt-8 text-base text-foreground" data-testid="helper-no-stuck">
					{localize(
						'Δεν βλέπουμε κάπου δυσκολία. Συνεχίστε με το μάθημα που προτείνουμε πιο πάνω.',
						'We do not see any difficulty anywhere. Continue with the lesson we suggest above.'
					)}
				</p>
			{/if}
		{/if}
	</section>
{/if}
