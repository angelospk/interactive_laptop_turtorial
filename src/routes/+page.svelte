<script lang="ts">
	import { resolve } from '$lib/i18n/paths';
	import TextSizeToggle from '$lib/components/TextSizeToggle.svelte';
	import { appState } from '$lib/appState.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { toast } from 'svelte-sonner';
	import LogoutButton from '$lib/components/LogoutButton.svelte';
	import LanguageToggle from '$lib/components/LanguageToggle.svelte';
	import * as m from '$lib/paraglide/messages.js';
	import {
		BookOpen,
		ArrowRight,
		Check,
		HeartHandshake,
		HelpCircle,
		ShieldAlert,
		UserRound
	} from '@lucide/svelte';
	import {
		categoryTitle,
		groupModulesForHome,
		deviceResumeModuleOrder,
		getModuleDevices,
		getModuleCompletion,
		isModuleForDevice,
		type GroupedModules,
		type ModuleDevice
	} from '$lib/config/moduleOrganization';
	import DeviceOnboarding from '$lib/components/DeviceOnboarding.svelte';
	import ResumeCard from '$lib/components/ResumeCard.svelte';
	import StarterCard from '$lib/components/StarterCard.svelte';
	import SiteTour, { type SiteTourStep } from '$lib/components/SiteTour.svelte';
	import LevelUpBanner from '$lib/components/LevelUpBanner.svelte';
	import SkillLevelDialog from '$lib/components/SkillLevelDialog.svelte';
	import { skillLevelLabel } from '$lib/components/SkillLevelPicker.svelte';
	import LessonSteps from '$lib/components/LessonSteps.svelte';
	import { moduleIcon } from '$lib/config/moduleIcons';
	import { splitTrialTitle } from '$lib/utils/moduleTitle';
	import {
		describeGap,
		pickResumePoint,
		type ResumeLesson,
		type ResumeProgress
	} from '$lib/resume';
	import { localProgress } from '$lib/localProgress.svelte';
	import { IS_STATIC_SITE } from '$lib/runtimeConfig';
	import { localize } from '$lib/i18n/ui';
	import { pickStarterLesson, splitGroupsForLevel } from '$lib/homeLevel';
	import LessonFinder from '$lib/components/LessonFinder.svelte';
	import PhoneStart from '$lib/components/PhoneStart.svelte';
	import { phoneSurface } from '$lib/lessons/phoneSurface.svelte';

	type HomeModule = { id: string; titleKey: string; descriptionKey: string | null };

	// Cast messages to an indexable map to avoid indexing errors until types are generated
	const messages = m as unknown as Record<string, (params?: Record<string, unknown>) => string>;

	// Get progress from server
	let { data } = $props();
	const screen = phoneSurface();
	const phone = $derived(screen.platform);

	const progress = $derived(
		(IS_STATIC_SITE ? localProgress.progress : (data.progress ?? {})) as Record<
			string,
			ResumeProgress
		>
	);

	function getCompletion(moduleId: string) {
		return getModuleCompletion(moduleId, data.moduleLessonIds, progress);
	}
	function lessonCount(moduleId: string) {
		const ids = data.moduleLessonIds?.[moduleId] ?? [];
		return { done: ids.filter((id) => progress[id]?.completed).length, total: ids.length };
	}

	function moduleTitle(module: { id: string; titleKey: string }) {
		return splitTrialTitle(messages[module.titleKey] ? messages[module.titleKey]() : module.id);
	}

	// Group name in a column of its own, its modules beside it.
	const sectionClass =
		'grid grid-cols-1 gap-5 py-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10 lg:py-10';
	const quickLinkClass =
		'inline-flex min-h-12 items-center rounded-lg px-2 text-base font-medium text-brand underline decoration-brand/40 underline-offset-4 hover:decoration-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand';

	// ── Device-aware prioritisation (ROADMAP Φάση 1) ──────────────────────────
	const DEVICE_META: Record<ModuleDevice, { label: string }> = {
		windows: { label: 'Windows' },
		mac: { label: 'Mac' },
		android: { label: 'Android' },
		iphone: { label: 'iPhone' }
	};

	const preferredDevice = $derived(
		(IS_STATIC_SITE
			? localProgress.preferredDevice
			: (data.user?.preferredDevice ?? null)) as ModuleDevice | null
	);
	// Each module appears once: device-specific modules up top, relevant ones in
	// their themed categories, other-device modules folded away below.
	let homeGroups = $derived(groupModulesForHome(data.modules ?? [], preferredDevice));
	let deviceModules = $derived(homeGroups.deviceModules);
	let groupedModules = $derived(homeGroups.primaryGroups);
	let otherGroups = $derived(homeGroups.otherGroups);
	let otherModuleCount = $derived(
		otherGroups.reduce((count, group) => count + group.modules.length, 0)
	);
	let subtitleKey = $derived(
		preferredDevice ? `device_subtitle_${preferredDevice}` : 'app_subtitle'
	);

	let changeDeviceOpen = $state(false);
	let siteTourOpen = $state(false);
	let tourContainer = $state<HTMLElement>();

	const homeTourSteps: readonly SiteTourStep[] = $derived([
		{
			id: 'text-size',
			target: 'home-text-size',
			title: localize('Μεγαλύτερα γράμματα', 'Bigger text'),
			text: localize(
				'Αν δυσκολεύεσαι να διαβάσεις, πάτησε εδώ για να μεγαλώσεις ή να μικρύνεις τα γράμματα. Η ρύθμιση ισχύει για όλη τη σελίδα.',
				'If reading feels hard, tap here to make the letters bigger or smaller. It changes the text across the whole page.'
			)
		},
		{
			id: 'main-cta',
			target: 'home-main-cta',
			title: localize('Το επόμενο βήμα σου', 'Your next step'),
			text: phone
				? localize(
						'Διαλέξτε μία σύντομη άσκηση για το κινητό σας. Για τα μαθήματα υπολογιστή θα δείτε πρώτα ένα παράδειγμα.',
						'Choose a short phone exercise. Computer lessons start with a preview.'
					)
				: localize(
						'Εδώ θα βρεις το μάθημα που σου προτείνουμε να ξεκινήσεις ή να συνεχίσεις. Πάτησέ το και θα πας κατευθείαν.',
						'Here is the lesson we suggest you start or continue next. Tap it to go straight there.'
					)
		},
		{
			id: 'level-row',
			target: 'home-level-row',
			title: localize('Το επίπεδό σου', 'Your level'),
			text: localize(
				'Διαλέξτε πόση καθοδήγηση θέλετε στις ασκήσεις. Μπορείτε να το αλλάξετε όποτε θέλετε.',
				'Choose how much guidance you want during practice. You can change this at any time.'
			)
		},
		{
			id: 'synergos',
			target: 'home-synergos',
			title: localize('Για τον βοηθό σου', 'For your helper'),
			text: localize(
				'Αν έχεις κάποιον που σε βοηθάει με τον υπολογιστή, εδώ υπάρχει μια σελίδα ειδικά γι’ αυτόν, με απλές συμβουλές.',
				'If someone helps you with the computer, this page has simple tips made just for them.'
			)
		},
		{
			id: 'modules',
			target: 'home-modules',
			title: localize('Τα μαθήματα ανά θέμα', 'Lessons by topic'),
			text: localize(
				'Τα μαθήματα είναι χωρισμένα σε θέματα. Όσα δεν χρειάζεσαι τώρα είναι διπλωμένα, αλλά μπορείς να τα ανοίξεις όποτε θέλεις πατώντας πάνω τους.',
				'Lessons are grouped by topic. Ones you do not need now are folded, and you can open them whenever you like.'
			)
		}
	]);

	// Wiping every completed lesson cannot be undone, so it is never one click.
	let resetConfirmOpen = $state(false);
	async function confirmReset() {
		resetConfirmOpen = false;
		if (await appState.resetProgress()) toast.success(messages.progress_reset_done());
		else toast.error(messages.progress_reset_failed());
	}

	// Where they were, and where they go next. Recomputed rather than stored:
	// the progress map is already here, and a stored "current lesson" would go
	// stale the moment a lesson is disabled or reordered.
	let resume = $derived(
		pickResumePoint((data.lessons ?? []) as ResumeLesson[], progress, new Date(), {
			moduleOrder: deviceResumeModuleOrder(data.modules ?? [], preferredDevice),
			isRelevant: preferredDevice
				? (moduleId) => isModuleForDevice(moduleId, preferredDevice!)
				: undefined
		})
	);
	// Reading lessons carry their Greek title directly as titleKey; show it
	// instead of the URL key when the next lesson is a reading.
	const lessonTitle = (lesson: ResumeLesson) =>
		typeof messages[lesson.titleKey] === 'function'
			? messages[lesson.titleKey]()
			: lesson.titleKey || lesson.lessonKey;

	// The module "Συνέχεια" leads into, for the screen on the card.
	let nextModule = $derived.by(() => {
		const module = (data.modules ?? []).find(({ id }) => id === resume.next?.moduleId);
		return module
			? { id: module.id, title: moduleTitle(module).title, ...lessonCount(module.id) }
			: null;
	});

	// ── Skill levels (phase 2, static build) ───────────────────────────────────
	let skillDialogOpen = $state(false);
	let levelUpAccepted = $state(false);
	const skillLevel = $derived(IS_STATIC_SITE ? localProgress.skillLevel : 'familiar');
	const levelUpOffer = $derived(IS_STATIC_SITE ? localProgress.levelUpOffer : null);
	const pendingHydration = $derived(IS_STATIC_SITE && !localProgress.hydrated);
	const deviceMeta = $derived(preferredDevice ? DEVICE_META[preferredDevice] : null);
	let groupSplit = $derived(
		IS_STATIC_SITE
			? splitGroupsForLevel(groupedModules, skillLevel)
			: { open: groupedModules, folded: [] as GroupedModules<HomeModule>[] }
	);
	let openGroups = $derived(groupSplit.open);
	let foldedGroups = $derived(groupSplit.folded);
	let foldedModuleCount = $derived(
		foldedGroups.reduce((count, group) => count + group.modules.length, 0)
	);
	let totalModuleCount = $derived((data.modules ?? []).length);
	let starterLesson = $derived(
		IS_STATIC_SITE && skillLevel === 'new'
			? resume.next && resume.last === resume.next && progress[resume.next.id]?.inProgress
				? resume.next
				: pickStarterLesson((data.lessons ?? []) as ResumeLesson[], progress, preferredDevice)
			: null
	);
