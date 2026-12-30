<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { apiUrl } from '$lib/runtimeConfig';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as m from '$lib/paraglide/messages.js';
	import { toast } from 'svelte-sonner';
	import { BookOpen, ArrowRight } from '@lucide/svelte';
	import LanguageToggle from '$lib/components/LanguageToggle.svelte';
	import { safeRedirect } from '$lib/utils/redirect';
	import PracticeScreen from '$lib/components/PracticeScreen.svelte';
	import { reveal } from '$lib/actions/reveal';

	let username = $state('');
	let loading = $state(false);
	// Read on the client only: `url.searchParams` cannot be read while prerendering.
	let redirectTo = $state<string | null>(null);
	onMount(() => {
		redirectTo = new URLSearchParams(window.location.search).get('redirectTo');
	});
	// Shown next to the field until the name changes: a toast disappears before
	// a slow reader has worked out what to fix.
	let errorMessage = $state<string | null>(null);

	async function handleLogin(event?: SubmitEvent) {
		event?.preventDefault();
		const trimmed = username.trim().toLowerCase();

		if (!trimmed || trimmed.length < 2) {
			errorMessage = m.login_error_username_short();
			return;
		}

		errorMessage = null;
		loading = true;

		try {
			const response = await fetch(apiUrl('/api/auth/login'), {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ username: trimmed })
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.message || m.login_error_failed());
			}

			const data = await response.json();
			toast.success(m.welcome_user({ displayName: data.user.displayName || data.user.username }));

			// Force re-run of all load functions to pick up the new session
			await invalidateAll();

			// Send the user back where they were heading (validated), else home.
			const target = safeRedirect(redirectTo) ?? '/';
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- target is validated by safeRedirect (same-origin path from ?redirectTo), not a route id
			goto(target, { replaceState: true });
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : m.login_error_failed();
		} finally {
			loading = false;
		}
	}
</script>

<main class="flex min-h-[100dvh] flex-col bg-desk px-4 py-4 sm:px-6 md:py-6">
	<div class="mx-auto flex w-full max-w-6xl justify-end">
		<div class="w-full sm:w-auto"><LanguageToggle /></div>
	</div>

	<div
		class="mx-auto my-auto grid w-full max-w-md grid-cols-1 gap-8 py-8 lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-center lg:gap-16"
		data-reveal
		use:reveal
	>
		<div>
			<h1
				class="text-4xl leading-[1.1] font-semibold text-foreground sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]"
			>
				{m.app_title()}
			</h1>
			<p class="mt-3 text-lg text-muted-foreground sm:text-xl">{m.app_subtitle()}</p>
			<div class="mt-10 hidden lg:block">
				<PracticeScreen
					moduleId="module1"
					moduleTitle={m.app_title()}
					label={m.first_lesson_is()}
					title={m.module1_title()}
				/>
			</div>
		</div>

		<div class="rounded-[20px] border border-hairline bg-card p-5 sm:p-8">
			<form onsubmit={handleLogin} novalidate>
				<!-- Enter before the page has finished loading submits natively, and a
				     GET replaces the query: carry the destination along so it survives. -->
				{#if redirectTo}
					<input type="hidden" name="redirectTo" value={redirectTo} />
				{/if}
				<Label for="username" class="text-lg font-medium">{m.login_username()}</Label>
				<Input
					id="username"
					type="text"
					placeholder={m.login_username_placeholder()}
					bind:value={username}
					oninput={() => (errorMessage = null)}
					disabled={loading}
					aria-invalid={errorMessage ? 'true' : undefined}
					aria-describedby={errorMessage ? 'username-error username-help' : 'username-help'}
					class="mt-3 h-14 rounded-[10px] border-foreground/30 bg-card px-4 text-lg shadow-none focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/20 md:text-lg"
					autocomplete="username"
				/>
				{#if errorMessage}
					<p id="username-error" role="alert" class="mt-3 text-base font-medium text-destructive">
						{errorMessage}
					</p>
				{/if}
				<p id="username-help" class="mt-3 text-base leading-6 text-muted-foreground">
					{m.login_help()}
				</p>

				<button
					type="submit"
					disabled={loading || !username.trim()}
					class="key key-primary mt-6 flex min-h-14 w-full items-center justify-center px-2 py-2 text-base font-medium disabled:pointer-events-none sm:text-lg"
				>
					{loading ? m.login_loading() : m.login_button()}
				</button>
			</form>

			<p class="mt-3 text-center text-base text-muted-foreground">{m.login_no_password()}</p>

			<!-- Library bridge -->
			<a
				href={resolve('/library')}
				class="mt-6 flex items-center gap-3 rounded-b-[10px] border-t border-hairline pt-6 text-lg font-medium text-foreground transition-colors duration-150 hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand"
			>
				<BookOpen class="size-6 shrink-0 text-muted-foreground" strokeWidth={1.75} />
				<span class="flex-1">
					{m.library_cta()}
					<span class="block text-base font-normal text-muted-foreground">
						{m.library_cta_sub()}
					</span>
				</span>
				<ArrowRight class="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
			</a>
		</div>
	</div>
</main>
