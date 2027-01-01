<script lang="ts">
	import type { Icon as LucideIcon } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import AppIcon from './AppIcon.svelte';

	/**
	 * Shortcuts on the Windows wallpaper (left column, like a real PC):
	 * «Αυτός ο υπολογιστής», «Κάδος Ανακύκλωσης» and the apps the lesson
	 * exposes. One click selects, a double-click (or Enter) opens — the gesture
	 * a beginner is learning. Opening goes through the same `onOpen` as the
	 * taskbar and Start, so lesson goals see one `open-app` event either way.
	 */
	let {
		apps = [],
		onOpen,
		large = false,
		disabled = false
	} = $props<{
		apps: { id: string; name: string; shortName?: string; icon: typeof LucideIcon }[];
		onOpen: (appId: string) => void;
		/** «Μεγάλα εικονίδια» from the wallpaper's right-click menu. */
		large?: boolean;
		disabled?: boolean;
	}>();

	let selected = $state<string | null>(null);

	const systemIcons: {
		id: string;
		name: string;
		label?: string;
		icon?: typeof LucideIcon;
		open: () => void;
	}[] = [
		{
			id: 'this-pc',
			name: localize('Αυτός ο υπολογιστής', 'This PC'),
			open: () => onOpen('explorer')
		},
		{
			id: 'recycle',
			name: localize('Κάδος Ανακύκλωσης', 'Recycle Bin'),
			open: () =>
				toast.info(
					localize(
						'Ο Κάδος Ανακύκλωσης είναι άδειος. Εδώ πάνε τα αρχεία που διαγράφεις.',
						'The Recycle Bin is empty. Deleted files go here.'
					)
				)
		}
	];

	const entries = $derived([
		...systemIcons,
		...apps.map((a: { id: string; name: string; shortName?: string; icon: typeof LucideIcon }) => ({
			id: a.id,
			name: a.name,
			label: a.shortName,
			icon: a.icon,
			open: () => onOpen(a.id)
		}))
	]);
</script>

<!-- a click on the bare wallpaper clears the selection, as on a real PC -->
<svelte:window onclick={() => (selected = null)} />

<div
	class="absolute top-3 left-3 z-0 grid h-[calc(100%-4rem)] grid-flow-col gap-1 [font-family:Segoe_UI,system-ui,sans-serif]"
	class:icons-large={large}
	data-icon-size={large ? 'large' : 'medium'}
	role="group"
	aria-label={localize('Εικονίδια επιφάνειας εργασίας', 'Desktop icons')}
	data-testid="desktop-icons"
	data-guide="desktop-icons"
>
	{#each entries as entry (entry.id)}
		<button
			type="button"
			data-guide={`icon-${entry.id}`}
			{disabled}
			class={cn(
				'flex h-full touch-manipulation flex-col items-center gap-1 rounded border border-transparent px-0.5 py-1.5 text-center transition-colors focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none',
				selected === entry.id
					? 'border-white/70 bg-white/30'
					: 'hover:border-white/25 hover:bg-white/15'
			)}
			onclick={(e) => {
				e.stopPropagation();
				selected = entry.id;
			}}
			ondblclick={(e) => {
				e.stopPropagation();
				entry.open();
			}}
			onkeydown={(e) => {
				if (e.key === 'Enter') entry.open();
			}}
			title={localize(
				`${entry.name} — διπλό κλικ για άνοιγμα`,
				`${entry.name} — double-click to open`
			)}
			aria-label={localize(
				`${entry.name} (διπλό κλικ για άνοιγμα)`,
				`${entry.name} (double-click to open)`
			)}
		>
			<AppIcon
				id={entry.id}
				fallback={entry.icon}
				class={cn('shrink-0 drop-shadow-md', large ? 'h-16 w-16' : 'h-11 w-11')}
			/>
			<span
				class="line-clamp-2 shrink-0 pb-0.5 text-[0.8125rem] leading-[1.25] text-white [text-shadow:0_0_3px_rgba(0,0,0,0.9),0_1px_2px_rgba(0,0,0,0.9)]"
			>
				{entry.label ?? entry.name}
			</span>
		</button>
	{/each}
</div>

<style>
	/* A fixed cell per icon, filled top to bottom like the Windows desktop grid. */
	div {
		grid-template-rows: repeat(auto-fill, 6.25rem);
		grid-auto-columns: 6rem;
	}
	div.icons-large {
		grid-template-rows: repeat(auto-fill, 7.5rem);
		grid-auto-columns: 6.75rem;
	}
</style>
