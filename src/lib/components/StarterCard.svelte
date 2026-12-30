<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import type { ResumeLesson } from '$lib/resume';

	let {
		lesson,
		title,
		started
	}: {
		lesson: ResumeLesson;
		title: string;
		started: boolean;
	} = $props();

	const href = $derived(
		resolve('/modules/[id]/[lesson]', {
			id: lesson.moduleId,
			lesson: encodeURIComponent(lesson.lessonKey)
		})
	);
</script>

<section
	class="rounded-[20px] border border-hairline bg-card p-5 sm:p-8"
	aria-labelledby="starter-heading"
>
	<h2
		id="starter-heading"
		class="text-2xl leading-8 font-semibold text-foreground sm:text-3xl sm:leading-10"
	>
		{#if started}
			{localize('Συνεχίζουμε', 'Let’s keep going')}
		{:else}
			{localize('Ας ξεκινήσουμε', "Let's get started")}
		{/if}
	</h2>
	<p class="mt-2 text-lg leading-7 text-muted-foreground">
		{localize('Επόμενο: ', 'Next: ')}
		<strong class="font-medium text-foreground">«{title}»</strong>
	</p>

	<div class="mt-6 flex flex-col gap-3">
		<Button
			{href}
			class="key key-primary h-16 w-full justify-center gap-2 px-7 text-xl has-[>svg]:px-7"
			data-testid="starter-continue"
		>
			{#if started}
				{localize('Συνέχεια', 'Continue')}
			{:else}
				{localize('Ξεκινάμε', "Let's start")}
			{/if}
		</Button>
		<Button
			variant="outline"
			href={resolve('/playground')}
			class="key h-14 w-full justify-center gap-2 px-6 text-lg has-[>svg]:px-6"
		>
			{localize('Θέλω πρώτα να δοκιμάσω ελεύθερα', 'I want to try freely first')}
		</Button>
		<p class="text-base text-muted-foreground">
			{localize(
				'Εδώ δεν χαλάει τίποτα. Πάτα ό,τι θέλεις.',
				'Nothing can break here. Press whatever you like.'
			)}
		</p>
	</div>
</section>
