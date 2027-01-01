<script lang="ts">
	import {
		ArrowRight,
		Bell,
		Check,
		Flashlight,
		Image as ImageIcon,
		Mail,
		MessageCircle,
		ShieldCheck,
		MessageSquareText,
		Type,
		Video,
		Wifi
	} from '@lucide/svelte';
	import { localize } from '$lib/i18n/ui';
	import { resolve } from '$lib/i18n/paths';
	import { phoneAction, phoneLessons, type PhonePlatform } from '$lib/lessons/phoneLearning';
	import type { ResumeLesson, ResumeProgress } from '$lib/resume';
	import type { LessonMeta } from '$lib/content/catalog';

	let {
		lessons,
		platform,
		progress,
		last,
		lessonTitle
	}: {
		lessons: LessonMeta[];
		platform: PhonePlatform;
		progress: Record<string, ResumeProgress>;
		last: ResumeLesson | null;
		lessonTitle: (lesson: ResumeLesson) => string;
	} = $props();

	const items = $derived(phoneLessons(lessons, platform));
	const assistants = $derived(lessons.filter((l) => l.lessonType === 'ai-practice'));
	const icons = {
		'send-viber': MessageCircle,
		'viber-photo': ImageIcon,
		'font-size': Type,
		'mail-reply': Mail,
		'scam-sms': ShieldCheck,
		'assistant-alarm': Bell,
		'connect-wifi': Wifi,
		'quick-torch': Flashlight,
		'videocall-viber': Video
	};
	const unfinished = $derived(
		last &&
			progress[last.id]?.inProgress &&
			lessons.some(
				(l) =>
					l.id === last?.id &&
					(l.moduleId === platform ||
						l.lessonType === 'ai-practice' ||
						l.lessonType === 'scam-spotter' ||
						l.lessonType === 'gov-simulation' ||
						l.lessonType === 'health-simulation')
			)
			? last
			: null
	);
	const link = (lesson: ResumeLesson) =>
		resolve('/modules/[id]/[lesson]', { id: lesson.moduleId, lesson: lesson.lessonKey });
</script>

<section
	aria-labelledby="phone-start-title"
	class="rounded-2xl border border-hairline bg-card px-4 py-4 sm:p-6"
	data-testid="phone-start"
>
	<h2 id="phone-start-title" class="text-xl font-semibold text-foreground sm:text-2xl">
		{localize('Τι θέλετε να δοκιμάσετε στο κινητό;', 'What would you like to try on your phone?')}
	</h2>
	<p class="mt-1 mb-3 text-base leading-relaxed text-muted-foreground">
		{localize(
			'Τίποτα δεν στέλνεται. Οι ρυθμίσεις σας μένουν ίδιες.',
			'Practise by tapping. Messages and changes stay in this exercise.'
		)}
	</p>
	{#if unfinished}
		<a
			href={link(unfinished)}
			class="mb-2 flex min-h-14 items-center justify-between gap-2 rounded-xl bg-brand px-3 py-2 text-lg font-semibold text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
		>
			<span>{localize('Συνέχεια', 'Continue')} · {lessonTitle(unfinished)}</span>
			<ArrowRight class="size-5 shrink-0" aria-hidden="true" />
		</a>
	{/if}
	{#snippet row(item: LessonMeta)}
		{@const Icon =
			item.lessonType === 'ai-practice'
				? MessageSquareText
				: icons[item.lessonKey as keyof typeof icons]}
		{@const label =
			item.lessonType === 'ai-practice'
				? lessonTitle(item).replace(/^\d+\.\s+/, '')
				: phoneAction(item.lessonKey)}
		<a
			href={link(item)}
			class="flex min-h-16 items-center gap-3 border-t border-hairline py-3 text-lg leading-snug font-semibold text-brand hover:underline focus-visible:outline-3 focus-visible:outline-brand"
		>
			<Icon class="size-6 shrink-0" aria-hidden="true" />
			<span class="min-w-0 flex-1">{label}</span>
			{#if progress[item.id]?.completed}
				<Check class="size-6 shrink-0 text-emerald-800" aria-hidden="true" /><span class="sr-only"
					>{localize('Ολοκληρώθηκε', 'Completed')}</span
				>
			{:else}
				<ArrowRight class="size-5 shrink-0" aria-hidden="true" />
			{/if}
		</a>
	{/snippet}
	<a
		href={resolve('/playground')}
		class={[
			'mb-3 flex min-h-14 items-center justify-between gap-2 rounded-xl px-3 py-2 text-lg font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand',
			unfinished ? 'border border-brand text-brand' : 'bg-brand text-white'
		]}
	>
		{localize('Πρώτη δοκιμή με το δάχτυλο', 'Try tapping and scrolling')}
		<ArrowRight class="size-5 shrink-0" aria-hidden="true" />
	</a>
	{#each items.slice(0, 4) as item (item.id)}{@render row(item)}{/each}
	{#if items.length > 4}
		<details class="border-t border-hairline">
			<summary
				class="min-h-12 cursor-pointer py-3 text-base font-semibold text-brand focus-visible:outline-3 focus-visible:outline-brand"
				>{localize('Κι άλλα παραδείγματα', 'More examples')}</summary
			>
			{#each [...assistants, ...items.slice(4)] as item (item.id)}{@render row(item)}{/each}
		</details>
	{/if}
	<a
		class="inline-flex min-h-12 items-center gap-2 text-base font-medium text-brand underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-brand"
		href={resolve('/modules/[id]', { id: platform })}
	>
		{localize('Όλα τα μαθήματα για', 'All lessons for')}
		{platform === 'iphone' ? 'iPhone' : 'Android'}
	</a>
</section>
