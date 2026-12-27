<script lang="ts">
	import type { Icon as LucideIcon } from 'lucide-svelte';

	import { DESKTOP_APPS } from './desktopApps';

	/**
	 * Full-colour program icons, the way Windows 11 draws them. One picture per
	 * app everywhere (wallpaper, taskbar, Start, title bar, Task View): a learner
	 * finds a program by its colour and shape before reading its name. Drawn here
	 * as SVG so the desktop looks the same offline.
	 */
	let {
		id,
		fallback: Fallback,
		class: className = 'h-6 w-6'
	} = $props<{
		/** Desktop app id, or `this-pc`, `recycle`, `folder`, `file-text`, `file-image`. */
		id: string;
		/** Shown for an id that has no drawing. */
		fallback?: typeof LucideIcon;
		class?: string;
	}>();

	const ART = new Set([
		...DESKTOP_APPS.map((app) => app.id as string),
		'folder',
		'file-text',
		'file-image',
		'this-pc',
		'recycle'
	]);

	// Unique per instance: a gradient inside a hidden window must not be the one
	// a visible icon points at.
	const uid = $props.id();
	const fill = (name: string) => `url(#${uid}-${name})`;
</script>

{#snippet gradient(name: string, from: string, to: string)}
	<linearGradient id={`${uid}-${name}`} x1="0" y1="0" x2="1" y2="1">
		<stop offset="0" stop-color={from} />
		<stop offset="1" stop-color={to} />
	</linearGradient>
{/snippet}

{#snippet office(letter: string, light: string, mid: string, dark: string)}
	<defs>{@render gradient('page', light, mid)}</defs>
	<rect x="14" y="5" width="30" height="38" rx="3.5" fill={fill('page')} />
	<path d="M14 17.5h30M14 30.5h30" stroke="#fff" stroke-opacity=".35" stroke-width="1.5" />
	<rect x="4" y="13" width="23" height="23" rx="3" fill={dark} />
	<text
		x="15.5"
		y="30.5"
		text-anchor="middle"
		font-family="'Segoe UI', system-ui, sans-serif"
		font-size="17"
		font-weight="700"
		fill="#fff">{letter}</text
	>
{/snippet}

{#snippet art()}
	{#if id === 'explorer'}
		<defs>{@render gradient('front', '#ffe08a', '#f9b91f')}</defs>
		<path d="M4 12a3 3 0 0 1 3-3h11l5 5h18a3 3 0 0 1 3 3v6H4z" fill="#e39a12" />
		<rect x="4" y="16" width="40" height="24" rx="3" fill={fill('front')} />
		<path d="M13 40v-6a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v6h-5v-4.5H18V40z" fill="#1683d8" />
	{:else if id === 'folder'}
		<defs>{@render gradient('front', '#ffe08a', '#f9b91f')}</defs>
		<path d="M4 12a3 3 0 0 1 3-3h11l5 5h18a3 3 0 0 1 3 3v6H4z" fill="#e39a12" />
		<rect x="4" y="16" width="40" height="24" rx="3" fill={fill('front')} />
	{:else if id === 'browser'}
		<defs>{@render gradient('sea', '#35c1f1', '#0b57b7')}</defs>
		<circle cx="24" cy="24" r="20" fill={fill('sea')} />
		<g fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2.2">
			<ellipse cx="24" cy="24" rx="9" ry="19" />
			<path d="M5 24h38M8.5 14.5h31M8.5 33.5h31" />
		</g>
	{:else if id === 'email'}
		<defs
			>{@render gradient('back', '#1267b8', '#0a4a8f')}{@render gradient(
				'front',
				'#50c8f8',
				'#1784dd'
			)}</defs
		>
		<path
			d="M4 20 22 7.5a3.5 3.5 0 0 1 4 0L44 20v18a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"
			fill={fill('back')}
		/>
		<rect x="10" y="12" width="28" height="22" rx="1.5" fill="#fff" />
		<path d="M15 18h18M15 23h12" stroke="#9dc3e6" stroke-width="2" stroke-linecap="round" />
		<path d="M4 21l20 12 20-12v17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill={fill('front')} />
	{:else if id === 'word'}
		{@render office('W', '#5ab1f5', '#1d62c0', '#164a9c')}
	{:else if id === 'excel'}
		{@render office('X', '#4fd08f', '#15834a', '#0c6337')}
	{:else if id === 'settings'}
		<defs>{@render gradient('gear', '#8a97a6', '#4a5563')}</defs>
		<g fill={fill('gear')}>
			{#each [0, 45, 90, 135] as angle (angle)}
				<rect x="19.5" y="3" width="9" height="42" rx="2.5" transform={`rotate(${angle} 24 24)`} />
			{/each}
			<circle cx="24" cy="24" r="15.5" />
		</g>
		<circle cx="24" cy="24" r="8" fill="#f4f7fa" />
		<circle cx="24" cy="24" r="4.5" fill="#2c8be0" />
	{:else if id === 'installer'}
		<defs>{@render gradient('box', '#e2b27a', '#b87a3a')}</defs>
		<path d="M5 17 24 9l19 8v20l-19 7-19-7z" fill={fill('box')} />
		<path d="M5 17l19 7 19-7M24 24v20" stroke="#8a5521" stroke-width="1.5" fill="none" />
		<path
			d="M24 3v13m-6-5.5 6 6 6-6"
			stroke="#1683d8"
			stroke-width="4"
			fill="none"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	{:else if id === 'viber'}
		<defs>{@render gradient('bubble', '#9a86f5', '#5f45c4')}</defs>
		<path
			d="M15 4h18a10 10 0 0 1 10 10v13a10 10 0 0 1-10 10h-5l-7 8v-8h-6A10 10 0 0 1 5 27V14A10 10 0 0 1 15 4z"
			fill={fill('bubble')}
		/>
		<path
			d="M17.5 12c-2 1-3 2.5-2 5.5 2 6 6 10 11.5 12 2.5 1 4.5-.5 5.5-2.5.5-1-3.5-4.5-4.5-4l-2 1.5c-2-.5-4.5-3-5-5l1.5-2c.5-1-3.5-6-5-5.5z"
			fill="#fff"
		/>
	{:else if id === 'meeting'}
		<defs>{@render gradient('cam', '#5b8df8', '#2f56d6')}</defs>
		<rect x="3" y="11" width="29" height="26" rx="5" fill={fill('cam')} />
		<path
			d="M34 21l8.5-5.5a1.5 1.5 0 0 1 2.5 1.3v14.4a1.5 1.5 0 0 1-2.5 1.3L34 27z"
			fill="#2f56d6"
		/>
		<circle cx="17.5" cy="20.5" r="4" fill="#fff" />
		<path d="M10 31.5c0-4 3.5-5.5 7.5-5.5s7.5 1.5 7.5 5.5z" fill="#fff" />
	{:else if id === 'taskmanager'}
		<defs>{@render gradient('screen', '#e9f6ff', '#b9dcf5')}</defs>
		<rect x="4" y="6" width="40" height="36" rx="5" fill="#2b6ea8" />
		<rect x="7" y="9" width="34" height="30" rx="2.5" fill={fill('screen')} />
		<path
			d="M7 28h7l4-10 6 16 5-12 3 6h9"
			stroke="#0f8a83"
			stroke-width="3"
			fill="none"
			stroke-linejoin="round"
		/>
	{:else if id === 'this-pc'}
		<defs>{@render gradient('screen', '#58c7fb', '#0d63c4')}</defs>
		<path d="M19 34h10l1.5 6h-13z" fill="#8d99a6" />
		<rect x="13" y="39" width="22" height="3.5" rx="1.7" fill="#c3ccd5" />
		<rect x="3" y="6" width="42" height="29" rx="3" fill="#dfe6ec" />
		<rect x="5.5" y="8.5" width="37" height="24" rx="1.5" fill={fill('screen')} />
	{:else if id === 'recycle'}
		<defs>{@render gradient('bin', '#f7fbff', '#b4cbdf')}</defs>
		<path
			d="M9 11h30l-3.5 31a3 3 0 0 1-3 2.5h-17a3 3 0 0 1-3-2.5z"
			fill={fill('bin')}
			fill-opacity=".94"
		/>
		<ellipse cx="24" cy="11" rx="15.5" ry="4" fill="#e8f1f9" stroke="#8fa9c0" stroke-width="1.5" />
		<g
			stroke="#1b7fd4"
			stroke-width="2.6"
			fill="none"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M20 26l4-6 4 6M29.5 29l2 5h-6M18.5 29l-2 5h6" />
		</g>
	{:else if id === 'file-text' || id === 'file-image'}
		<path
			d="M10 6a3 3 0 0 1 3-3h16l10 10v29a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z"
			fill="#fff"
			stroke="#aab4bf"
			stroke-width="1.5"
		/>
		<path
			d="M29 3v7a3 3 0 0 0 3 3h7z"
			fill="#d9e0e7"
			stroke="#aab4bf"
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
		{#if id === 'file-text'}
			<path
				d="M16 21h17M16 27h17M16 33h11"
				stroke="#6b8fb5"
				stroke-width="2.2"
				stroke-linecap="round"
			/>
		{:else}
			<rect x="14" y="19" width="21" height="18" rx="1.5" fill="#8fd0f7" />
			<circle cx="29.5" cy="24" r="2.3" fill="#ffd34d" />
			<path d="M14 35.5l7-8.5 5 5.5 3-3 6 6v.5a1 1 0 0 1-1 1H15a1 1 0 0 1-1-1z" fill="#2f9e6b" />
		{/if}
	{/if}
{/snippet}

{#if ART.has(id)}
	<svg viewBox="0 0 48 48" class={className} aria-hidden="true" data-app-icon={id}>
		{@render art()}
	</svg>
{:else if Fallback}
	<Fallback class={className} />
{/if}
