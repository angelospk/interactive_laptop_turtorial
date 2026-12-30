<script lang="ts">
	import { tick } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import { trackEvent } from '$lib/analytics';
	import { localize } from '$lib/i18n/ui';
	import { localProgress, type SkillLevel } from '$lib/localProgress.svelte';

	let {
		offer,
		onAccepted
	}: {
		offer: SkillLevel | null;
		onAccepted?: () => void;
	} = $props();

	let accepted = $state(false);
	let statusEl = $state<HTMLElement | null>(null);

	async function accept() {
		if (!offer) return;
		localProgress.setSkillLevel(offer);
		trackEvent('level_up', { to: offer });
		accepted = true;
		onAccepted?.();
		await tick();
		statusEl?.focus();
	}

	function snooze() {
		localProgress.snoozeLevelUp();
	}
</script>

<section
	class="rounded-[14px] border border-hairline bg-card p-5"
	aria-labelledby={accepted ? undefined : 'level-up-heading'}
>
	{#if accepted}
		<p
			bind:this={statusEl}
			role="status"
			tabindex="-1"
			class="text-lg font-medium text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
		>
			{localize(
				'Έτοιμο! Τώρα βλέπεις περισσότερα μαθήματα.',
				'Done! Now you can see more lessons.'
			)}
		</p>
	{:else if offer}
		<h2 id="level-up-heading" class="text-xl leading-7 font-semibold text-foreground sm:text-2xl">
			{localize('Τα πας πολύ ωραία!', 'You are doing great!')}
		</h2>
		<p class="mt-2 text-base leading-7 text-muted-foreground sm:text-lg">
			{localize(
				`Έχεις κάνει ήδη ${localProgress.cleanLessons} ασκήσεις. Θέλεις να δεις και τα επόμενα μαθήματα; Ό,τι έχεις κάνει μένει.`,
				`You have already done ${localProgress.cleanLessons} exercises. Would you like to see the next lessons too? Everything you have done stays.`
			)}
		</p>
		<div class="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
			<Button onclick={accept} class="key key-primary h-14 justify-center px-6 text-lg">
				{localize('Ναι, δείξε μου', 'Yes, show me')}
			</Button>
			<Button variant="outline" onclick={snooze} class="key h-14 justify-center px-6 text-lg">
				{localize('Όχι τώρα', 'Not now')}
			</Button>
		</div>
	{/if}
</section>
