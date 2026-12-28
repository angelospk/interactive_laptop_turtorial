<script lang="ts">
	import type { MobileVariant } from '$lib/lessons/mobileSim';

	/**
	 * Drawn wallpaper per phone, behind the home screen and (blurred) behind the
	 * iPhone Control Center and the recent-apps layer. Original artwork in the
	 * spirit of each brand's defaults, never a copy of a real wallpaper.
	 */
	let { variant }: { variant: MobileVariant } = $props();
</script>

<div class="wallpaper {variant}" data-testid="phone-wallpaper" aria-hidden="true">
	{#if variant === 'xiaomi'}
		<svg viewBox="0 0 100 216" preserveAspectRatio="xMidYMax slice">
			<circle cx="70" cy="98" r="13" fill="#fff1d6" opacity=".9" />
			<path d="M0 134 20 112 34 124 56 98 78 122 100 106V216H0z" fill="#c2603f" />
			<path d="M0 156 24 134 46 152 72 128 100 150V216H0z" fill="#8a3a38" />
			<path d="M0 178 30 158 58 174 84 156 100 166V216H0z" fill="#4c2338" />
			<path d="M0 200 36 182 70 196 100 184V216H0z" fill="#27152a" />
		</svg>
	{:else if variant === 'samsung'}
		<svg viewBox="0 0 100 216" preserveAspectRatio="none">
			<path d="M0 118C34 84 66 150 100 96V216H0z" fill="#5a6fe0" opacity=".55" />
			<path d="M0 148C30 118 62 178 100 128V216H0z" fill="#3b4fc4" opacity=".6" />
			<path d="M0 182C36 150 70 206 100 164V216H0z" fill="#26318f" opacity=".7" />
		</svg>
	{/if}
</div>

<style>
	.wallpaper {
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.ios {
		background:
			radial-gradient(70% 38% at 88% 14%, #ffb27d 0%, transparent 100%),
			radial-gradient(85% 40% at 6% 30%, #2f7fe0 0%, transparent 100%),
			radial-gradient(90% 42% at 92% 58%, #d9576f 0%, transparent 100%),
			linear-gradient(190deg, #4a7fc9 0%, #5b4a9e 52%, #14214f 100%);
	}
	.samsung {
		background: linear-gradient(175deg, #8fb0ee 0%, #8c8fe6 45%, #4b56bd 100%);
	}
	.xiaomi {
		background: linear-gradient(180deg, #35558c 0%, #a9758f 34%, #f0a071 56%, #c2603f 70%);
	}
	.android {
		background:
			radial-gradient(60% 26% at 100% 74%, #1d6b62 0 99%, transparent 100%),
			radial-gradient(72% 30% at 0% 100%, #0c4a45 0 99%, transparent 100%),
			radial-gradient(44% 19% at 8% 40%, #3b9184 0 99%, transparent 100%),
			linear-gradient(180deg, #2f7f75 0%, #28756b 100%);
	}
</style>
