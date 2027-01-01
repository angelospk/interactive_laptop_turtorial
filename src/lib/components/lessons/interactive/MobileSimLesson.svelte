<script lang="ts">
	import type { Lesson } from '$lib/db/schema';
	import { onDestroy, untrack, type Component } from 'svelte';
	import LessonTemplate from '../LessonTemplate.svelte';
	import { phoneSurface } from '$lib/lessons/phoneSurface.svelte';
	import MobileFrame from '$lib/components/mobile/MobileFrame.svelte';
	import MobileHomeScreen from '$lib/components/mobile/MobileHomeScreen.svelte';
	import RecentApps from '$lib/components/mobile/RecentApps.svelte';
	import QuickSettingsPanel from '$lib/components/mobile/QuickSettingsPanel.svelte';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { checkGoalMatch } from '$lib/lessons/goalHandlers';
	import { parseMobileSimConfig, mobilePlatformCapabilities } from '$lib/lessons/mobileSim';
	import { PhoneState } from '$lib/components/mobile/phoneState.svelte';
	import { phoneTime } from '$lib/components/mobile/phoneTime';
	import { AppIcon } from '$lib/components/ui/app-icon';
	import PhotosApp from '$lib/components/mobile/apps/PhotosApp.svelte';
	import { localize } from '$lib/i18n/ui';

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	type MobileAppComponent = Component<any>;
	type MobileAppLoaderKey =
		| 'phone'
		| 'messages'
		| 'settings'
		| 'camera'
		| 'store'
		| 'assistant'
		| 'browser';

	// Plain object cache: intentionally non-reactive, and lint-clean in a .svelte module.
	const mobileAppCache: Partial<Record<MobileAppLoaderKey, MobileAppComponent>> = {};
	const mobileAppLoaders: Record<
		MobileAppLoaderKey,
		() => Promise<{ default: MobileAppComponent }>
	> = {
		phone: () => import('$lib/components/mobile/apps/PhoneApp.svelte'),
		messages: () => import('$lib/components/mobile/apps/MessagingApp.svelte'),
		settings: () => import('$lib/components/mobile/apps/MobileSettingsApp.svelte'),
		camera: () => import('$lib/components/mobile/apps/CameraApp.svelte'),
		store: () => import('$lib/components/mobile/apps/StoreApp.svelte'),
		assistant: () => import('$lib/components/mobile/apps/AssistantApp.svelte'),
		browser: () => import('$lib/components/mobile/apps/Login2FA.svelte')
	};

	function loaderKeyFor(kind: string | undefined): MobileAppLoaderKey | null {
		if (!kind) return null;
		if (kind === 'viber') return 'messages';
		if (Object.hasOwn(mobileAppLoaders, kind)) return kind as MobileAppLoaderKey;
		return null;
	}

	/**
	 * Goal-driven phone simulation (mobile counterpart of DesktopLesson,
	 * CURRICULUM_PLAN B2). The home screen and mini-apps emit semantic events
	 * (`mobile-app-opened`, `mobile-call-placed`, …); lesson scoring listens to
	 * those events only — never to component internals.
	 */
	interface Props {
		lesson: Lesson;
		onComplete: (score: number) => void;
		onBack: () => void;
		/** Inside a guide: just the phone, no lesson frame, no scoring. */
		embedded?: boolean;
		/** Every semantic event, for a guide's practical steps. */
		onEvent?: (action: string, data: Record<string, unknown>) => void;
	}

	let { lesson, onComplete, onBack, embedded = false, onEvent }: Props = $props();

	const practice = getPracticeFeedback();
	const config = parseMobileSimConfig(lesson.config);

	const surface = phoneSurface();
	let stageWidth = $state(0);
	let stageHeight = $state(0);
	let phoneWidth = $state(0);
	let phoneHeight = $state(0);
	// Fit both ways: a short stage and a narrow one (a phone held upright).
	const phoneScale = $derived(
		stageHeight && stageWidth && phoneHeight && phoneWidth
			? Math.min(1, (stageHeight - 16) / phoneHeight, (stageWidth - 16) / phoneWidth)
			: 1
	);
	const goalConfig = config as unknown as Record<string, unknown>;
	const targetApp = config.apps.find((a) => a.id === config.targetAppId);
	const variant = config.variant;
	// Keep the device identity inside every app. Samsung and Xiaomi share Android
	// gestures, but their system surfaces and colour accents are different.
	const appVariant = config.variant;

	// One owner for the simulated phone (Wi-Fi, torch, brightness, font size…):
	// the frame's status bar, the quick-settings panel and the Settings app all
	// read and write this instance, so a toggle survives closing a panel or
	// switching apps. Fresh per lesson mount = a clean phone per lesson.
	const phone = new PhoneState();

	// One clock for the status bar and the home-screen widgets.
	let now = $state(new Date());
	const clockTimer = setInterval(() => (now = new Date()), 10_000);
	onDestroy(() => clearInterval(clockTimer));

	let currentAppId: string | null = $state(null);
	const currentApp = $derived(config.apps.find((a) => a.id === currentAppId) ?? null);
	let loadedApps = $state.raw<Partial<Record<MobileAppLoaderKey, MobileAppComponent>>>({
		...mobileAppCache
	});
	let failedApps = $state.raw<Partial<Record<MobileAppLoaderKey, boolean>>>({});
	let destroyed = false;

	function ensureMobileAppLoadedByKey(key: MobileAppLoaderKey) {
		const cached = mobileAppCache[key];
		if (cached) {
			if (loadedApps[key] !== cached) loadedApps = { ...loadedApps, [key]: cached };
			return;
		}
		if (failedApps[key]) return;
		mobileAppLoaders[key]()
			.then((mod) => {
				mobileAppCache[key] = mod.default;
				if (destroyed) return;
				loadedApps = { ...loadedApps, [key]: mod.default };
			})
			.catch((err) => {
				console.error(`[MobileSimLesson] Failed to load app "${key}":`, err);
				if (destroyed) return;
				failedApps = { ...failedApps, [key]: true };
			});
	}

	function ensureMobileAppLoaded(kind: string | undefined) {
		const key = loaderKeyFor(kind);
		if (key) ensureMobileAppLoadedByKey(key);
	}

	function retryMobileApp(key: MobileAppLoaderKey) {
		const rest = { ...failedApps };
		delete rest[key];
		failedApps = rest;
		ensureMobileAppLoadedByKey(key);
	}

	// Preload the lesson's target app so tapping it opens instantly.
	$effect(() => {
		if (targetApp?.kind) untrack(() => ensureMobileAppLoaded(targetApp.kind));
	});
	$effect(() => {
		if (currentApp?.kind) untrack(() => ensureMobileAppLoaded(currentApp.kind));
	});

	let wrongTaps = $state(0);
	let showHint = $state(false);
	let done = $state(false);
	let feedback = $state(''); // announced via aria-live

	// The success delay must not fire after the lesson is left/unmounted
	// (same guard as MobileTapLesson).
	let completeTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => {
		destroyed = true;
		clearTimeout(completeTimer);
	});

	// Elderly-friendly scoring: full marks first try, gentle penalty otherwise.
	// The hint appears AUTOMATICALLY after 2 misses — it is guidance we chose to
	// give, not something the learner "paid" for, so it never lowers the score
	// further (codex review: auto-help must not be a severe penalty).
	function scoreFor(wrong: number): number {
		return wrong === 0 ? 100 : 80;
	}

	function succeed() {
		practice.progress();
		done = true;
		feedback = config.successMessage ?? localize('Μπράβο! Τα κατάφερες.', 'Well done! You did it.');
		clearTimeout(completeTimer);
		completeTimer = setTimeout(() => onComplete(scoreFor(wrongTaps)), 900);
	}

	function miss(message: string) {
		if (!embedded) practice.miss();
		wrongTaps += 1;
		feedback = message;
		// After a couple of misses, highlight the right path (guide, never punish).
		if (wrongTaps >= 2) showHint = true;
	}

	/** Single entry point for every semantic event the simulation emits. */
	function dispatch(action: string, data: Record<string, unknown> = {}) {
		if (done) return;
		onEvent?.(action, data);

		if (action === 'mobile-app-opened') {
			currentAppId = data.appId as string;
			openedIds = [currentAppId, ...openedIds.filter((id) => id !== currentAppId)];
		}
		// A guide's phone is for trying things out: nothing scores or misses.
		if (embedded) return;

		if (checkGoalMatch(config.goal, action, data, goalConfig)) {
			succeed();
			return;
		}

		if (
			(action === 'mobile-app-opened' &&
				data.appId === config.targetAppId &&
				!isForceCloseLesson) ||
			(action === 'mobile-qr-scanned' && config.goal === 'mobile-scan-qr') ||
			(action === 'mobile-digit-typed' &&
				config.goal === 'mobile-dial-number' &&
				typeof data.number === 'string' &&
				config.targetNumber?.replace(/\D/g, '').startsWith(data.number))
		)
			practice.progress();

		if (action === 'mobile-app-opened' && config.targetAppId && data.appId !== config.targetAppId) {
			// Only a lesson that expects a specific app treats a different tap as a
			// miss. System-control lessons (screenshot) have no targetAppId, so
			// exploring apps must not penalise the learner.
			miss(
				localize(
					`Όχι αυτό. Ψάξε το «${targetApp?.label ?? ''}».`,
					`Not that one. Look for "${targetApp?.label ?? ''}".`
				)
			);
		} else if (action === 'mobile-call-placed') {
			// A call happened but didn't satisfy the goal (wrong number/contact).
			miss(
				data.contactId
					? localize(
							'Κάλεσες άλλη επαφή. Δοκίμασε ξανά.',
							'You called a different contact. Try again.'
						)
					: localize(
							'Καλέσατε διαφορετικό αριθμό. Σβήστε τον και δοκιμάστε ξανά.',
							'You called the wrong number. Clear it and try again.'
						)
			);
		} else if (action === 'mobile-videocall-started') {
			miss(
				localize(
					'Ξεκινήσατε βιντεοκλήση με άλλη επαφή. Κλείστε την και δοκιμάστε ξανά.',
					'You started a video call with a different contact. End it and try again.'
				)
			);
		} else if (
			action === 'mobile-message-sent' &&
			config.targetPhotoId &&
			config.targetConversationId === data.conversationId
		) {
			miss(
				localize(
					'Σωστή ομάδα. Τώρα πατήστε το εικονίδιο της φωτογραφίας.',
					'Right group. Now tap the photo icon.'
				)
			);
		} else if (action === 'mobile-photo-sent' && config.targetPhotoId) {
			miss(
				localize(
					'Ελέγξτε το όνομα της ομάδας. Επιλέξτε «Οικογένεια».',
					'Check the group name. Select Family.'
				)
			);
		} else if (action === 'mobile-message-sent') {
			miss(
				localize(
					'Το μήνυμα πήγε σε άλλη συνομιλία. Δοκιμάστε τη συνομιλία που ζητά το μάθημα.',
					"The message didn't go where it should. Try another conversation."
				)
			);
		} else if (action === 'mobile-font-size-set') {
			miss(localize('Σχεδόν! Δοκιμάστε άλλο μέγεθος.', 'Almost! Try another size.'));
		} else if (action === 'mobile-wifi-connected') {
			miss(
				localize(
					'Συνδεθήκατε σε άλλο δίκτυο. Δοκιμάστε ξανά.',
					'You connected to a different network. Try again.'
				)
			);
		} else if (action === 'mobile-qr-link-opened') {
			// The link was opened but its host is not the official domain.
			miss(
				localize(
					'Αυτή η διεύθυνση δεν είναι το επίσημο gov.gr — καλύτερα να μην την ανοίξετε.',
					"Careful: this address isn't the official gov.gr. Better not open it."
				)
			);
		} else if (action === 'mobile-app-updated') {
			miss(
				localize(
					'Ενημερώσατε άλλη εφαρμογή. Δοκιμάστε αυτή που ζητά το μάθημα.',
					'You updated a different app. Look for the one the lesson asks for.'
				)
			);
		} else if (action === 'mobile-quick-toggle') {
			miss(
				localize(
					'Δοκιμάστε το άλλο πλακίδιο: διαβάστε τα ονόματα και πατήστε αυτό που ζητά το μάθημα.',
					'Wrong tile. Read the names and tap the one the lesson asks for.'
				)
			);
		} else if (action === 'mobile-app-installed') {
			miss(
				localize(
					'Δεν είναι η επίσημη εφαρμογή. Κοιτάξτε ποιος την έχει φτιάξει (κάτω από το όνομα).',
					"This isn't the official app. Check who made it (under the name)."
				)
			);
		} else if (action === 'mobile-assistant-command') {
			miss(
				localize(
					'Ο βοηθός δεν το κατάλαβε καλά. Διαλέξτε μια πιο ξεκάθαρη διατύπωση.',
					"The assistant didn't understand well. Choose a clearer phrase."
				)
			);
		} else if (action === 'mobile-sms-verdict') {
			miss(
				localize(
					'Κοιτάξτε ξανά: άγνωστος αποστολέας και σύνδεσμος που πιέζει είναι σημάδια απάτης.',
					'Look again: an unknown sender and a pushy link is suspicious.'
				)
			);
		} else if (action === 'mobile-2fa-submitted') {
			miss(
				localize(
					'Δεν ταιριάζει ο κωδικός. Ρίξτε μια ματιά ξανά στο SMS και γράψτε τα ίδια ψηφία.',
					'Wrong code. Look at the SMS again and type the same digits.'
				)
			);
		}
	}

	function goHome() {
		currentAppId = null;
		showQuickSettings = false;
		showRecents = false;
		onEvent?.('mobile-home', {});
	}

	// Screenshot lesson: show the physical bezel buttons and turn the correct
	// platform chord into the semantic event. The truthful combination lives in
	// the capability profile, not in the lesson config (codex plan review).
	const isScreenshotLesson = embedded || config.goal === 'mobile-screenshot';
	const flat = $derived(!!surface.platform && !isScreenshotLesson);
	const screenshotChord = mobilePlatformCapabilities[config.variant].screenshotChord;

	function handleSystemChord(chord: string) {
		if (done) return;
		if (chord === screenshotChord) {
			dispatch('mobile-screenshot-taken', { chord });
		} else if (!embedded) {
			miss(
				localize(
					'Άλλος συνδυασμός κουμπιών. Δοκίμασε ξανά τα δύο σωστά κουμπιά μαζί.',
					'Wrong button combination. Try the two right buttons together again.'
				)
			);
		}
	}

	// Recent-apps layer (force-close lesson): the learner opens recents and
	// dismisses the frozen app card. The event carries the appId (by design).
	const isForceCloseLesson = config.goal === 'mobile-force-close';
	// Samsung and Xiaomi always show a recents button, so there it always works:
	// outside this lesson it lists what the learner opened and scores nothing.
	const hasRecents = isForceCloseLesson || variant === 'samsung' || variant === 'xiaomi';
	let openedIds = $state<string[]>([]);

	// Quick-settings pull-down (esm001-c2-s6): only in lessons that need it.
	const isQuickToggleLesson = embedded || config.goal === 'mobile-quick-toggle';
	let showQuickSettings = $state(false);
	let showRecents = $state(false);

	const coaching = $derived(!embedded && !done);
	const unobstructed = $derived(coaching && !showQuickSettings && !showRecents);
	const coach = $derived(
		unobstructed && currentAppId === config.targetAppId && !isForceCloseLesson ? config : undefined
	);

	function dismissRecent(appId: string) {
		if (done) return;
		openedIds = openedIds.filter((id) => id !== appId);
		if (currentAppId === appId) currentAppId = null;
		if (!isForceCloseLesson) return;
		dispatch('mobile-app-force-closed', { appId });
		if (appId === config.targetAppId) {
			showRecents = false; // frozen app closed → back to a responsive phone
		} else {
			miss(
				localize(
					'Έκλεισες άλλη εφαρμογή. Ψάξε αυτή που «κόλλησε».',
					'You closed a different app. Look for the one that is "stuck".'
				)
			);
		}
	}

	/** Back to an app from its recents card: navigation, not a new «app opened». */
	function reopenRecent(appId: string) {
		if (isForceCloseLesson && appId === config.targetAppId) {
			// Guidance only: looking at the frozen app is not a mistake.
			feedback = localize(
				'Αυτή η εφαρμογή κόλλησε και δεν ανοίγει. Πάτησε «Κλείσιμο» κάτω από την κάρτα της.',
				'This app is stuck and won\'t open. Tap "Close" under its card.'
			);
			return;
		}
		currentAppId = appId;
		showRecents = false;
	}
