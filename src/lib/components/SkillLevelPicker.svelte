<script lang="ts" module>
	import type { SkillLevel } from '$lib/localProgress.svelte';
	import { localize } from '$lib/i18n/ui';
	import Check from '@lucide/svelte/icons/check';

	export type SkillLevelOption = {
		level: SkillLevel;
		label: string;
		line: string;
	};

	export function skillLevelOptions(): SkillLevelOption[] {
		return [
			{
				level: 'new',
				label: localize('Ξεκινώ τώρα', 'I am just starting'),
				line: localize(
					'Ξεκινάμε από το μηδέν, ένα βήμα τη φορά.',
					'We start from zero, one step at a time.'
				)
			},
			{
				level: 'beginner',
				label: localize('Χρειάζομαι λίγη βοήθεια', 'I need some help'),
				line: localize(
					'Κάνω λίγα πράγματα, αλλά θέλω βοήθεια.',
					'I do a few things, but I want help.'
				)
			},
			{
				level: 'familiar',
				label: localize('Ξέρω τα βασικά', 'I know the basics'),
				line: localize('Θέλω να δω όλα τα μαθήματα.', 'I want to see all lessons.')
			}
		];
	}

	export function skillLevelLabel(level: SkillLevel): string {
		return skillLevelOptions().find((option) => option.level === level)?.label ?? level;
	}
</script>

<script lang="ts">
	let {
		current = null,
		onPick
	}: {
		current?: SkillLevel | null;
		onPick: (level: SkillLevel) => void;
	} = $props();

	const options = $derived(skillLevelOptions());
</script>

<div class="flex flex-col gap-3">
	{#each options as option (option.level)}
		<button
			type="button"
			onclick={() => onPick(option.level)}
			class="flex min-h-16 w-full flex-col items-start gap-1 rounded-[14px] border-2 bg-card px-4 py-3 text-left transition-colors hover:border-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
			class:border-brand={current === option.level}
			class:border-hairline={current !== option.level}
			aria-current={current === option.level ? 'true' : undefined}
			data-testid={`skill-level-${option.level}`}
		>
			<span
				class="flex w-full items-center justify-between gap-3 text-lg font-semibold text-foreground"
			>
				{option.label}
				{#if current === option.level}<Check
						class="size-6 shrink-0 text-brand"
						strokeWidth={2.25}
						aria-hidden="true"
					/>{/if}
			</span>
			{#if current === option.level}
				<span class="text-base font-medium text-brand">
					{localize('Το επίπεδό σου', 'Your level')}
				</span>
			{/if}
			<span class="text-base text-muted-foreground">{option.line}</span>
		</button>
	{/each}
</div>
