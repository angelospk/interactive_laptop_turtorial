<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Photo gallery to look around in: a grid of drawn pictures, tap one to see it
	 * full screen. No lesson needs it, so it emits no events.
	 */
	let {
		variant = 'android',
		title = localize('Φωτογραφίες', 'Photos')
	}: { variant?: MobileVariant; title?: string } = $props();

	const isIos = $derived(variant === 'ios');

	// sky top, sky bottom, sun, back hill, front
	const PHOTOS = [
		{
			name: localize('Θάλασσα το απόγευμα', 'Sea in the afternoon'),
			c: ['#f7b267', '#f4845f', '#fff3d6', '#2a6f97', '#184e77']
		},
		{
			name: localize('Βουνό', 'Mountain'),
			c: ['#bde0fe', '#e8f3ff', '#ffffff', '#6b8f71', '#355e3b']
		},
		{
			name: localize('Ελαιώνας', 'Olive grove'),
			c: ['#cfe8ff', '#fdf6e3', '#ffe08a', '#9aa86a', '#5f6f3a']
		},
		{
			name: localize('Νυχτερινός ουρανός', 'Night sky'),
			c: ['#10162f', '#2b3467', '#f5f3ce', '#1c2447', '#0a0e20']
		},
		{
			name: localize('Χωράφι με παπαρούνες', 'Poppy field'),
			c: ['#a2d2ff', '#dff1ff', '#ffd166', '#d1495b', '#6a994e']
		},
		{
			name: localize('Νησί', 'Island'),
			c: ['#8ecae6', '#e0f4fb', '#ffffff', '#c9ada7', '#219ebc']
		},
		{ name: localize('Χιόνι', 'Snow'), c: ['#dbe7f3', '#f4f8fb', '#ffffff', '#b8c7d9', '#ffffff'] },
		{
			name: localize('Αμμουδιά', 'Sandy beach'),
			c: ['#48bfe3', '#c8f0fa', '#fff7d6', '#0096c7', '#f0d9a8']
		},
		{
			name: localize('Φθινόπωρο', 'Autumn'),
			c: ['#ffe8cc', '#ffd8a8', '#ffffff', '#d9822b', '#8c3f1a']
		}
	];
	let openIndex: number | null = $state(null);
	const open = $derived(openIndex === null ? null : PHOTOS[openIndex]);
</script>

{#snippet picture(i: number, fit: string)}
	{@const c = PHOTOS[i].c}
	<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" class={fit} aria-hidden="true">
		<rect width="100" height="55" fill={c[0]} />
		<rect y="28" width="100" height="40" fill={c[1]} />
		<circle cx={24 + ((i * 17) % 56)} cy="26" r="8" fill={c[2]} />
		<path
			d={`M0 66 ${20 + i * 3} ${38 + (i % 3) * 6} ${58 + i} 62 82 46 100 58V100H0z`}
			fill={c[3]}
		/>
		<path d={`M0 ${78 - (i % 4) * 3}Q50 ${60 + (i % 3) * 8} 100 80V100H0z`} fill={c[4]} />
	</svg>
{/snippet}

<div
	data-testid="photos-app"
	data-variant={variant}
	data-chrome={open ? 'light' : undefined}
	class={cn(
		'flex h-full flex-col pt-[var(--sat)] pb-[var(--sab)]',
		open ? 'bg-black text-white' : 'bg-white text-slate-900'
	)}
>
	{#if open && openIndex !== null}
		<header class="flex shrink-0 items-center px-2">
			<button
				type="button"
				data-phone-back
				onclick={() => (openIndex = null)}
				aria-label={localize('Πίσω στις φωτογραφίες', 'Back to photos')}
				class="flex h-11 w-11 items-center justify-center rounded-full focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none active:bg-white/15"
			>
				<ChevronLeft class="h-6 w-6" aria-hidden="true" />
			</button>
			<p class="flex-1 pr-11 text-center text-[15px] font-medium">{open.name}</p>
		</header>
		<div class="flex min-h-0 flex-1 items-center">
			{@render picture(openIndex, 'aspect-[3/4] w-full')}
		</div>
	{:else}
		<h2
			class={cn(
				'shrink-0 px-4 pt-3 pb-3',
				isIos ? 'text-[32px] leading-tight font-bold' : 'text-2xl font-medium'
			)}
		>
			{title}
		</h2>
		<ul class="grid min-h-0 flex-1 grid-cols-3 content-start gap-0.5 overflow-y-auto">
			{#each PHOTOS as photo, i (photo.name)}
				<li>
					<button
						type="button"
						onclick={() => (openIndex = i)}
						aria-label={photo.name}
						class="block w-full focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none focus-visible:ring-inset active:opacity-70"
					>
						{@render picture(i, 'aspect-square w-full')}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>