</script>

{#if embedded}
	<!-- Inside a guide the stage is shorter than the phone: shrink it to fit. The
	     stage is absolute, so its height comes from the guide, never from the phone.
	     The sizing styles are inline: without them the scale would feed back into itself. -->
	<div style:position="relative" style:height="100%">
		<div
			class="flex items-start justify-center bg-slate-100 py-2"
			style:position="absolute"
			style:inset="0"
			style:overflow="hidden"
			bind:clientWidth={stageWidth}
			bind:clientHeight={stageHeight}
		>
			<!-- offsetHeight ignores the transform, so the scale does not change it. -->
			<div style:width="{phoneWidth * phoneScale}px" style:height="{phoneHeight * phoneScale}px">
				<div
					style:width="max-content"
					style:transform-origin="top left"
					style:transform="scale({phoneScale})"
					bind:offsetWidth={phoneWidth}
					bind:offsetHeight={phoneHeight}
				>
					{@render phoneFrame()}
				</div>
			</div>
		</div>
	</div>
{:else}
	<LessonTemplate {lesson} {onBack}>
		<div
			class={flat
				? 'flex h-full w-full flex-col items-center gap-2 py-1'
				: 'flex w-full flex-col items-center gap-4 py-4'}
		>
			<p
				class="max-w-md text-center text-lg font-semibold text-foreground"
				class:compact-prompt={flat}
			>
				{config.prompt}
			</p>

			{@render phoneFrame()}

			<!-- Calm, non-blocking feedback (aria-live so it is announced) -->
			<p
				class="shrink-0 text-center text-base font-medium"
				class:sr-only={flat && !feedback}
				class:text-emerald-600={done}
				class:text-amber-700={!done && feedback}
				role="status"
				aria-live="polite"
			>
				{feedback}
			</p>

			{#if showHint && !done && config.hint}
				<p class="text-center text-sm text-muted-foreground">{config.hint}</p>
			{/if}
		</div>
	</LessonTemplate>
{/if}

{#snippet phoneFrame()}
	<MobileFrame
		{flat}
		{variant}
		{phone}
		time={phoneTime(now)}
		onHome={goHome}
		onRecents={hasRecents && !done
			? () => {
					showQuickSettings = false;
					if (unobstructed && isForceCloseLesson) practice.progress();
					showRecents = true;
				}
			: undefined}
		coachHome={unobstructed && !!currentAppId && !!targetApp && !isForceCloseLesson && !coach}
		coachChord={unobstructed && isScreenshotLesson ? screenshotChord : undefined}
		coachRecents={unobstructed && isForceCloseLesson}
		coachPull={unobstructed && isQuickToggleLesson}
		showSystemButtons={isScreenshotLesson}
		onSystemChord={handleSystemChord}
		onPullDown={isQuickToggleLesson && !done
			? () => {
					if (unobstructed) practice.progress();
					showQuickSettings = true;
					showRecents = false;
				}
			: undefined}
		class={embedded ? 'my-2 w-[22rem]' : 'my-2'}
	>
		{#if showQuickSettings}
			<QuickSettingsPanel
				{variant}
				{phone}
				coachTile={coaching ? config.targetTile : undefined}
				onToggle={(tile, on) => dispatch('mobile-quick-toggle', { tile, on })}
				onClose={() => (showQuickSettings = false)}
			/>
		{/if}
		{#if showRecents}
			<RecentApps
				apps={config.apps}
				{variant}
				recentAppIds={isForceCloseLesson ? (config.recentAppIds ?? []) : openedIds}
				frozenAppId={isForceCloseLesson ? (config.targetAppId ?? null) : null}
				{coaching}
				onOpen={reopenRecent}
				onDismiss={dismissRecent}
				onClose={() => (showRecents = false)}
			/>
		{/if}
		{#if currentApp === null}
			<MobileHomeScreen
				{variant}
				{now}
				apps={config.apps}
				dockAppIds={config.dockAppIds ?? []}
				coachApp={unobstructed && !isForceCloseLesson ? config.targetAppId : undefined}
				onOpenApp={(appId) => dispatch('mobile-app-opened', { appId })}
				highlightAppId={showHint && !done ? (config.targetAppId ?? null) : null}
				disabled={done}
			/>
		{:else if currentApp.kind === 'phone'}
			{@const PhoneComp = loadedApps.phone}
			{#if PhoneComp}
				<PhoneComp
					{coach}
					onEvent={dispatch}
					contacts={config.contacts ?? []}
					variant={appVariant}
				/>
			{:else}
				{@render mobileAppFallback('phone')}
			{/if}
		{:else if currentApp.kind === 'messages' || currentApp.kind === 'viber'}
			{@const MessagingComp = loadedApps.messages}
			{#if MessagingComp}
				<MessagingComp
					{coach}
					onEvent={dispatch}
					variant={appVariant}
					conversations={config.conversations ?? []}
					channel={currentApp.kind === 'viber' ? 'viber' : 'sms'}
					title={currentApp.label}
					verdictConversationId={config.goal === 'mobile-spot-scam-sms'
						? (config.targetConversationId ?? null)
						: null}
				/>
			{:else}
				{@render mobileAppFallback('messages')}
			{/if}
		{:else if currentApp.kind === 'settings'}
			{@const SettingsComp = loadedApps.settings}
			{#if SettingsComp}
				<SettingsComp
					{coach}
					onEvent={dispatch}
					wifiNetworks={config.wifiNetworks ?? []}
					variant={appVariant}
					{phone}
				/>
			{:else}
				{@render mobileAppFallback('settings')}
			{/if}
		{:else if currentApp.kind === 'camera'}
			{@const CameraComp = loadedApps.camera}
			{#if CameraComp}
				<CameraComp
					{coach}
					onEvent={dispatch}
					variant={appVariant}
					qrUrl={config.qrUrl ?? ''}
					targetHost={config.targetHost ?? ''}
				/>
			{:else}
				{@render mobileAppFallback('camera')}
			{/if}
		{:else if currentApp.kind === 'store'}
			{@const StoreComp = loadedApps.store}
			{#if StoreComp}
				<StoreComp
					{coach}
					onEvent={dispatch}
					variant={appVariant}
					items={config.storeItems ?? []}
					storeName={config.storeName ?? localize('Κατάστημα εφαρμογών', 'App store')}
				/>
			{:else}
				{@render mobileAppFallback('store')}
			{/if}
		{:else if currentApp.kind === 'assistant'}
			{@const AssistantComp = loadedApps.assistant}
			{#if AssistantComp}
				<AssistantComp
					onEvent={dispatch}
					intent={config.intent ?? ''}
					variant={appVariant}
					phrases={config.phrases ?? []}
					coach={!!coach}
				/>
			{:else}
				{@render mobileAppFallback('assistant')}
			{/if}
		{:else if currentApp.kind === 'browser'}
			{@const BrowserComp = loadedApps.browser}
			{#if BrowserComp}
				<BrowserComp
					{coach}
					onEvent={dispatch}
					variant={appVariant}
					url={config.loginUrl ?? ''}
					code={config.twofaCode ?? ''}
					serviceName={config.serviceName ?? undefined}
				/>
			{:else}
				{@render mobileAppFallback('browser')}
			{/if}
		{:else if currentApp.id === 'photos'}
			<PhotosApp {variant} title={currentApp.label} />
		{:else}
			<!-- Inert placeholder for apps that are scenery in this lesson -->
			<div
				class="flex min-h-full flex-col items-center justify-center gap-3 bg-white px-8 pt-[var(--sat)] pb-[var(--sab)] text-center"
			>
				<AppIcon
					id={currentApp.id}
					kind={currentApp.kind}
					emoji={currentApp.icon}
					platform={variant}
					fallbackClass={currentApp.color}
					class="h-20 w-20 rounded-[22px] text-4xl shadow-md"
				/>
				<p class="text-xl font-semibold text-slate-900">{currentApp.label}</p>
				<p class="text-base text-slate-600">
					{localize(
						'Αυτή η εφαρμογή δεν χρειάζεται σε αυτό το μάθημα.',
						"This app isn't needed in this lesson."
					)}
					{variant === 'samsung' || variant === 'xiaomi'
						? localize('Πάτησε το μεσαίο κουμπί κάτω', 'Tap the middle button at the bottom')
						: localize('Πάτησε τη γραμμή κάτω', 'Tap the bar at the bottom')}
					{localize('για να γυρίσεις στην αρχική οθόνη.', 'to go back to the home screen.')}
				</p>
			</div>
		{/if}
	</MobileFrame>
{/snippet}

{#snippet mobileAppFallback(key: MobileAppLoaderKey)}
	<div
		class="flex h-full items-center justify-center bg-white px-4 pt-[var(--sat)] pb-[var(--sab)] text-center"
	>
		{#if failedApps[key]}
			<div class="flex flex-col items-center gap-3" role="alert">
				<p class="text-base text-slate-700">
					{localize('Δεν ήταν δυνατή η φόρτωση της εφαρμογής.', "The app couldn't load.")}
				</p>
				<button
					type="button"
					class="min-h-11 rounded-lg border-2 border-slate-400 bg-white px-4 py-2 text-base font-semibold hover:bg-slate-50 focus-visible:ring-4 focus-visible:ring-blue-300 focus-visible:outline-none"
					data-coach={coach ? localize('Δοκιμάστε ξανά.', 'Try again.') : undefined}
					onclick={() => retryMobileApp(key)}
				>
					{localize('Δοκιμάστε ξανά', 'Try again')}
				</button>
			</div>
		{:else}
			<p class="text-sm text-slate-600" role="status" aria-live="polite">
				{localize('Φόρτωση εφαρμογής…', 'Loading app…')}
			</p>
		{/if}
	</div>
{/snippet}

<style>
	/* The current step is already pinned immediately above the app. */
	:global(.lesson-stage.guided) .compact-prompt {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
</style>
