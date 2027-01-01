<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { Toaster } from '$lib/components/ui/sonner';
	import { onMount, type Component } from 'svelte';
	import { page } from '$app/state';
	import NotTranslated from '$lib/components/NotTranslated.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import { phoneSurface } from '$lib/lessons/phoneSurface.svelte';
	import { localProgress } from '$lib/localProgress.svelte';
	import { initAnalytics } from '$lib/analytics';
	import { IS_STATIC_SITE } from '$lib/runtimeConfig';
	import { localize } from '$lib/i18n/ui';
	import { SITE_NAME, SITE_TAGLINE } from '$lib/config/site';

	let { children, data } = $props();

	// Hide public footer on admin routes and full-viewport lesson screens (`100dvh`).
	const hideFooter = $derived(
		(page.route.id?.startsWith('/admin') ?? false) || page.route.id === '/modules/[id]/[lesson]'
	);

	// First-time device confirmation: logged-in user (server) or local-first visitor
	// (static site) who hasn't picked a track yet.
	// Shared/direct pages (/apates, /challenge, /playground, trust pages, a lesson)
	// should open straight away without a blocking onboarding dialog; the static
	// dialog waits until the visitor reaches the home page.
	// On a phone the first actions work immediately. The learner can still choose
	// a different course on the home page. Never save a detected preference.
	const surface = phoneSurface();
	const hideOnboardingOnRoute = $derived(
		IS_STATIC_SITE &&
			(page.route.id === '/apates' ||
				page.route.id === '/challenge' ||
				page.route.id === '/playground' ||
				page.route.id === '/about' ||
				page.route.id === '/privacy' ||
				page.route.id === '/terms' ||
				page.route.id === '/modules/[id]/[lesson]')
	);
	const needsDeviceOnboarding = $derived(
		IS_STATIC_SITE
			? localProgress.hydrated &&
					surface.ready &&
					!surface.platform &&
					!localProgress.preferredDevice &&
					!hideOnboardingOnRoute
			: !!data.user && !data.user.preferredDevice
	);
	// Lazy-load the onboarding dialog so returning users never download bits-ui Dialog on boot.
	let OnboardingDialog = $state.raw<Component | null>(null);
	let onboardingFailed = $state(false);
	let onboardingAttempt = $state(0);

	$effect(() => {
		const attempt = onboardingAttempt;
		if (!needsDeviceOnboarding || OnboardingDialog) return;
		let active = true;
		onboardingFailed = false;
		import('$lib/components/DeviceOnboarding.svelte')
			.then((mod) => {
				if (active && attempt === onboardingAttempt) OnboardingDialog = mod.default;
			})
			.catch((err) => {
				console.error('[layout] Failed to load DeviceOnboarding:', err);
				if (active && attempt === onboardingAttempt) onboardingFailed = true;
			});
		return () => {
			active = false;
		};
	});

	function retryOnboarding() {
		onboardingFailed = false;
		onboardingAttempt++;
	}

	onMount(() => {
		localProgress.init();
		initAnalytics();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{SITE_NAME} — {SITE_TAGLINE}</title>
	<meta name="description" content={SITE_TAGLINE} />
</svelte:head>

<Toaster richColors position="top-right" expand={true} />
{#if needsDeviceOnboarding}
	{#if OnboardingDialog}
		<OnboardingDialog />
	{:else if onboardingFailed}
		<div
			class="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-white p-6 text-center"
			role="alert"
		>
			<p class="text-lg text-slate-700">
				{localize(
					'Δεν ήταν δυνατή η φόρτωση της επιλογής συσκευής.',
					'Could not load device selection.'
				)}
			</p>
			<button
				type="button"
				class="min-h-12 rounded-xl border-2 border-slate-400 bg-white px-6 py-2 text-lg font-semibold hover:bg-slate-50 focus-visible:ring-4 focus-visible:ring-blue-300 focus-visible:outline-none"
				onclick={retryOnboarding}
			>
				{localize('Δοκιμάστε ξανά', 'Try again')}
			</button>
		</div>
	{:else}
		<div
			class="fixed inset-0 z-50 flex items-center justify-center bg-white p-6 text-center text-lg text-slate-700"
			role="status"
			aria-live="polite"
		>
			{localize('Φόρτωση…', 'Loading…')}
		</div>
	{/if}
{/if}
{#if page.data.untranslated}
	<NotTranslated />
{:else}
	{@render children()}
{/if}
{#if !hideFooter}
	<SiteFooter />
{/if}