</script>

<main bind:this={tourContainer} class="relative min-h-[100dvh] bg-desk" class:phone-home={!!phone}>
	<div class="mx-auto max-w-6xl px-4 py-4 sm:px-6 md:py-6">
		<!-- Header -->
		<header
			class="mb-10 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10.5rem),1fr))] items-center gap-2 sm:flex sm:flex-wrap lg:mb-12 lg:justify-between lg:gap-4"
		>
			<div class="contents lg:flex lg:items-center lg:gap-2">
				{#if !phone && !(IS_STATIC_SITE && skillLevel === 'new')}
					<Button
						variant="ghost"
						href={resolve('/library')}
						class="-ms-1 h-11 justify-start gap-2 rounded-[10px] text-base hover:bg-foreground/5 has-[>svg]:px-1 sm:-ms-3 sm:has-[>svg]:px-3"
					>
						<BookOpen class="size-5 text-muted-foreground" strokeWidth={1.75} />
						{localize('Βιβλιοθήκη', 'Library')}
					</Button>
				{/if}
				<Button
					variant="ghost"
					onclick={() => (siteTourOpen = true)}
					class="min-h-12 justify-start gap-2 rounded-[10px] text-base hover:bg-foreground/5 has-[>svg]:px-1 sm:has-[>svg]:px-3"
					data-testid="open-site-tour"
				>
					<HelpCircle class="size-5 text-muted-foreground" strokeWidth={1.75} />
					{phone
						? localize('Βοήθεια', 'Help')
						: localize('Πώς λειτουργεί η σελίδα', 'How this page works')}
				</Button>
				{#if !phone && (data.user || IS_STATIC_SITE)}
					<Button
						variant="ghost"
						href={resolve('/synergos')}
						class="h-11 justify-start gap-2 rounded-[10px] text-base hover:bg-foreground/5 has-[>svg]:px-1 sm:has-[>svg]:px-3"
						data-wizard-target="home-synergos"
					>
						<HeartHandshake class="size-5 text-muted-foreground" strokeWidth={1.75} />
						{localize('Για τον βοηθό μου', 'For my helper')}
					</Button>
				{/if}
			</div>
			<div class="contents lg:flex lg:items-center lg:gap-3">
				<div class="col-span-full grid sm:block" data-wizard-target="home-text-size">
					<TextSizeToggle compact={!!phone} />
				</div>
				<LanguageToggle />
				{#if data.user}
					<LogoutButton />
				{/if}
			</div>
		</header>
		{#if IS_STATIC_SITE && localProgress.storageUnavailable}
			<p
				role="status"
				class="mb-5 rounded-xl border border-amber-500 bg-amber-50 p-4 text-lg text-amber-950"
			>
				{localize(
					'Μπορείτε να κάνετε εξάσκηση. Η συσκευή δεν αποθηκεύει την πρόοδό σας. Αν κλείσετε ή ανανεώσετε τη σελίδα, μπορεί να χαθεί.',
					'You can practise here. Your progress could be lost when you close or reload this page because browser storage is unavailable.'
				)}
			</p>
		{/if}

		<!-- Hero -->
		<div>
			<section class="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
				<div>
					<h1 class="text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
						{messages.app_title()}
					</h1>
					{#if !phone}
						<p
							class="mt-3 text-lg text-muted-foreground sm:text-xl"
							class:invisible={pendingHydration}
						>
							{messages[subtitleKey]?.() ?? messages.app_subtitle()}
						</p>
					{:else}
						<button
							type="button"
							class="inline-flex min-h-12 items-center gap-2 text-base font-medium text-brand underline underline-offset-4"
							onclick={() => (changeDeviceOpen = true)}
						>
							{localize('Μαθήματα για', 'Lessons for')}
							{DEVICE_META[phone].label} · {localize('Αλλαγή', 'Change')}
						</button>
					{/if}
				</div>
				{#if deviceMeta && !phone}
					<Button
						variant="outline"
						onclick={() => (changeDeviceOpen = true)}
						class="key h-auto min-h-12 px-4 text-base whitespace-normal"
						>{messages.change_device()}</Button
					>
				{/if}
				{#if data.user}
					<!-- On a shared computer this says whose lessons these are. -->
					<p class="flex items-center gap-2 text-base text-foreground">
						<UserRound class="size-5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
						{data.user.displayName || data.user.username}
					</p>
				{/if}
			</section>
		</div>

		<!-- Module grid, grouped into themed categories -->
		{#snippet moduleCard(module: { id: string; titleKey: string; descriptionKey: string | null })}
			{@const completion = getCompletion(module.id)}
			{@const count = lessonCount(module.id)}
			{@const done = completion.allComplete}
			{@const baseDone = completion.baseComplete && !completion.allComplete}
			{@const deviceTags = getModuleDevices(module.id)}
			{@const heading = moduleTitle(module)}
			{@const Icon = moduleIcon(module.id)}
			<a
				href={resolve('/modules/[id]', { id: module.id })}
				class="group flex flex-col rounded-[14px] border border-hairline bg-card p-5 transition-colors duration-150 hover:border-foreground/30 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
			>
				<div class="flex gap-4">
					<span
						class="key flex size-12 shrink-0 items-center justify-center {done || baseDone
							? 'key-done'
							: ''}"
					>
						<Icon class="size-6" strokeWidth={1.5} aria-hidden="true" />
					</span>
					<div class="min-w-0">
						<h3 class="text-lg leading-6 font-semibold text-foreground sm:text-xl">
							{heading.title}
						</h3>
						<p class="mt-1 line-clamp-2 text-base leading-6 text-muted-foreground">
							{module.descriptionKey && messages[module.descriptionKey]
								? messages[module.descriptionKey]()
								: ''}
						</p>
						{#if deviceTags || heading.trial}
							<p class="mt-2 text-sm text-muted-foreground">
								{[
									...(deviceTags ?? []).map((tag) => DEVICE_META[tag].label),
									...(heading.trial ? [messages.module_trial()] : [])
								].join(' · ')}
							</p>
						{/if}
					</div>
				</div>

				<div class="mt-auto pt-5">
					<LessonSteps done={count.done} total={count.total} />
					<div class="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
						<!-- Base-path completion never demotes to a bare count (codex plan review) -->
						<span
							class="inline-flex flex-wrap items-center text-sm text-muted-foreground tabular-nums"
						>
							{#if done}
								<span class="inline-flex items-center gap-1 font-medium text-success">
									<Check class="size-4" strokeWidth={2} aria-hidden="true" />
									{messages.badge_completed()}
								</span>
							{:else if baseDone}
								<span class="inline-flex items-center gap-1 font-medium text-success">
									<Check class="size-4" strokeWidth={2} aria-hidden="true" />
									{localize('Βασική διαδρομή', 'Core path')}
								</span>
								{#if completion.extensionCompleted < completion.extensionTotal}
									<span class="ms-1">
										{localize(
											`+${completion.extensionCompleted}/${completion.extensionTotal} επιπλέον`,
											`+${completion.extensionCompleted}/${completion.extensionTotal} extra`
										)}
									</span>
								{/if}
							{:else}
								{messages.lessons_done_of({
									done: String(count.done),
									total: String(count.total)
								})}
							{/if}
						</span>
						<span
							class="inline-flex items-center gap-2 text-base font-medium {done
								? 'text-foreground'
								: 'text-brand'}"
						>
							{done
								? messages.module_review()
								: count.done > 0
									? messages.module_continue()
									: messages.module_start()}
							<ArrowRight class="size-5" strokeWidth={1.75} aria-hidden="true" />
						</span>
					</div>
				</div>
			</a>
		{/snippet}

		<!-- "Για τη συσκευή σου" — device-aware prioritisation (not hiding, ROADMAP §1) -->
		{#snippet deviceSection()}
			{#if preferredDevice && deviceMeta}
				<section class={sectionClass}>
					<div class="flex flex-wrap items-center justify-between gap-2 lg:block">
						<h2 class="text-xl leading-7 font-semibold text-foreground">
							{messages.for_your_device()} · {deviceMeta.label}
						</h2>
					</div>
					{#if deviceModules.length}
						<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
							{#each deviceModules as module (module.id)}
								{@render moduleCard(module)}
							{/each}
						</div>
					{:else}
						<p class="max-w-2xl text-base text-muted-foreground">
							{localize('Τα ξεχωριστά μαθήματα για ', 'Separate lessons for ')}<strong
								class="font-medium text-foreground">{deviceMeta.label}</strong
							>
							{localize(
								'έρχονται σύντομα. Στο μεταξύ, όλα τα μαθήματα πιο κάτω ισχύουν και για τη δική σου συσκευή.',
								'are coming soon. In the meantime, all the lessons below also apply to your device.'
							)}
						</p>
					{/if}
				</section>
			{/if}
		{/snippet}

		{#snippet groupSections(groups: GroupedModules<HomeModule>[])}
			{#each groups as group (group.category?.id)}
				<section class={sectionClass}>
					<h2 class="text-xl leading-7 font-semibold text-foreground">
						{group.category ? categoryTitle(group.category, m) : ''}
					</h2>
					<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
						{#each group.modules as module (module.id)}
							{@render moduleCard(module)}
						{/each}
					</div>
				</section>
			{/each}
		{/snippet}

		<div class={pendingHydration ? 'invisible' : ''}>
			<div data-wizard-target="home-main-cta">
				{#if phone}
					<PhoneStart
						lessons={data.lessons}
						platform={phone}
						{progress}
						last={resume.last}
						{lessonTitle}
					/>
				{:else if IS_STATIC_SITE && skillLevel === 'new' && starterLesson}
					<StarterCard
						lesson={starterLesson}
						title={lessonTitle(starterLesson)}
						started={resume.last !== null}
					/>
				{:else if data.user || IS_STATIC_SITE}
					<ResumeCard
						last={resume.last}
						next={resume.next}
						gap={describeGap(resume.daysAway)}
						finished={resume.finished}
						{lessonTitle}
						nextModule={nextModule ?? undefined}
					/>
				{/if}
			</div>

			{#if IS_STATIC_SITE && (levelUpOffer || levelUpAccepted)}
				<div class="mt-4">
					<LevelUpBanner offer={levelUpOffer} onAccepted={() => (levelUpAccepted = true)} />
				</div>
			{/if}

			<LessonFinder
				lessons={data.lessons}
				device={phone ?? preferredDevice}
				onPhone={!!phone}
				{lessonTitle}
				deviceNames={DEVICE_META}
			/>

			{#if IS_STATIC_SITE}
				<div
					class="mt-4 flex flex-wrap items-center justify-between gap-3"
					data-wizard-target="home-level-row"
				>
					<p class="text-base text-muted-foreground">
						{#if localProgress.skill}
							{localize('Επίπεδο: ', 'Level: ')}
							<strong class="font-medium text-foreground">
								{skillLevelLabel(localProgress.skill.level)}
							</strong>
						{:else}
							{localize('Διάλεξε το επίπεδό σου', 'Choose your level')}
						{/if}
					</p>
					<Button
						variant="outline"
						onclick={() => (skillDialogOpen = true)}
						class="key h-12 px-4 text-base"
					>
						{localize('Αλλαγή επιπέδου', 'Change level')}
					</Button>
				</div>

				{#if !phone && skillLevel === 'familiar'}
					<nav aria-label={localize('Γρήγοροι σύνδεσμοι', 'Quick links')} class="mt-4">
						<ul class="flex flex-wrap items-center gap-x-4 gap-y-1">
							<li>
								<a href={resolve('/library')} class={quickLinkClass}>
									{localize('Βιβλιοθήκη', 'Library')}
								</a>
							</li>
							<li>
								<a href={resolve('/apates')} class={quickLinkClass}>
									{localize('Απάτη ή Όχι;', 'Scam or Not?')}
								</a>
							</li>
							<li>
								<a href={resolve('/playground')} class={quickLinkClass}>
									{localize('Ελεύθερη εξάσκηση', 'Free practice')}
								</a>
							</li>
						</ul>
					</nav>
				{/if}
			{/if}

			{#if phone}
				<nav
					aria-label={localize('Επιλογές και βοήθεια', 'Options and help')}
					class="mt-4 flex flex-wrap items-center gap-2"
				>
					<a href={resolve('/library')} class={quickLinkClass}
						>{localize('Βιβλιοθήκη', 'Library')}</a
					>
					<a href={resolve('/synergos')} class={quickLinkClass} data-wizard-target="home-synergos">
						{localize('Για τον βοηθό μου', 'For my helper')}
					</a>
				</nav>
			{/if}

			<div class="mt-4 divide-y divide-hairline" data-wizard-target="home-modules">
				{#if phone || (IS_STATIC_SITE && skillLevel === 'new')}
					<section class="py-6">
						<details class="rounded-[14px] border border-hairline bg-card">
							<summary
								class="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-5 py-4 text-lg font-medium text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
							>
								<span>{localize('Όλα τα μαθήματα', 'All lessons')}</span>
								<span class="text-base font-normal text-muted-foreground tabular-nums">
									{totalModuleCount}
								</span>
							</summary>
							<div class="border-t border-hairline">
								{@render deviceSection()}
								{@render groupSections(groupedModules)}
							</div>
						</details>
					</section>
				{:else}
					{@render deviceSection()}

					{#if IS_STATIC_SITE && skillLevel === 'beginner'}
						<section class={sectionClass}>
							<a
								href={resolve('/apates')}
								class="group flex flex-col rounded-[14px] border border-hairline bg-card p-5 transition-colors duration-150 hover:border-foreground/30 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
							>
								<div class="flex gap-4">
									<span class="key flex size-12 shrink-0 items-center justify-center">
										<ShieldAlert class="size-6" strokeWidth={1.5} aria-hidden="true" />
									</span>
									<div class="min-w-0">
										<h2 class="text-lg leading-6 font-semibold text-foreground sm:text-xl">
											{localize('Απάτη ή Όχι;', 'Scam or Not?')}
										</h2>
										<p class="mt-1 text-base leading-6 text-muted-foreground">
											{localize(
												'Εξασκήσου να ξεχωρίζεις τις απάτες σε email, SMS και τηλεφωνικές κλήσεις.',
												'Practice telling scams apart in emails, SMS and phone calls.'
											)}
										</p>
									</div>
								</div>
							</a>
						</section>
					{/if}

					{@render groupSections(openGroups)}

					{#if foldedGroups.length}
						<section class="py-6">
							<details class="rounded-[14px] border border-hairline bg-card">
								<summary
									class="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-5 py-4 text-lg font-medium text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
								>
									<span>{localize('Περισσότερα μαθήματα', 'More lessons')}</span>
									<span class="text-base font-normal text-muted-foreground tabular-nums">
										{foldedModuleCount}
									</span>
								</summary>
								<div class="border-t border-hairline">
									{@render groupSections(foldedGroups)}
								</div>
							</details>
						</section>
					{/if}
				{/if}

				{#if preferredDevice && otherGroups.length}
					<section class={sectionClass}>
						<h2 class="text-xl leading-7 font-semibold text-foreground">
							{messages.other_devices_heading()}
						</h2>
						<details class="rounded-[14px] border border-hairline bg-card">
							<summary
								class="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-5 py-4 text-lg font-medium text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
							>
								<span>{messages.other_modules_title()}</span>
								<span class="text-base font-normal text-muted-foreground tabular-nums">
									{otherModuleCount}
								</span>
							</summary>
							<div class="space-y-8 border-t border-hairline px-5 py-6">
								<p class="text-base text-muted-foreground">{messages.other_modules_hint()}</p>
								{#each otherGroups as group (group.category?.id)}
									<div>
										<h3 class="text-lg leading-6 font-semibold text-foreground">
											{group.category ? categoryTitle(group.category, m) : ''}
										</h3>
										<div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
											{#each group.modules as module (module.id)}
												{@render moduleCard(module)}
											{/each}
										</div>
									</div>
								{/each}
							</div>
						</details>
					</section>
				{/if}
			</div>

			{#if data.user || IS_STATIC_SITE}
				<div class="mt-4 border-t border-hairline py-6 text-center">
					<Button
						variant="ghost"
						onclick={() => (resetConfirmOpen = true)}
						class="h-11 rounded-[10px] px-4 text-base text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
					>
						{messages.progress_reset()}
					</Button>
				</div>
			{/if}
		</div>
	</div>
	<SiteTour container={tourContainer} steps={homeTourSteps} bind:open={siteTourOpen} />
</main>

<AlertDialog.Root bind:open={resetConfirmOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title class="text-xl">{messages.progress_reset_title()}</AlertDialog.Title>
			<AlertDialog.Description class="text-base">
				{messages.progress_reset_body()}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel class="h-12 text-base"
				>{messages.progress_reset_cancel()}</AlertDialog.Cancel
			>
			<AlertDialog.Action
				class="h-12 bg-destructive text-base text-white hover:bg-destructive/90"
				onclick={confirmReset}
			>
				{messages.progress_reset_confirm()}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<!-- Change-device modal, opened from the "Για τη συσκευή σου" chip -->
{#if data.user || IS_STATIC_SITE}
	<DeviceOnboarding
		bind:open={changeDeviceOpen}
		currentDevice={phone ?? preferredDevice}
		phoneOnly={!!phone}
		dismissable
	/>
{/if}
{#if IS_STATIC_SITE}
	<SkillLevelDialog bind:open={skillDialogOpen} />
{/if}

<style>
	.phone-home header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		margin-bottom: 0.75rem;
	}
	.phone-home h1 {
		font-size: clamp(1.45rem, 7vw, 2rem);
	}
	.phone-home section:has(h1) {
		margin-bottom: 0.5rem;
	}
</style>
