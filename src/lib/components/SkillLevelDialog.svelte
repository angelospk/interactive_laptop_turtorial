<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import SkillLevelPicker from '$lib/components/SkillLevelPicker.svelte';
	import { trackEvent } from '$lib/analytics';
	import { localize } from '$lib/i18n/ui';
	import { localProgress, type SkillLevel } from '$lib/localProgress.svelte';

	let { open = $bindable(false) }: { open?: boolean } = $props();

	function pick(level: SkillLevel) {
		localProgress.setSkillLevel(level);
		trackEvent('level_selected', { level });
		open = false;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="max-h-[calc(100dvh-1rem)] max-w-2xl overflow-y-auto p-4 sm:p-6"
		interactOutsideBehavior="close"
		escapeKeydownBehavior="close"
		showCloseButton
	>
		<Dialog.Header>
			<Dialog.Title class="text-2xl">
				{localize('Πόσο εξοικειωμένος νιώθεις;', 'How familiar do you feel?')}
			</Dialog.Title>
			<Dialog.Description class="text-base">
				{localize(
					'Για να σου δείξουμε όσα χρειάζεσαι και τίποτα παραπάνω. Το αλλάζεις όποτε θέλεις.',
					'So we show you what you need and nothing more. You can change it whenever you like.'
				)}
			</Dialog.Description>
		</Dialog.Header>

		<SkillLevelPicker current={localProgress.skill?.level ?? null} onPick={pick} />
	</Dialog.Content>
</Dialog.Root>
