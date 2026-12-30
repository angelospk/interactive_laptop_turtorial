<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { Toaster } from '$lib/components/ui/sonner';
	import { onMount, type Component } from 'svelte';
	import { page } from '$app/state';
	import NotTranslated from '$lib/components/NotTranslated.svelte';
	import { localProgress } from '$lib/localProgress.svelte';
	import { IS_STATIC_SITE } from '$lib/runtimeConfig';
	import { localize } from '$lib/i18n/ui';

	let { children, data } = $props();

	// First-time device confirmation: logged-in user (server) or local-first visitor
	// (static site) who hasn't picked a track yet.
	const needsDeviceOnboarding = $derived(
		IS_STATIC_SITE
			? localProgress.hydrated && !localProgress.preferredDevice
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

	onMount(() => localProgress.init());
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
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
