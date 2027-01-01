<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { samePracticeSite } from '$lib/lessons/practiceSite';
	import { Button } from '$lib/components/ui/button';
	import {
		Globe,
		Search,
		ArrowLeft,
		ArrowRight,
		RefreshCw,
		Plus,
		X,
		Star,
		Clock,
		History,
		Lock,
		ShieldAlert,
		ZoomIn,
		ZoomOut,
		Download,
		Shield,
		Send,
		Newspaper,
		Landmark,
		MoreVertical,
		Settings,
		Bot,
		BookOpen,
		CircleCheck,
		CloudRain,
		Sun,
		TriangleAlert
	} from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import * as m from '$lib/paraglide/messages.js';
	import { matchesShortcut, shortcutSteps, type LearnerDevice } from '$lib/lessons/shortcuts';
	import { classifyBrowserUrl } from './browserNavigation';
	import { getPasswordStrength } from './browserBanking';
	import { localize } from '$lib/i18n/ui';

	let {
		guideTarget,
		config = {},
		onAction,
		device = null,
		active = true
	} = $props<{
		guideTarget?: string | null;
		config?: {
			initialTabs?: string[];
			goal?: string;
			targetUrl?: string;
			targetChoice?: string;
			targetQueryTerms?: string[];
			targetFilename?: string;
			/** A guide walks through every control at once: download, zoom and find all show. */
			guideShowcase?: boolean;
		};
		onAction: (action: string, data?: Record<string, unknown>) => void;
		/** Keyboard the learner chose; decides whether ⌘ or Ctrl is the shortcut key. */
		device?: LearnerDevice;
		/** False while the window is minimised, so a keypress cannot finish a hidden lesson. */
		active?: boolean;
	}>();

	/** One character in, one out, so places in the text stay the same. «ς» counts as «σ». */
	const fold = (text: string) =>
		text
			.split('')
			.map((c) => c.normalize('NFD')[0].toLowerCase().replace('ς', 'σ')[0])
			.join('');

	const feedback = getPracticeFeedback();
	const goal = $derived(active ? config.goal : undefined);
	type Tab = {
		id: number;
		title: string;
		url: string;
		type:
			| 'home'
			| 'search'
			| 'news'
			| 'weather'
			| 'gov'
			| 'banking'
			| 'history'
			| 'browser-settings'
			| 'ai';
		isSecure: boolean;
		// Per-tab visual history stack (back/forward). Purely cosmetic — never emits onAction.
		stack: string[];
		stackIndex: number;
	};

	type HistoryItem = {
		url: string;
		title: string;
		time: string;
	};

	let tabs = $state<Tab[]>([
		{
			id: 1,
			title: localize('Αρχική', 'Home'),
			url: 'home',
			type: 'home',
			isSecure: true,
			stack: ['home'],
			stackIndex: 0
		}
	]);
	let activeTabId = $state(1);
	let addressBarInput = $state('');
	let searchBarInput = $state('');
	let bookmarkedSites = $state<string[]>([]);

	/** The Google query behind an address: «search?q=καιρός», or words typed in the address bar. */
	const queryOf = (url: string) =>
		url.startsWith('search?q=') ? url.slice('search?q='.length) : isGoogleHome(url) ? '' : url;
	const isGoogleHome = (url: string) =>
		['', 'home', 'search'].includes(url) || /^(https?:\/\/)?(www\.)?google\.(com|gr)\/?$/.test(url);
	/** What the address bar shows for a page. */
	const displayUrl = (url: string) =>
		url === 'home' ? '' : url.startsWith('search?q=') ? `google.com/${url}` : url;

	/** The simulated page for an address. A Google search is always on a secure page. */
	function resolvePage(url: string) {
		const page = classifyBrowserUrl(url);
		if (page.type === 'search' && url.startsWith('search?q=')) {
			return { ...page, title: `${queryOf(url)} - Google`, isSecure: true };
		}
		return page;
	}

	// Initialize from config
	$effect(() => {
		if (config.initialTabs && config.initialTabs.length > 0) {
			// Map string URLs to tab objects
			tabs = config.initialTabs.map((url: string, index: number) => ({
				id: index + 1,
				url,
				...resolvePage(url),
				stack: [url],
				stackIndex: 0
			}));
			activeTabId = 1;
			showAddress(config.initialTabs[0]);
		}
	});

	// History State
	let history = $state<HistoryItem[]>([
		{ url: 'google.com', title: 'Google', time: '10:00' },
		{ url: 'news247.gr', title: localize('Ειδήσεις 24/7', 'News 24/7'), time: '09:45' }
	]);
	const locale = localize('el-GR', 'en-US');

	// Missing State Declarations
	let showCookieBanner = $state(false);

	// Banking State
	let bankState = $state<'login' | 'dashboard' | 'review' | 'transfer_success'>('login');
	$effect(() => {
		// In the lesson guide only, a skipped login can show the fictional
		// transfer form. It must not be reported as a successful login.
		if (guideTarget === 'bank-transfer' && untrack(() => bankState === 'login')) {
			bankState = 'dashboard';
		}
	});
	const demoUser = 'demo';
	const demoPassword = 'Kalimera7!';
	const demoRecipient = localize('Μαρία Παπαδοπούλου', 'Maria Papadopoulou');
	const demoIban = 'GR1234567890';
	let bankNotice = $state('');
	let bankUsername = $state('');
	let bankPassword = $state('');
	let bankBalance = $state(1250.5);
	let bankRecipient = $state('');
	let bankIBAN = $state('');
	let bankTransferAmount = $state<number | undefined>();
	let bankPasswordStrength = $derived(getPasswordStrength(bankPassword));

	// Gov State
	let govState = $state<'home' | 'form' | 'success'>('home');
	let govName = $state('');
	let govAFM = $state('');
	let govText = $state('');

	let activeTab = $derived(tabs.find((t) => t.id === activeTabId) || tabs[0]);

	/** Puts a page's address and search words in their fields. */
	function showAddress(url: string) {
		addressBarInput = displayUrl(url);
		searchBarInput = classifyBrowserUrl(url).type === 'search' ? queryOf(url) : '';
	}

	function addTab() {
		const newId = Math.max(...tabs.map((t) => t.id)) + 1;
		// Start with empty/home tab
		tabs.push({
			id: newId,
			title: localize('Νέα καρτέλα', 'New tab'),
			url: '',
			type: 'home',
			isSecure: true,
			stack: [''],
			stackIndex: 0
		});
		activeTabId = newId;
		addressBarInput = '';
		searchBarInput = '';
		onAction('new-tab');
	}

	function closeTab(id: number, e: Event) {
		e.stopPropagation();
		if (tabs.length === 1) {
			toast.error(
				localize('Δεν μπορείς να κλείσεις την τελευταία καρτέλα!', 'You cannot close the last tab!')
			);
			return;
		}
		const index = tabs.findIndex((t) => t.id === id);
		tabs = tabs.filter((t) => t.id !== id);
		if (activeTabId === id) {
			const next = tabs[Math.max(0, index - 1)];
			activeTabId = next.id;
			showAddress(next.url);
			showCookieBanner = false;
		}
		onAction('close-tab');
	}

	// Fake loading progress bar (purely visual)
	let isLoading = $state(false);
	let loadProgress = $state(0);
	let loadTimers: ReturnType<typeof setTimeout>[] = [];
	const uiTimers: ReturnType<typeof setTimeout>[] = [];

	function scheduleUiTimer(fn: () => void, ms: number) {
		const timer = setTimeout(() => {
			const index = uiTimers.indexOf(timer);
			if (index !== -1) uiTimers.splice(index, 1);
			fn();
		}, ms);
		uiTimers.push(timer);
		return timer;
	}

	onDestroy(() => {
		loadTimers.forEach(clearTimeout);
		loadTimers = [];
		for (const timer of uiTimers) clearTimeout(timer);
		uiTimers.length = 0;
	});

	function startLoading() {
		loadTimers.forEach(clearTimeout);
		loadTimers = [];
		isLoading = true;
		loadProgress = 8;
		loadTimers.push(setTimeout(() => (loadProgress = 75), 50));
		loadTimers.push(setTimeout(() => (loadProgress = 100), 450));
		loadTimers.push(
			setTimeout(() => {
				isLoading = false;
				loadProgress = 0;
			}, 650)
		);
	}

	function navigate(url: string) {
		showCookieBanner = false; // Reset cookie banner
		openPanel = null;
		clearFind();
		const { type, title, isSecure } = resolvePage(url);

		if (type === 'news') {
			showCookieBanner = true;
		} else if (type === 'banking') {
			// Reset bank state if navigating freshly
			if (activeTab.type !== 'banking' || activeTab.url !== url) {
				bankState = 'login';
				bankUsername = bankPassword = bankRecipient = bankIBAN = bankNotice = '';
				bankTransferAmount = undefined;
			}
		}

		const tab = tabs.find((t) => t.id === activeTabId);
		if (tab) {
			tab.url = url;
			tab.type = type;
			tab.title = title;
			tab.isSecure = isSecure;
			// Record in the per-tab back/forward stack (visual only)
			if (tab.stackIndex < tab.stack.length - 1) {
				tab.stack = tab.stack.slice(0, tab.stackIndex + 1);
			}
			tab.stack.push(url);
			tab.stackIndex = tab.stack.length - 1;
		}
		showAddress(url);
		if (type === 'gov') govState = 'home';
		openArticle = null;

		// Add to history if it's a real page
		if (type !== 'home' && type !== 'history') {
			history.unshift({
				url,
				title,
				time: new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
			});
		}

		startLoading();
		// `page` tells a guide which page opened, whatever the learner typed.
		onAction('navigate', { url, isSecure, page: type });
	}

	// Back/Forward: cosmetic only. Deliberately NEVER call onAction (no false lesson completions)
	// and never touch the global history list or cookie banner timers.
	let canGoBack = $derived((activeTab?.stackIndex ?? 0) > 0);
	let canGoForward = $derived(
		activeTab ? activeTab.stackIndex < (activeTab.stack?.length ?? 1) - 1 : false
	);

	function applyStackUrl(tab: Tab, url: string) {
		showCookieBanner = false;
		openPanel = null;
		openArticle = null;
		clearFind();
		showAddress(url);
		if (url === '') {
			tab.url = '';
			tab.type = 'home';
			tab.title = localize('Νέα καρτέλα', 'New tab');
			tab.isSecure = true;
		} else {
			const { type, title, isSecure } = resolvePage(url);
			tab.url = url;
			tab.type = type;
			tab.title = title;
			tab.isSecure = isSecure;
		}
		startLoading();
	}

	function goBack() {
		const tab = tabs.find((t) => t.id === activeTabId);
		if (!tab || tab.stackIndex <= 0) return;
		tab.stackIndex--;
		applyStackUrl(tab, tab.stack[tab.stackIndex]);
	}

	function goForward() {
		const tab = tabs.find((t) => t.id === activeTabId);
		if (!tab || tab.stackIndex >= tab.stack.length - 1) return;
		tab.stackIndex++;
		applyStackUrl(tab, tab.stack[tab.stackIndex]);
	}

	// Refresh: cosmetic spin + loading bar, emits nothing.
	let refreshSpinning = $state(false);
	function handleRefresh() {
		startLoading();
		refreshSpinning = true;
		scheduleUiTimer(() => (refreshSpinning = false), 650);
	}

	/** The open box under the toolbar: page safety, menu, or one of the menu's lists. */
	let openPanel = $state<'site' | 'menu' | 'downloads' | 'bookmarks' | null>(null);
	const togglePanel = (panel: 'site' | 'menu') =>
		(openPanel =
			openPanel && openPanel !== 'site' && panel === 'menu'
				? null
				: openPanel === panel
					? null
					: panel);
	let downloads = $state<string[]>([]);

	const MENU = [
		{ label: localize('Νέα καρτέλα', 'New tab'), icon: Plus, run: addTab },
		{ label: localize('Ανανέωση σελίδας', 'Reload page'), icon: RefreshCw, run: handleRefresh },
		{ label: localize('Ιστορικό', 'History'), icon: History, run: openHistory },
		{
			label: localize('Λήψεις', 'Downloads'),
			icon: Download,
			run: () => (openPanel = 'downloads')
		},
		{
			label: localize('Αγαπημένα', 'Bookmarks'),
			icon: Star,
			run: () => (openPanel = 'bookmarks')
		},
		{
			label: localize('Ρυθμίσεις', 'Settings'),
			icon: Settings,
			run: () => navigate('settings')
		}
	];

	function openAddress() {
		const typed = addressBarInput.trim();
		if (!typed) return;
		// Enter on the address already shown opens the same page again.
		if (goal && config.targetUrl) {
			if (samePracticeSite(typed, config.targetUrl)) feedback.progress();
			else feedback.miss();
		}
		if (typed === displayUrl(activeTab.url)) navigate(activeTab.url);
		// A phone keyboard starts with a capital: «Gov.gr» is the same address.
		else navigate(/\s/.test(typed) ? typed : typed.toLowerCase());
	}

	function handleSearch() {
		const query = searchBarInput.trim();
		if (!query) {
			searchHint = true;
			return;
		}
		searchHint = false;
		if (goal === 'search-query' && !queryReady) feedback.miss();
		onAction('search', { query });
		navigate('search?q=' + query);
	}
	/** The learner pressed search with nothing typed. */
	let searchHint = $state(false);

	function switchTab(id: number) {
		activeTabId = id;
		const tab = tabs.find((t) => t.id === id);
		if (tab) {
			showAddress(tab.url);
			openPanel = null;
			openArticle = null;
			clearFind();
			// Re-evaluate cookie banner visibility based on tab type (simplified: only show on fresh nav for now)
			showCookieBanner = false;
		}
		onAction('switch-tab', { id });
	}

	function bookmarkSite() {
		if (!activeTab.url) {
			toast.info(
				localize(
					'Ανοίξτε πρώτα μια σελίδα και μετά πατήστε το αστέρι.',
					'Open a page first, then press the star.'
				)
			);
		} else if (bookmarkedSites.includes(activeTab.url)) {
			bookmarkedSites = bookmarkedSites.filter((url) => url !== activeTab.url);
			toast.info(localize('Αφαιρέθηκε από τα Αγαπημένα.', 'Removed from bookmarks.'));
		} else {
			bookmarkedSites.push(activeTab.url);
			toast.success(localize('Προστέθηκε στα Αγαπημένα!', 'Added to bookmarks!'));
			onAction('bookmark', { url: activeTab.url });
		}
	}

	function openHistory() {
		addTab();
		navigate('history');
	}

	// Cookie Actions
	function acceptCookies() {
		if (goal === 'handle-cookies' && config.targetChoice === 'reject') {
			feedback.miss();
			toast.info(
				localize(
					'Στην άσκηση κρατάμε μόνο τα αναγκαία cookies. Πατήστε Απόρριψη.',
					'For this exercise keep only necessary cookies. Choose Reject.'
				)
			);
			return;
		}
		showCookieBanner = false;
		toast.success(localize('Δεχτήκατε τα cookies.', 'You accepted the cookies.'));
		onAction('cookie-choice', { choice: 'accept' });
	}

	function rejectCookies() {
		showCookieBanner = false;
		toast.success(localize('Απορρίψατε τα cookies.', 'You rejected the cookies.'));
		onAction('cookie-choice', { choice: 'reject' });
	}

	// Banking Actions

	function loginBank() {
		if (bankUsername.trim() !== demoUser || bankPassword !== demoPassword) {
			bankNotice = localize(
				'Γράψτε μόνο τα στοιχεία της άσκησης ή πατήστε «Συμπλήρωση παραδείγματος».',
				'Use only the practice details, or tap Fill example.'
			);
			if (goal) feedback.miss();
			onAction('bank-login', { success: false, strength: bankPasswordStrength });
			return;
		}
		bankState = 'dashboard';
		bankPassword = bankNotice = '';
		if (goal) feedback.progress();
		onAction('bank-login', { success: true, strength: 'strong' });
	}
	const recipientOK = $derived(fold(bankRecipient.trim()) === fold(demoRecipient));
	const ibanOK = $derived(bankIBAN.replace(/\s/g, '').toUpperCase() === demoIban);
	function reviewTransfer() {
		if (!recipientOK || !ibanOK || bankTransferAmount !== 50) {
			bankNotice = localize(
				'Ελέγξτε το όνομα, το δοκιμαστικό IBAN και το ποσό των 50 €. Χρησιμοποιήστε τα στοιχεία του παραδείγματος.',
				'Check the name, practice IBAN and €50 amount against the example.'
			);
			if (goal) feedback.miss();
			return;
		}
		bankState = 'review';
		bankNotice = '';
		if (goal) feedback.progress();
	}
	function transferMoney() {
		if (bankState !== 'review' || bankTransferAmount !== 50 || !ibanOK || !recipientOK) return;
		bankState = 'transfer_success';
		bankBalance -= bankTransferAmount;
		onAction('bank-transfer', { amount: bankTransferAmount, recipient: demoRecipient });
	}
	// Gov Actions
	/** Shown under the list, or under the field that is missing. */
	let govNotice = $state('');

	function openGovForm() {
		govNotice = '';
		govState = 'form';
		if (goal === 'gov-service') feedback.progress();
	}

	function submitGovForm() {
		if (!govName.trim() || !/^\d{9}$/.test(govAFM.trim())) {
			if (goal === 'gov-service') feedback.miss();
			govNotice = !govName.trim()
				? localize('Συμπληρώστε το ονοματεπώνυμο.', 'Fill in your full name.')
				: localize('Γράψτε το δοκιμαστικό ΑΦΜ με 9 ψηφία.', 'Fill in your tax number (AFM).');
			return;
		}
		govNotice = '';
		govState = 'success';
		onAction('gov-submit', { name: govName, afm: govAFM });
	}

	// Browser goal state
	let findBarInput = $state('');
	let aiChatInput = $state('');
	let aiChatMessages = $state<{ role: 'user' | 'ai'; text: string }[]>([
		{
			role: 'ai',
			text: localize(
				'Γεια σας! Πώς μπορώ να σας βοηθήσω σήμερα;',
				'Hello! How can I help you today?'
			)
		}
	]);

	function handleDownload() {
		const filename = config.targetFilename || 'document.pdf';
		if (!downloads.includes(filename)) downloads.push(filename);
		onAction('download-file', { filename });
		toast.success(localize('Λήψη ξεκίνησε!', 'Download started!'));
	}

	let showDownload = $derived(config.guideShowcase || config.goal === 'download-file');
	let showZoom = $derived(config.guideShowcase || config.goal === 'zoom-page');
	let showFind = $derived(config.guideShowcase || config.goal === 'find-on-page');

	const ZOOM_STEPS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
	let zoomIndex = $state(ZOOM_STEPS.indexOf(1));
	let zoomLevel = $derived(ZOOM_STEPS[zoomIndex]);

	function handleZoom(direction: 'in' | 'out') {
		zoomIndex = Math.min(
			ZOOM_STEPS.length - 1,
			Math.max(0, zoomIndex + (direction === 'in' ? 1 : -1))
		);
		onAction('zoom-page', { direction });
	}

	let findInput = $state<HTMLInputElement>();

	// The zoom and find lessons name a keyboard shortcut, so the keyboard has to
	// work — and the real browser must not zoom or open its own find bar instead.
	function handleShortcut(e: KeyboardEvent) {
		if (!active) return;
		if (e.key === 'Escape') openPanel = null;
		const pressed = (action: string) =>
			matchesShortcut(e, shortcutSteps([action], device)[0].keys, device);
		if (showZoom && (pressed('zoom-in') || pressed('zoom-out'))) {
			e.preventDefault();
			handleZoom(pressed('zoom-in') ? 'in' : 'out');
		} else if (showFind && pressed('find')) {
			e.preventDefault();
			findInput?.focus();
		}
	}

	let pageContent = $state<HTMLElement>();
	/** How often the last searched word appears in the page; null before any search. */
	let findMatches = $state<number | null>(null);

	function clearFind() {
		findMatches = null;
		CSS.highlights?.delete('browser-find');
	}
	onDestroy(() => {
		if (typeof CSS !== 'undefined') CSS.highlights?.delete('browser-find');
	});

	/** Every place the word appears, also across tags (the Google logo is six). */
	function findRanges(root: HTMLElement, term: string): Range[] {
		const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
		const nodes: { node: Text; start: number }[] = [];
		let text = '';
		while (walker.nextNode()) {
			const node = walker.currentNode as Text;
			nodes.push({ node, start: text.length });
			text += node.data;
		}
		text = fold(text);
		const ranges: Range[] = [];
		const place = (index: number) => nodes.findLast((n) => n.start <= index)!;
		for (let at = text.indexOf(term); at !== -1; at = text.indexOf(term, at + term.length)) {
			const last = at + term.length - 1;
			const range = document.createRange();
			range.setStart(place(at).node, at - place(at).start);
			range.setEnd(place(last).node, last - place(last).start + 1);
			ranges.push(range);
		}
		return ranges;
	}

	function handleFindOnPage() {
		const term = fold(findBarInput.trim());
		if (!term || !pageContent) return;
		const ranges = findRanges(pageContent, term);
		findMatches = ranges.length;
		if (CSS.highlights) CSS.highlights.set('browser-find', new Highlight(...ranges));
		ranges[0]?.startContainer.parentElement?.scrollIntoView({ block: 'center' });
		onAction('find-on-page', { term: findBarInput });
	}

	function handlePrivacySettings() {
		onAction('open-privacy-settings', {});
	}

	const assistantName = $derived(
		activeTab.url.includes('gemini')
			? 'Gemini'
			: activeTab.url.includes('copilot')
				? 'Copilot'
				: 'ChatGPT'
	);
	function handleAiQuestion() {
		const msg = aiChatInput.trim();
		if (!msg) return;
		aiChatInput = '';
		aiChatMessages.push(
			{ role: 'user', text: msg },
			{
				role: 'ai',
				text: /mail|μέιλ|μήνυμα/i.test(msg)
					? localize(
							'Παράδειγμα απάντησης για email · Πατήστε «Σύνταξη». Ελέγξτε τον παραλήπτη, γράψτε θέμα και μήνυμα. Διαβάστε τα ξανά πριν πατήσετε «Αποστολή».',
							'Sample email answer · Select Compose. Check the recipient, enter a subject and message. Read them again before pressing Send.'
						)
					: localize(
							'Η δοκιμαστική ερώτηση έφτασε. Εδώ δεν υπάρχει ζωντανή υπηρεσία. Σε μια πραγματική συνομιλία ζητήστε «Εξήγησέ το με δύο απλά βήματα» και ελέγξτε τις πληροφορίες.',
							'Your practice question is here. This is not a live service. In a real conversation, ask for two simple steps and check the facts.'
						)
			}
		);
		onAction('type-ai-question', { message: msg });
	}

	// Helper to get localized string safely
	function t(key: string) {
		return (m as unknown as Record<string, (() => string) | undefined>)[key]?.() || key;
	}

	// ── Page content ──────────────────────────────────────────────────────
	type Picture = 'class' | 'sea' | 'mail' | 'market' | 'walk';
	type Article = {
		id: string;
		section: string;
		picture: Picture;
		title: string;
		time: string;
		text: string[];
	};
	const SECTIONS = [
		localize('Κοινωνία', 'Society'),
		localize('Καιρός', 'Weather'),
		localize('Τεχνολογία', 'Technology'),
		localize('Οικονομία', 'Economy')
	];
	const ARTICLES: Article[] = [
		{
			id: 'lessons',
			section: SECTIONS[2],
			picture: 'class',
			title: localize(
				'Νέα πλατφόρμα εκπαίδευσης για αρχάριους',
				'New learning platform for beginners'
			),
			time: localize('πριν από 1 ώρα', '1 hour ago'),
			text: [
				localize(
					'Μια νέα εφαρμογή βοηθάει τους χρήστες να εξοικειωθούν με την τεχνολογία. Η πλατφόρμα προσφέρει μαθήματα για Windows, Internet και Email με διαδραστικό τρόπο.',
					'A new app helps users get familiar with technology. The platform offers lessons on Windows, the Internet and Email in an interactive way.'
				),
				localize(
					'Οι χρήστες μπορούν να μάθουν πώς να προστατεύονται από ηλεκτρονικές απάτες και πώς να χρησιμοποιούν αποτελεσματικά τον υπολογιστή τους.',
					'Users can learn how to protect themselves from online scams and how to use their computer effectively.'
				)
			]
		},
		{
			id: 'weekend',
			section: SECTIONS[1],
			picture: 'sea',
			title: localize(
				'Ο καιρός το σαββατοκύριακο: Ηλιοφάνεια σε όλη τη χώρα',
				'Weekend weather: Sunny across the country'
			),
			time: localize('πριν από 2 ώρες', '2 hours ago'),
			text: [
				localize(
					'Ήλιος και ήπιοι άνεμοι σε όλη τη χώρα το Σάββατο και την Κυριακή. Η θερμοκρασία θα φτάσει τους 24 βαθμούς.',
					'Sunshine and light winds across the country on Saturday and Sunday. Temperatures will reach 24 degrees.'
				)
			]
		},
		{
			id: 'phishing',
			section: SECTIONS[2],
			picture: 'mail',
			title: localize(
				'Πώς να αναγνωρίσετε ένα ύποπτο email',
				'How to recognise a suspicious email'
			),
			time: localize('πριν από 5 ώρες', '5 hours ago'),
			text: [
				localize(
					'Κοιτάξτε ολόκληρη τη διεύθυνση του αποστολέα, όχι μόνο το όνομα. Μη δίνετε κωδικούς και μην ανοίγετε συνημμένα που δεν περιμένατε.',
					'Look at the whole sender address, not only the name. Do not give passwords or open attachments you did not expect.'
				)
			]
		},
		{
			id: 'market',
			section: SECTIONS[3],
			picture: 'market',
			title: localize(
				'Λαϊκή αγορά: τι είναι στην εποχή του αυτόν τον μήνα',
				'Street market: what is in season this month'
			),
			time: localize('χθες', 'yesterday'),
			text: [
				localize(
					'Τα εποχικά φρούτα και λαχανικά είναι συνήθως πιο φρέσκα και πιο φθηνά. Συγκρίνετε τιμές σε δύο ή τρεις πάγκους.',
					'Seasonal fruit and vegetables are usually fresher and cheaper. Compare prices at two or three stalls.'
				)
			]
		},
		{
			id: 'walk',
			section: SECTIONS[0],
			picture: 'walk',
			title: localize(
				'Ομάδα περιπάτου στη γειτονιά, κάθε Τετάρτη πρωί',
				'Neighbourhood walking group, every Wednesday morning'
			),
			time: localize('χθες', 'yesterday'),
			text: [
				localize(
					'Η ομάδα ξεκινά από την πλατεία στις 9:30. Η διαδρομή είναι επίπεδη και κρατά περίπου μία ώρα.',
					'The group starts from the square at 9:30. The route is flat and takes about an hour.'
				)
			]
		}
	];
	let newsSection = $state<string | null>(null);
	let openArticle = $state<Article | null>(null);
	let shownArticles = $derived(
		ARTICLES.filter((a) => newsSection === null || a.section === newsSection)
	);

	function readArticle(article: Article) {
		openArticle = article;
		document.querySelector('[data-browser-page]')?.scrollTo({ top: 0 });
	}

	type City = { name: string; match: RegExp; now: number; rain: boolean };
	const CITIES: City[] = [
		{ name: localize('Αθήνα', 'Athens'), match: /αθην|athen/, now: 19, rain: false },
		{
			name: localize('Θεσσαλονίκη', 'Thessaloniki'),
			match: /θεσσαλονικ|thessalonik/,
			now: 14,
			rain: true
		},
		{ name: localize('Ηράκλειο', 'Heraklion'), match: /ηρακλει|heraklion/, now: 21, rain: false }
	];
	let cityIndex = $state(0);
	const DAYS = [
		localize('Σήμερα', 'Today'),
		localize('Αύριο', 'Tomorrow'),
		localize('Μεθαύριο', 'In 2 days')
	];
	/** Rain tomorrow for the rainy city: the lesson asks whether to take an umbrella. */
	const forecast = (city: City) =>
		DAYS.map((day, i) => ({
			day,
			high: city.now + [2, -1, 1][i],
			low: city.now - [5, 4, 4][i],
			rain: city.rain && i === 1
		}));

	let query = $derived(queryOf(activeTab.url));
	let isGoogle = $derived(activeTab.type === 'search' && isGoogleHome(activeTab.url));
	let isWikipedia = $derived(activeTab.type === 'search' && /wikipedia/.test(activeTab.url));
	/** A site address with no page in this practice browser. Words and searches go to Google. */
	let isUnknownSite = $derived(
		activeTab.type === 'search' &&
			!activeTab.url.startsWith('search') &&
			/^(https?:\/\/)?[^\s/]+\.[^\s]+$/.test(activeTab.url)
	);
	let weatherCity = $derived(
		/καιρ|weather|βροχ|rain/.test(fold(query))
			? (CITIES.find((c) => c.match.test(fold(query))) ?? CITIES[0])
			: null
	);

	let results = $derived([
		...(weatherCity
			? [
					{
						site: 'weather.gr',
						url: 'weather.gr',
						title: localize(`Καιρός ${weatherCity.name}`, `Weather in ${weatherCity.name}`),
						text: localize(
							'Πρόγνωση για σήμερα, αύριο και μεθαύριο, με θερμοκρασία και βροχή.',
							'Forecast for today, tomorrow and the day after, with temperature and rain.'
						)
					}
				]
			: []),
		{
			site: 'el.wikipedia.org',
			url: 'https://www.wikipedia.org',
			title: `${query} - ${localize('Βικιπαίδεια', 'Wikipedia')}`,
			text: localize(
				'Η Βικιπαίδεια είναι μια ελεύθερη διαδικτυακή εγκυκλοπαίδεια που γράφεται και συντηρείται από εθελοντές.',
				'Wikipedia is a free online encyclopedia, written and maintained by volunteers.'
			)
		},
		{
			site: 'www.news247.gr',
			url: 'news',
			title: localize(
				'Ειδήσεις τώρα - Όλες οι εξελίξεις',
				'News now - All the latest developments'
			),
			text: localize(
				'Διαβάστε τις τελευταίες ειδήσεις από την Ελλάδα και τον κόσμο.',
				'Read the latest news from Greece and around the world.'
			)
		},
		{
			site: 'www.gov.gr',
			url: 'gov.gr',
			title: localize('gov.gr - Υπηρεσίες του Δημοσίου', 'gov.gr - Public services'),
			text: localize(
				'Δηλώσεις, βεβαιώσεις και πιστοποιητικά από το σπίτι.',
				'Declarations, certificates and documents from home.'
			)
		}
	]);

	const SETTINGS = [
		{ id: 'general', label: localize('Γενικά', 'General'), icon: Settings },
		{
			id: 'privacy',
			label: localize('Απόρρητο και ασφάλεια', 'Privacy and security'),
			icon: Shield
		},
		{ id: 'appearance', label: localize('Εμφάνιση', 'Appearance'), icon: ZoomIn },
		{ id: 'language', label: localize('Γλώσσα', 'Language'), icon: Globe }
	];
	let settingsPage = $state('general');
	let blockTrackers = $state(true);

	// A single reachable next action, even after exploring another tab or menu.
	const queryReady = $derived(
		!!searchBarInput.trim() &&
			(config.targetQueryTerms ?? []).every((term: string) =>
				fold(searchBarInput).includes(fold(term))
			)
	);
	const cue = $derived.by((): Record<string, string> => {
		if (!goal) return {};
		const privacy = goal === 'open-privacy-settings';
		if (openPanel) {
			if (privacy && openPanel === 'menu')
				return { settings: localize('Επιλέξτε «Ρυθμίσεις».', 'Choose Settings.') };
			const close = localize('Κλείστε αυτό το μενού.', 'Close this menu.');
			return openPanel === 'site' ? { closeSite: close } : { menu: close };
		}
		if (showCookieBanner) {
			return goal === 'handle-cookies' && config.targetChoice === 'accept'
				? {
						accept: localize(
							'Στην άσκηση επιλέξτε «Αποδοχή Όλων».',
							'For this exercise choose Accept all.'
						)
					}
				: {
						reject: localize(
							'Πατήστε «Απόρριψη» για τα προαιρετικά cookies.',
							'Reject optional cookies.'
						)
					};
		}
		if (privacy)
			return activeTab.type === 'browser-settings'
				? { privacy: localize('Πατήστε «Απόρρητο και ασφάλεια».', 'Select Privacy and security.') }
				: { menu: localize('Ανοίξτε το μενού με τις τρεις τελείες.', 'Open the three-dot menu.') };
		if (goal === 'search-query') {
			if (
				activeTab.type !== 'home' &&
				(activeTab.type !== 'search' || isUnknownSite || isWikipedia || !activeTab.isSecure)
			)
				return { newTab: localize('Ανοίξτε νέα καρτέλα.', 'Open a new tab.') };
			return queryReady
				? { search: localize('Πατήστε τον φακό αναζήτησης.', 'Press Search.') }
				: { query: localize('Γράψτε «καιρός Θεσσαλονίκη».', 'Type “weather Thessaloniki”.') };
		}
		if (goal === 'find-on-page')
			return findBarInput.trim()
				? { find: localize('Πατήστε «Εύρεση».', 'Press Find.') }
				: {
						findText: localize(
							'Γράψτε μια λέξη από τη σελίδα, π.χ. «Google».',
							'Enter a word on this page, such as “Google”.'
						)
					};
		if (goal === 'download-file')
			return {
				download: localize('Πατήστε «Λήψη» δίπλα στο αρχείο.', 'Press Download next to the file.')
			};
		if (goal === 'zoom-page')
			return {
				zoom: localize('Πατήστε τον φακό με το συν.', 'Press the magnifier with the plus sign.')
			};
		const site = config.targetUrl;
		if (
			site &&
			(!samePracticeSite(activeTab.url, site) ||
				goal === 'handle-cookies' ||
				goal === 'navigate-site')
		) {
			return samePracticeSite(addressBarInput, site)
				? { go: localize('Πατήστε το βέλος ή το Enter.', 'Press the arrow or Enter.') }
				: {
						address: localize(
							`Γράψτε «${site}» στη γραμμή διευθύνσεων.`,
							`Type “${site}” in the address bar.`
						)
					};
		}
		if (goal === 'type-ai-question')
			return aiChatInput.trim()
				? { send: localize('Πατήστε το βέλος.', 'Press the arrow.') }
				: {
						question: localize('Γράψτε «Πώς στέλνω ένα email;».', 'Type “How do I send an email?”')
					};
		if (goal === 'gov-service') {
			if (govState === 'home')
				return { form: localize('Ανοίξτε την «Υπεύθυνη Δήλωση».', 'Open Declaration.') };
			if (!govName.trim())
				return {
					name: localize(
						'Γράψτε το παράδειγμα «Μαρία Παπαδοπούλου».',
						'Enter the example “Maria Papadopoulou”.'
					)
				};
			if (!/^\d{9}$/.test(govAFM.trim()))
				return {
					tax: localize(
						'Γράψτε το δοκιμαστικό ΑΦΜ 123456789.',
						'Use the example tax number 123456789.'
					)
				};
			return { issue: localize('Πατήστε «Έκδοση».', 'Press Issue.') };
		}
		if (goal === 'secure-login' || goal === 'make-transfer') {
			if (bankState === 'login') {
				if (bankUsername.trim() !== demoUser)
					return {
						username: localize(
							'Γράψτε demo. Μη βάλετε δικά σας στοιχεία.',
							'Type demo. Never use your own details.'
						)
					};
				if (bankPassword !== demoPassword)
					return {
						password: localize(
							'Γράψτε μόνο τον δοκιμαστικό κωδικό Kalimera7!',
							'Use the practice password Kalimera7!'
						)
					};
				return { login: localize('Πατήστε «Σύνδεση».', 'Press Sign in.') };
			}
			if (bankState === 'review')
				return {
					confirm: localize(
						'Συγκρίνετε όνομα, IBAN και ποσό. Αν συμφωνούν, επιβεβαιώστε.',
						'Check the name, IBAN and amount. Confirm if they match.'
					)
				};
			if (!recipientOK)
				return {
					recipient: localize('Γράψτε «Μαρία Παπαδοπούλου».', 'Type “Maria Papadopoulou”.')
				};
			if (!ibanOK)
				return {
					iban: localize(
						'Γράψτε το δοκιμαστικό IBAN GR1234567890.',
						'Use the practice IBAN GR1234567890.'
					)
				};
			if (bankTransferAmount !== 50)
				return { amount: localize('Γράψτε 50 για το ποσό.', 'Type 50 for the amount.') };
			return {
				transfer: localize('Προχωρήστε στον έλεγχο της μεταφοράς.', 'Review the transfer.')
			};
		}
		return {};
	});
	const focusRing = 'focus-visible:ring-2 focus-visible:ring-[#0b57d0] focus-visible:outline-none';
	const roundButton = [
		'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-slate-200 disabled:text-slate-400 disabled:hover:bg-transparent',
		focusRing
	];
	const pill = [
		'min-h-11 rounded-md border border-transparent bg-[#f2f2f4] px-5 text-base text-slate-800 hover:border-slate-300',
		focusRing
	];
	const textField = [
		'h-12 w-full rounded-md border border-slate-400 bg-white px-3 text-base',
		focusRing
	];
</script>

<svelte:window onkeydown={handleShortcut} />

{#snippet googleLogo(size: string)}
	<div class={['shrink-0 font-medium tracking-tight', size]}>
		<span class="text-[#4285F4]">G</span><span class="text-[#EA4335]">o</span><span
			class="text-[#FBBC05]">o</span
		><span class="text-[#4285F4]">g</span><span class="text-[#34A853]">l</span><span
			class="text-[#EA4335]">e</span
		>
	</div>
{/snippet}

{#snippet searchBox()}
	<div
		class="flex w-full max-w-2xl items-center rounded-full border border-slate-300 bg-white pl-5 focus-within:border-transparent focus-within:shadow-md focus-within:ring-2 focus-within:ring-[#0b57d0]"
		data-guide="search"
	>
		<input
			type="text"
			class="h-12 w-full min-w-0 border-0 bg-transparent p-0 text-base outline-none focus:ring-0"
			placeholder={localize('Αναζήτηση στο Google', 'Search Google')}
			aria-label={localize('Αναζήτηση στο Google', 'Search Google')}
			data-coach={cue.query}
			data-coach-action="type"
			bind:value={searchBarInput}
			oninput={() => (searchHint = false)}
			onkeydown={(e) => {
				if (e.key === 'Enter') handleSearch();
			}}
		/>
		<button
			type="button"
			class={roundButton}
			data-coach={cue.search}
			onclick={handleSearch}
			aria-label={localize('Αναζήτηση', 'Search')}
		>
			<Search class="h-5 w-5 text-[#0b57d0]" />
		</button>
	</div>
{/snippet}

{#snippet picture(kind: Picture)}
	<svg viewBox="0 0 320 150" class="w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
		{#if kind === 'class'}
			<path fill="#dbe7ea" d="M0 0h320v150H0z" />
			<path fill="#b88a5e" d="M0 118h320v32H0z" />
			<path fill="#334155" d="M96 46h128a6 6 0 0 1 6 6v66H90V52a6 6 0 0 1 6-6z" />
			<path fill="#7cc4e8" d="M98 54h124v56H98z" />
			<path fill="#fff" d="M110 66h56v6h-56zm0 14h88v5h-88zm0 12h70v5h-70z" />
			<path fill="#94a3b8" d="M74 118h172l8 8H66z" />
			<path fill="#c2410c" d="M262 98h26v20h-26z" />
			<path
				fill="#4d7c5b"
				d="M275 98c-20-10-20-32-12-44 12 6 16 24 12 44zm2 0c2-20 10-30 22-34 2 16-6 30-22 34z"
			/>
		{:else if kind === 'sea'}
			<path fill="#a8d8f0" d="M0 0h320v150H0z" />
			<circle cx="250" cy="38" r="20" fill="#fcd34d" />
			<path fill="#7f9d86" d="m0 84 60-34 50 26 54-16 70 24z" />
			<path fill="#2a82b4" d="M0 82h320v68H0z" />
			<path fill="#ecd9a8" d="M0 128c90-16 200 12 320-6v28H0z" />
			<path fill="#fff" d="M196 104h48l-9 12h-30zm22-4V62l24 38z" />
		{:else if kind === 'mail'}
			<path fill="#f1e4d8" d="M0 0h320v150H0z" />
			<path fill="#fff" stroke="#64748b" stroke-width="3" d="M96 36h128v82H96z" />
			<path fill="none" stroke="#64748b" stroke-width="3" d="m96 36 64 48 64-48" />
			<path fill="#b91c1c" d="m224 84 28 48h-56z" />
			<path stroke="#fff" stroke-width="5" stroke-linecap="round" d="M224 101v12m0 9v.1" />
		{:else if kind === 'market'}
			<path fill="#dfe9d8" d="M0 0h320v150H0z" />
			<path fill="#b91c1c" d="M56 30h208l14 30H42z" />
			<path fill="#fff" d="M98 30h42l-4 30H86zm84 0h42l10 30h-48z" />
			<path fill="#a16f43" d="M52 96h216v54H52z" />
			<g fill="#ea7317">
				<circle cx="84" cy="90" r="12" /><circle cx="106" cy="90" r="12" /><circle
					cx="95"
					cy="76"
					r="12"
				/>
			</g>
			<g fill="#b4232a">
				<circle cx="150" cy="90" r="12" /><circle cx="172" cy="90" r="12" /><circle
					cx="161"
					cy="76"
					r="12"
				/>
			</g>
			<g fill="#4f8a43">
				<circle cx="216" cy="88" r="14" /><circle cx="242" cy="88" r="14" />
			</g>
		{:else}
			<path fill="#cfe6ee" d="M0 0h320v150H0z" />
			<path fill="#8fae7e" d="M0 98h320v52H0z" />
			<path fill="#e7dcc4" d="M130 98h40l70 52H70z" />
			<path fill="#7a5b3e" d="M50 66h10v44H50zm214 0h10v44h-10z" />
			<circle cx="55" cy="50" r="28" fill="#55804e" />
			<circle cx="269" cy="50" r="28" fill="#55804e" />
			<circle cx="140" cy="64" r="8" fill="#8d5b3c" />
			<circle cx="172" cy="62" r="8" fill="#d8a47f" />
			<path fill="#1d4e89" d="M130 74h20l3 30h-26z" />
			<path fill="#a63d40" d="M162 72h20l3 32h-26z" />
			<path stroke="#334155" stroke-width="6" d="m136 104-3 22m11-22 5 20m19-20-4 22m13-22 4 20" />
		{/if}
	</svg>
{/snippet}

{#snippet cityForecast(city: City)}
	<div class="rounded-xl border border-slate-300 bg-white p-5">
		<div class="flex items-center gap-4">
			<Sun class="h-12 w-12 shrink-0 text-amber-500" />
			<div>
				<div class="text-lg">{city.name}</div>
				<div class="text-4xl font-medium">{city.now}°C</div>
			</div>
		</div>
		<div class="mt-4 divide-y divide-slate-200 border-t border-slate-200">
			{#each forecast(city) as day (day.day)}
				<div class="flex min-h-11 flex-wrap items-center gap-x-3 text-base">
					<span class="w-24 font-medium">{day.day}</span>
					{#if day.rain}
						<CloudRain class="h-5 w-5 text-blue-700" />
						<span class="flex-1">{localize('Βροχή', 'Rain')}</span>
					{:else}
						<Sun class="h-5 w-5 text-amber-500" />
						<span class="flex-1">{localize('Ήλιος', 'Sunny')}</span>
					{/if}
					<span>{day.high}° / {day.low}°</span>
				</div>
			{/each}
		</div>
	</div>
{/snippet}

<div
	class="@container relative flex h-full w-full flex-col overflow-x-hidden overflow-y-auto bg-white text-slate-900"
>
	<!-- Cookie Banner Overlay -->
	{#if showCookieBanner}
		<div
			class="absolute inset-x-0 bottom-0 z-50 flex max-h-full animate-in flex-wrap items-center justify-between gap-4 overflow-y-auto border-t border-slate-300 bg-white p-4 shadow-[0_-4px_16px_rgba(0,0,0,0.18)] slide-in-from-bottom @2xl:px-6"
			role="region"
			aria-label={t('browser_cookie_title')}
		>
			<div class="min-w-[min(100%,15rem)] flex-1">
				<h3 class="text-lg font-bold">{t('browser_cookie_title')}</h3>
				<p class="text-base text-slate-700">{t('browser_cookie_text')}</p>
			</div>
			<!-- The two choices look the same: neither is pushed on the learner. -->
			<div class="flex flex-wrap gap-2">
				{#each [{ label: t('browser_cookie_reject'), run: rejectCookies }, { label: t('browser_cookie_accept'), run: acceptCookies }] as choice (choice.label)}
					<button
						type="button"
						class={[
							'min-h-12 rounded-md border-2 border-slate-700 bg-white px-5 text-base font-semibold hover:bg-slate-100',
							focusRing
						]}
						data-coach={choice.run === rejectCookies ? cue.reject : cue.accept}
						onclick={choice.run}>{choice.label}</button
					>
				{/each}
			</div>
		</div>
	{/if}

	<!-- 1. Tab Bar (Chrome-like) -->
	<!-- data-guide: what a guide (src/lib/guides) can spotlight -->
	<div class="flex shrink-0 items-end overflow-x-auto bg-[#d3e3fd] px-1.5 pt-1.5" data-guide="tabs">
		{#each tabs as tab (tab.id)}
			<div
				class={[
					'flex max-w-56 min-w-28 shrink items-center rounded-t-xl',
					activeTabId === tab.id ? 'bg-white' : 'hover:bg-[#e8f0fe]'
				]}
			>
				<button
					type="button"
					class={[
						'flex h-11 min-w-0 flex-1 items-center gap-2 rounded-t-xl pl-3 text-left text-sm focus-visible:ring-inset',
						focusRing
					]}
					aria-current={activeTabId === tab.id ? 'page' : undefined}
					title={tab.title}
					onclick={() => switchTab(tab.id)}
				>
					<!-- Favicon per fake site -->
					{#if !tab.isSecure}
						<ShieldAlert class="h-4 w-4 shrink-0 text-red-700" />
					{:else if tab.type === 'news'}
						<Newspaper class="h-4 w-4 shrink-0 text-red-700" />
					{:else if tab.type === 'banking'}
						<Landmark class="h-4 w-4 shrink-0 text-blue-700" />
					{:else if tab.type === 'gov'}
						<Shield class="h-4 w-4 shrink-0 text-[#003476]" />
					{:else if tab.type === 'weather'}
						<Sun class="h-4 w-4 shrink-0 text-amber-600" />
					{:else if tab.type === 'history'}
						<Clock class="h-4 w-4 shrink-0 text-slate-600" />
					{:else if tab.type === 'browser-settings'}
						<Settings class="h-4 w-4 shrink-0 text-slate-600" />
					{:else if tab.type === 'ai'}
						<Bot class="h-4 w-4 shrink-0 text-teal-700" />
					{:else}
						<Search class="h-4 w-4 shrink-0 text-[#0b57d0]" />
					{/if}
					<span class="truncate">{tab.title}</span>
				</button>
				<button
					type="button"
					class={roundButton}
					onclick={(e) => closeTab(tab.id, e)}
					data-guide={activeTabId === tab.id ? 'close-tab' : undefined}
					title={localize('Κλείσιμο καρτέλας', 'Close tab')}
					aria-label={localize('Κλείσιμο καρτέλας', 'Close tab')}
				>
					<X class="h-4 w-4" />
				</button>
			</div>
		{/each}
		<button
			type="button"
			class={roundButton}
			data-coach={cue.newTab}
			onclick={addTab}
			data-guide="new-tab"
			title={localize('Νέα καρτέλα', 'New tab')}
			aria-label={localize('Νέα καρτέλα', 'New tab')}
		>
			<Plus class="h-5 w-5" />
		</button>
	</div>

	<!-- 2. Toolbar (Address Bar). On a phone-narrow browser the address bar
	     takes its own row, so the buttons beside it are never cut off. -->
	<div class="relative z-40 shrink-0 border-b border-slate-300 bg-white">
		<div class="flex flex-wrap items-center gap-y-1 px-1 py-1 @md:gap-x-1">
			<div class="flex items-center" data-guide="nav-buttons">
				<button
					type="button"
					class={roundButton}
					onclick={goBack}
					disabled={!canGoBack}
					title={localize('Πίσω', 'Back')}
					aria-label={localize('Πίσω', 'Back')}
				>
					<ArrowLeft class="h-5 w-5" />
				</button>
				<button
					type="button"
					class={roundButton}
					onclick={goForward}
					disabled={!canGoForward}
					title={localize('Μπροστά', 'Forward')}
					aria-label={localize('Μπροστά', 'Forward')}
				>
					<ArrowRight class="h-5 w-5" />
				</button>
				<!-- Also in the menu, for the narrow browser that has no room for it. -->
				<button
					type="button"
					class={[roundButton, '@max-md:hidden']}
					onclick={handleRefresh}
					title={localize('Ανανέωση', 'Reload')}
					aria-label={localize('Ανανέωση', 'Reload')}
				>
					<RefreshCw
						class="h-5 w-5 {refreshSpinning ? 'animate-spin motion-reduce:animate-none' : ''}"
					/>
				</button>
			</div>
			<div
				class={[
					'flex min-w-0 flex-1 items-center rounded-full border-2 border-transparent bg-[#eaf0f8] focus-within:bg-white @max-md:order-last @max-md:basis-full',
					activeTab.isSecure ? 'focus-within:border-[#0b57d0]' : 'focus-within:border-red-700'
				]}
				data-guide="address-bar"
			>
				<button
					type="button"
					class={[
						'flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-medium hover:bg-slate-300/60',
						activeTab.isSecure ? 'text-green-700' : 'text-red-700',
						focusRing
					]}
					aria-expanded={openPanel === 'site'}
					aria-label={activeTab.isSecure
						? localize('Ασφαλής σύνδεση: πληροφορίες', 'Secure connection: information')
						: localize('Μη ασφαλής σύνδεση: πληροφορίες', 'Connection not secure: information')}
					data-coach={cue.closeSite}
					onclick={() => togglePanel('site')}
				>
					{#if activeTab.isSecure}
						<Lock class="h-4 w-4" />
					{:else}
						<TriangleAlert class="h-4 w-4" />
						{localize('Μη ασφαλής', 'Not secure')}
					{/if}
				</button>
				<input
					type="text"
					class="h-11 w-full min-w-0 border-0 bg-transparent p-0 text-base outline-none focus:ring-0"
					placeholder={localize('Πληκτρολογήστε μια διεύθυνση Web', 'Type a web address')}
					aria-label={localize('Γραμμή διευθύνσεων', 'Address bar')}
					autocapitalize="none"
					autocomplete="off"
					spellcheck="false"
					data-coach={cue.address}
					data-coach-action="type"
					data-coach-clip="common.coach.address"
					bind:value={addressBarInput}
					onfocus={(e) => e.currentTarget.select()}
					onkeydown={(e) => {
						if (e.key === 'Enter') openAddress();
					}}
				/>
				{#if addressBarInput.trim() && (addressBarInput.trim() !== displayUrl(activeTab.url) || cue.go)}
					<button
						type="button"
						class={roundButton}
						aria-label={localize('Μετάβαση στη διεύθυνση', 'Go to address')}
						data-coach={cue.go}
						onclick={openAddress}><ArrowRight class="size-5" aria-hidden="true" /></button
					>
				{/if}
				<!-- Chrome-style bookmark star inside the address bar -->
				<button
					type="button"
					class={roundButton}
					onclick={bookmarkSite}
					data-guide="bookmark"
					aria-pressed={bookmarkedSites.includes(activeTab.url)}
					title={localize('Προσθήκη στα Αγαπημένα', 'Add to bookmarks')}
					aria-label={localize('Προσθήκη στα Αγαπημένα', 'Add to bookmarks')}
				>
					<Star
						class="h-5 w-5 {bookmarkedSites.includes(activeTab.url)
							? 'fill-amber-400 text-amber-700'
							: ''}"
					/>
				</button>
			</div>
			<div class="ml-auto flex items-center">
				<button
					type="button"
					class={roundButton}
					onclick={openHistory}
					title={localize('Ιστορικό', 'History')}
					aria-label={localize('Ιστορικό', 'History')}
					data-guide="history"
				>
					<History class="h-5 w-5" />
				</button>
				{#if showZoom}
					<div class="flex items-center" data-guide="zoom">
						<button
							type="button"
							class={roundButton}
							onclick={() => handleZoom('out')}
							title={localize('Σμίκρυνση', 'Zoom out')}
							aria-label={localize('Σμίκρυνση', 'Zoom out')}
						>
							<ZoomOut class="h-7 w-7" />
						</button>
						<span class="w-11 text-center text-sm" data-testid="zoom-level"
							>{Math.round(zoomLevel * 100)}%</span
						>
						<button
							type="button"
							class={roundButton}
							data-coach={cue.zoom}
							onclick={() => handleZoom('in')}
							title={localize('Μεγέθυνση', 'Zoom in')}
							aria-label={localize('Μεγέθυνση', 'Zoom in')}
						>
							<ZoomIn class="h-7 w-7" />
						</button>
					</div>
				{/if}
				<button
					type="button"
					class={roundButton}
					aria-expanded={openPanel !== null && openPanel !== 'site'}
					data-coach={cue.menu}
					data-coach-clip="common.coach.menu"
					onclick={() => togglePanel('menu')}
					title={localize('Μενού', 'Menu')}
					aria-label={localize('Μενού', 'Menu')}
				>
					<MoreVertical class="h-5 w-5" />
				</button>
			</div>
		</div>

		{#if bookmarkedSites.length > 0}
			<div
				class="flex flex-wrap border-t border-slate-200 px-1"
				role="group"
				aria-label={localize('Γραμμή Αγαπημένων', 'Bookmarks bar')}
			>
				{#each bookmarkedSites as url (url)}
					<button
						type="button"
						class={[
							'flex min-h-11 max-w-56 items-center gap-2 rounded-md px-3 text-sm hover:bg-slate-200',
							focusRing
						]}
						onclick={() => navigate(url)}
					>
						<Star class="h-4 w-4 shrink-0 fill-amber-400 text-amber-700" />
						<span class="truncate">{resolvePage(url).title}</span>
					</button>
				{/each}
			</div>
		{/if}

		{#if openPanel}
			<div
				class={[
					'absolute top-full z-10 mt-1 max-h-[24rem] w-80 max-w-[calc(100cqw-1rem)] overflow-y-auto rounded-xl border border-slate-300 bg-white py-2 shadow-lg',
					openPanel === 'site' ? 'left-2' : 'right-2'
				]}
			>
				{#if openPanel === 'site'}
					<div class="px-4 py-1 text-base">
						<p class={['font-semibold', activeTab.isSecure ? 'text-green-800' : 'text-red-800']}>
							{activeTab.isSecure
								? localize('Η σύνδεση είναι ασφαλής', 'The connection is secure')
								: localize('Η σύνδεση δεν είναι ασφαλής', 'The connection is not secure')}
						</p>
						<p class="mt-2 text-slate-800">
							{activeTab.isSecure
								? localize(
										'Κανείς δεν βλέπει στη διαδρομή όσα γράφετε. Το λουκέτο δεν λέει ποιος έφτιαξε τη σελίδα: ελέγχετε πάντα και τη διεύθυνση.',
										'Nobody can read what you type on its way. The padlock does not say who made the page: always check the address too.'
									)
								: localize(
										'Μη γράφετε εδώ κωδικούς ή στοιχεία κάρτας.',
										'Do not type passwords or card details here.'
									)}
						</p>
					</div>
				{:else if openPanel === 'menu'}
					{#each MENU as item (item.label)}
						<button
							data-coach={item.icon === Settings ? cue.settings : undefined}
							type="button"
							class="flex min-h-11 w-full items-center gap-3 px-4 text-left text-base hover:bg-slate-100 focus-visible:bg-slate-200 focus-visible:outline-none"
							onclick={() => {
								openPanel = null;
								item.run();
								if (goal === 'open-privacy-settings' && item.icon === Settings) feedback.progress();
							}}
						>
							<item.icon class="h-5 w-5 shrink-0 text-slate-600" />
							{item.label}
						</button>
					{/each}
				{:else if openPanel === 'downloads'}
					<p class="px-4 pb-2 text-base font-semibold">{localize('Λήψεις', 'Downloads')}</p>
					{#each downloads as file (file)}
						<p class="flex min-h-11 items-center gap-3 px-4 text-base [overflow-wrap:anywhere]">
							<CircleCheck class="h-5 w-5 shrink-0 text-green-700" />
							{file}
						</p>
					{:else}
						<p class="px-4 text-base text-slate-700">
							{localize('Δεν έχετε κατεβάσει κάποιο αρχείο.', 'You have not downloaded a file.')}
						</p>
					{/each}
				{:else}
					<p class="px-4 pb-2 text-base font-semibold">{localize('Αγαπημένα', 'Bookmarks')}</p>
					{#each bookmarkedSites as url (url)}
						<button
							type="button"
							class="min-h-11 w-full px-4 text-left text-base [overflow-wrap:anywhere] text-[#0b57d0] hover:bg-slate-100 focus-visible:bg-slate-200 focus-visible:outline-none"
							onclick={() => navigate(url)}>{resolvePage(url).title}</button
						>
					{:else}
						<p class="px-4 text-base text-slate-700">
							{localize(
								'Ανοίξτε μια σελίδα και πατήστε το αστέρι για να την κρατήσετε εδώ.',
								'Open a page and press the star to keep it here.'
							)}
						</p>
					{/each}
				{/if}
			</div>
		{/if}

		<!-- Fake loading progress bar (visual only) -->
		{#if isLoading}
			<div
				class="absolute bottom-0 left-0 h-0.5 bg-[#0b57d0] transition-all duration-300 ease-out"
				style="width: {loadProgress}%"
			></div>
		{/if}
	</div>
	{#if openPanel}
		<!-- A click anywhere else closes the box; the keyboard has Escape. -->
		<button
			type="button"
			class="absolute inset-0 z-30 cursor-default"
			tabindex="-1"
			aria-hidden="true"
			onclick={() => (openPanel = null)}
		></button>
	{/if}

	<!-- Find Bar -->
	{#if showFind}
		<div
			class="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-300 bg-yellow-100 px-3 py-1.5"
			data-guide="find"
		>
			<Search class="h-5 w-5 shrink-0 text-slate-700" />
			<input
				type="text"
				class={[textField, 'h-11! w-40! min-w-0 flex-1']}
				aria-label={localize('Αναζήτηση στη σελίδα', 'Find on page')}
				placeholder={localize('Αναζήτηση στη σελίδα...', 'Find on page...')}
				bind:this={findInput}
				data-coach={cue.findText}
				data-coach-action="type"
				bind:value={findBarInput}
				oninput={clearFind}
				onkeydown={(e) => e.key === 'Enter' && handleFindOnPage()}
			/>
			{#if findMatches !== null}
				<span class="text-base" role="status">
					{findMatches === 0
						? localize('Δεν βρέθηκε', 'Not found')
						: localize(
								`Βρέθηκε ${findMatches} ${findMatches === 1 ? 'φορά' : 'φορές'}`,
								`Found ${findMatches} ${findMatches === 1 ? 'time' : 'times'}`
							)}
				</span>
			{/if}
			<Button class="h-11 px-5 text-base" data-coach={cue.find} onclick={handleFindOnPage}
				>{localize('Εύρεση', 'Find')}</Button
			>
		</div>
	{/if}

	<!-- 3. Content Area -->
	<div class="relative min-h-56 flex-1 overflow-hidden">
		{#if showDownload}
			<div
				class="absolute right-3 bottom-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-3 rounded-lg border border-slate-400 bg-white p-3 shadow-lg"
				data-guide="download"
			>
				<Download class="h-6 w-6 shrink-0 text-[#0b57d0]" />
				<div class="min-w-0">
					<div class="text-base font-medium [overflow-wrap:anywhere]">
						{config.targetFilename || 'document.pdf'}
					</div>
					{#if downloads.length > 0}
						<div class="flex items-center gap-1 text-sm text-green-800">
							<CircleCheck class="h-4 w-4" />
							{localize('Κατέβηκε στις Λήψεις', 'Saved in Downloads')}
						</div>
					{/if}
				</div>
				<button
					type="button"
					class={[
						'min-h-11 rounded-md bg-[#0b57d0] px-5 text-base font-semibold text-white hover:bg-[#0842a0]',
						focusRing,
						'focus-visible:ring-offset-2'
					]}
					data-coach={cue.download}
					onclick={handleDownload}
				>
					{localize('Λήψη', 'Download')}
				</button>
			</div>
		{/if}
		<div
			class={['absolute inset-0 overflow-y-auto bg-white', showDownload && 'pb-24']}
			data-guide="page"
			data-browser-page
		>
			<div class="h-full" style:zoom={zoomLevel} bind:this={pageContent}>
				{#if activeTab.type === 'home' || isGoogle}
					<div class="flex min-h-full flex-col items-center justify-center gap-7 p-4">
						<h1>{@render googleLogo('text-6xl')}</h1>
						{@render searchBox()}
						{#if searchHint}
							<p class="-mt-3 text-base text-slate-800" role="status">
								{localize(
									'Γράψτε πρώτα τι ψάχνετε, π.χ. «καιρός».',
									'First type what you are looking for, e.g. "weather".'
								)}
							</p>
						{/if}
						<div class="flex flex-wrap justify-center gap-3">
							<button type="button" class={pill} onclick={handleSearch}
								>{localize('Αναζήτηση Google', 'Google Search')}</button
							>
							<button
								type="button"
								class={pill}
								onclick={() =>
									searchBarInput.trim()
										? navigate('https://www.wikipedia.org')
										: (searchHint = true)}
								>{localize('Αισθάνομαι τυχερός', "I'm Feeling Lucky")}</button
							>
						</div>
					</div>
				{:else if !activeTab.isSecure && activeTab.type === 'search'}
					<div class="mx-auto flex max-w-xl flex-col items-start gap-4 p-6 @2xl:pt-16">
						<TriangleAlert class="h-12 w-12 text-red-700" />
						<h1 class="text-2xl font-semibold">
							{localize('Η σελίδα δεν είναι ασφαλής', 'This page is not secure')}
						</h1>
						<p class="text-base">
							{localize(
								'Κάποιος μπορεί να δει όσα γράφετε εδώ. Μη δώσετε κωδικούς, κάρτα ή προσωπικά στοιχεία.',
								'Someone could see what you type here. Do not give passwords, card or personal details.'
							)}
						</p>
						<Button
							class="h-12 px-6 text-base"
							onclick={() => (canGoBack ? goBack() : navigate('home'))}
							>{localize('Επιστροφή σε ασφαλή σελίδα', 'Back to a safe page')}</Button
						>
					</div>
				{:else if isWikipedia}
					<article class="mx-auto max-w-3xl p-5 @2xl:p-8">
						<div class="mb-6 flex items-center gap-2 border-b border-slate-300 pb-3">
							<BookOpen class="h-6 w-6" />
							<span class="font-serif text-xl">{localize('Βικιπαίδεια', 'Wikipedia')}</span>
						</div>
						<h1 class="font-serif text-3xl">{localize('Καλώς ήρθατε', 'Welcome')}</h1>
						<p class="mt-4 max-w-[68ch] text-base leading-relaxed">
							{localize(
								'Η Βικιπαίδεια είναι εγκυκλοπαίδεια που γράφουν εθελοντές από όλο τον κόσμο. Κάθε άρθρο έχει στο τέλος τις πηγές του, για να ελέγχετε όσα διαβάζετε.',
								'Wikipedia is an encyclopedia written by volunteers around the world. Every article lists its sources at the end, so you can check what you read.'
							)}
						</p>
					</article>
				{:else if isUnknownSite}
					<div class="mx-auto flex max-w-xl flex-col items-start gap-4 p-6 @2xl:pt-16">
						<Globe class="h-12 w-12 text-slate-500" />
						<h1 class="text-2xl font-semibold">
							{localize('Αυτή η σελίδα δεν ανοίγει εδώ', 'This page does not open here')}
						</h1>
						<p class="text-base [overflow-wrap:anywhere]">
							{localize(
								`Το «${activeTab.url}» δεν υπάρχει στην εξάσκηση. Ελέγξτε αν γράψατε σωστά τη διεύθυνση ή δοκιμάστε μία από αυτές:`,
								`"${activeTab.url}" is not part of this practice. Check the address, or try one of these:`
							)}
						</p>
						<div class="flex flex-wrap gap-3">
							{#each ['news.gr', 'weather.gr', 'gov.gr'] as site (site)}
								<button type="button" class={pill} onclick={() => navigate(site)}>{site}</button>
							{/each}
						</div>
					</div>
				{:else if activeTab.type === 'search'}
					<!-- Search Results -->
					<div class="p-4 @2xl:p-6">
						<div class="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-slate-200 pb-4">
							{@render googleLogo('text-3xl')}
							<div class="min-w-[min(100%,15rem)] flex-1">{@render searchBox()}</div>
						</div>
						<div class="mt-5 max-w-2xl space-y-3">
							{#if weatherCity}
								{@render cityForecast(weatherCity)}
							{/if}
							{#each results as result (result.site)}
								<button
									type="button"
									class={['group block w-full rounded-md py-2 text-left', focusRing]}
									onclick={() => navigate(result.url)}
								>
									<span class="block text-sm text-slate-700">{result.site}</span>
									<span
										class="block text-xl leading-snug [overflow-wrap:anywhere] text-[#1a0dab] group-hover:underline"
										>{result.title}</span
									>
									<span class="mt-1 block text-base text-slate-700">{result.text}</span>
								</button>
							{/each}
						</div>
					</div>
				{:else if activeTab.type === 'weather'}
					<div class="min-h-full bg-[#e3f0f8] p-4 @2xl:p-8">
						<div class="mx-auto max-w-2xl">
							<h1 class="text-3xl font-semibold">{localize('Καιρός', 'Weather')}</h1>
							<div class="my-4 flex flex-wrap gap-2">
								{#each CITIES as city, i (city.name)}
									<button
										type="button"
										class={[
											'min-h-11 rounded-md border px-4 text-base',
											cityIndex === i
												? 'border-[#124a70] bg-[#124a70] text-white'
												: 'border-slate-400 bg-white hover:bg-slate-100',
											focusRing
										]}
										aria-pressed={cityIndex === i}
										onclick={() => (cityIndex = i)}>{city.name}</button
									>
								{/each}
							</div>
							{@render cityForecast(CITIES[cityIndex])}
						</div>
					</div>
				{:else if activeTab.type === 'news'}
					<div class="mx-auto min-h-full max-w-4xl">
						<header class="border-b-4 border-red-700">
							<div
								class="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 px-4 pt-4 pb-3 @2xl:px-8"
							>
								<h1 class="font-serif text-4xl font-black tracking-tight">
									{localize('Ειδήσεις 24/7', 'News 24/7')}
								</h1>
								<p class="text-sm text-slate-700">
									{new Date().toLocaleDateString(locale, {
										weekday: 'long',
										year: 'numeric',
										month: 'long',
										day: 'numeric'
									})}
								</p>
							</div>
							<nav
								class="flex flex-wrap bg-red-700 px-2 text-base text-white @2xl:px-6"
								aria-label={localize('Κατηγορίες ειδήσεων', 'News sections')}
							>
								{#each [null, ...SECTIONS] as section (section)}
									<button
										type="button"
										class={[
											'min-h-11 border-b-4 px-3 hover:bg-red-800 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none focus-visible:ring-inset',
											newsSection === section && !openArticle
												? 'border-white font-semibold'
												: 'border-transparent'
										]}
										aria-pressed={newsSection === section && !openArticle}
										onclick={() => {
											newsSection = section;
											openArticle = null;
										}}>{section ?? localize('Όλα', 'All')}</button
									>
								{/each}
							</nav>
						</header>
						<div class="p-4 @2xl:p-8">
							{#if openArticle}
								<article class="max-w-[68ch]">
									<button
										type="button"
										class={[
											'mb-3 flex min-h-11 items-center gap-2 rounded-md text-base text-[#1a0dab] hover:underline',
											focusRing
										]}
										onclick={() => (openArticle = null)}
									>
										<ArrowLeft class="h-5 w-5" />
										{localize('Όλες οι ειδήσεις', 'All news')}
									</button>
									<h2 class="font-serif text-3xl leading-tight font-bold">{openArticle.title}</h2>
									<p class="mt-2 text-sm text-slate-700">
										{openArticle.section} · {openArticle.time}
									</p>
									<div class="my-5 overflow-hidden rounded-md">
										{@render picture(openArticle.picture)}
									</div>
									{#each openArticle.text as paragraph (paragraph)}
										<p class="mb-4 text-lg leading-relaxed">{paragraph}</p>
									{/each}
								</article>
							{:else}
								<div class="grid gap-x-6 gap-y-7 @2xl:grid-cols-2">
									{#each shownArticles as article, i (article.id)}
										{@const lead = i === 0}
										<button
											type="button"
											class={['group rounded-md text-left', lead && '@2xl:col-span-2', focusRing]}
											onclick={() => readArticle(article)}
										>
											<span class="block max-h-64 overflow-hidden rounded-md">
												{@render picture(article.picture)}
											</span>
											<span
												class={[
													'mt-3 block font-serif leading-tight font-bold group-hover:underline',
													lead ? 'text-3xl' : 'text-xl'
												]}>{article.title}</span
											>
											{#if lead}
												<span
													class="mt-2 block max-w-[68ch] text-base leading-relaxed text-slate-800"
													>{article.text[0]}</span
												>
											{/if}
											<span class="mt-1 block text-sm text-slate-700">{article.time}</span>
										</button>
									{/each}
								</div>
							{/if}
						</div>
					</div>
				{:else if activeTab.type === 'gov'}
					<!-- Gov.gr Simulator -->
					<header class="bg-[#003476] px-4 py-4 text-white @2xl:px-8">
						<div class="mx-auto max-w-3xl">
							<h1 class="text-3xl font-bold">gov.gr</h1>
							<p class="text-base">
								{localize(
									'Ενιαία Ψηφιακή Πύλη της Δημόσιας Διοίκησης',
									'Unified Digital Portal of Public Administration'
								)}
							</p>
						</div>
					</header>
					<div class="mx-auto max-w-3xl p-4 @2xl:p-8">
						{#if govState === 'home'}
							<h2 class="mb-3 text-xl font-semibold">
								{localize('Υπηρεσίες Πολιτών', 'Citizen Services')}
							</h2>
							<div class="divide-y divide-slate-300 border-y border-slate-300">
								{#each [{ label: t('gov_service_title'), run: openGovForm }, ...[localize('Πιστοποιητικό οικογενειακής κατάστασης', 'Family status certificate'), localize('Ραντεβού με γιατρό', "Doctor's appointment")].map( (label) => ({ label, run: () => (govNotice = localize(`Η υπηρεσία «${label}» δεν υπάρχει σε αυτή την άσκηση. Επιλέξτε «${t('gov_service_title')}».`, `"${label}" is not part of this exercise. Choose "${t('gov_service_title')}".`)) }) )] as service (service.label)}
									<button
										type="button"
										class={[
											'flex min-h-14 w-full items-center justify-between gap-3 px-2 text-left text-lg text-[#003476] hover:bg-[#e9f0f9]',
											focusRing
										]}
										data-coach={cue.form}
										onclick={service.run}
									>
										{service.label}
										<ArrowRight class="h-5 w-5 shrink-0" />
									</button>
								{/each}
							</div>
							{#if govNotice}
								<p class="mt-4 text-base" role="status">{govNotice}</p>
							{/if}
						{:else if govState === 'form'}
							<form
								class="max-w-xl"
								autocomplete="off"
								novalidate
								onsubmit={(e) => {
									e.preventDefault();
									submitGovForm();
								}}
							>
								<h2 class="mb-4 text-2xl font-semibold">{t('gov_service_title')}</h2>
								<div class="space-y-4 text-base">
									<div>
										<p class="mb-2 rounded-lg bg-blue-50 p-3">
											{localize(
												'Εξάσκηση με φανταστικά στοιχεία. Χρησιμοποιήστε Μαρία Παπαδοπούλου και 123456789.',
												'Practice only. Use Maria Papadopoulou and 123456789.'
											)}
										</p>
										<label for="gov-name" class="mb-1 block font-medium">{t('gov_form_name')}</label
										>
										<input
											id="gov-name"
											type="text"
											class={textField}
											data-coach={cue.name}
											data-coach-action="type"
											data-coach-clip="common.coach.example"
											bind:value={govName}
										/>
									</div>
									<div>
										<label for="gov-afm" class="mb-1 block font-medium">{t('gov_form_afm')}</label>
										<input
											id="gov-afm"
											type="text"
											inputmode="numeric"
											class={textField}
											aria-describedby="gov-afm-hint"
											data-coach={cue.tax}
											data-coach-action="type"
											data-coach-clip="common.coach.example"
											bind:value={govAFM}
										/>
										<p id="gov-afm-hint" class="mt-1 text-sm text-slate-700">
											{localize(
												'9 ψηφία. Στην εξάσκηση γράψτε ψεύτικα, π.χ. 123456789.',
												'9 digits. In this practice use made-up ones, e.g. 123456789.'
											)}
										</p>
									</div>
									<div>
										<label for="gov-text" class="mb-1 block font-medium">{t('gov_form_text')}</label
										>
										<textarea
											id="gov-text"
											class={[textField, 'h-auto! py-2']}
											rows="3"
											bind:value={govText}
										></textarea>
									</div>
									{#if govNotice}
										<p class="text-red-800" role="alert">{govNotice}</p>
									{/if}
									<Button
										type="submit"
										data-coach={cue.issue}
										data-coach-clip="common.coach.check"
										class="h-12 bg-[#003476] px-6 text-base text-white hover:bg-[#00285c]"
										>{t('gov_form_submit')}</Button
									>
								</div>
							</form>
						{:else if govState === 'success'}
							<div class="flex flex-col items-start gap-4">
								<CircleCheck class="h-12 w-12 text-green-700" />
								<h2 class="text-2xl font-semibold">{t('gov_success')}</h2>
								<div class="w-full max-w-md border border-slate-400 p-5 text-base">
									<p class="mb-3 font-semibold">{t('gov_service_title')}</p>
									<p class="[overflow-wrap:anywhere]">{govName}</p>
									<p class="[overflow-wrap:anywhere]">{t('gov_form_afm')}: {govAFM}</p>
									{#if govText}<p class="mt-3 [overflow-wrap:anywhere]">{govText}</p>{/if}
								</div>
								<Button
									variant="outline"
									class="h-12 px-6 text-base"
									onclick={() => (govState = 'home')}>{localize('Επιστροφή', 'Back')}</Button
								>
							</div>
						{/if}
					</div>
				{:else if activeTab.type === 'banking'}
					<!-- A training account only. The real bank and real credentials are never involved. -->
					<div class="mx-auto min-h-full max-w-4xl bg-white p-3 @xl:p-6">
						<header
							class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b-4 border-blue-800 pb-3"
						>
							<h1 class="flex items-center gap-2 text-xl font-bold text-blue-900">
								<Landmark aria-hidden="true" />{localize('Τράπεζα εξάσκησης', 'Practice bank')}
							</h1>
							{#if bankState !== 'login'}
								<Button
									variant="outline"
									class="min-h-12"
									onclick={() => {
										bankState = 'login';
										bankNotice = '';
										bankUsername = '';
									}}>{localize('Αποσύνδεση', 'Sign out')}</Button
								>
							{/if}
						</header>
						<p class="mb-4 rounded-lg bg-blue-50 p-3 text-base text-blue-950">
							{localize(
								'Μόνο για εξάσκηση. Χρησιμοποιήστε τα στοιχεία που βλέπετε εδώ. Δεν γίνονται πραγματικές πληρωμές.',
								'Practice only. Use the details below. No real payment can take place.'
							)}
						</p>
						{#if bankState === 'login'}
							<div class="mx-auto max-w-md space-y-3 rounded-xl border border-slate-300 p-4">
								<h2 class="text-xl font-semibold">{t('bank_login_title')}</h2>
								<p>
									{localize('Δοκιμαστικό όνομα', 'Practice username')} <b>{demoUser}</b> · {localize(
										'Κωδικός',
										'Password'
									)} <b>{demoPassword}</b>
								</p>
								<Button
									variant="outline"
									class="min-h-12 w-full text-base whitespace-normal"
									onclick={() => {
										bankUsername = demoUser;
										bankPassword = demoPassword;
										bankNotice = '';
										if (goal) feedback.progress();
									}}>{localize('Συμπλήρωση παραδείγματος', 'Fill example')}</Button
								>
								<label class="block"
									>{localize('Όνομα χρήστη', 'Username')}
									<input
										type="text"
										autocomplete="off"
										autocapitalize="none"
										spellcheck="false"
										class={textField}
										data-coach={cue.username}
										data-coach-action="type"
										data-coach-clip="common.coach.example"
										bind:value={bankUsername}
										oninput={() => (bankNotice = '')}
									/>
								</label>
								<label class="block"
									>{t('bank_password_placeholder')}
									<input
										type="password"
										autocomplete="new-password"
										class={textField}
										data-coach={cue.password}
										data-coach-action="type"
										data-coach-clip="common.coach.example"
										bind:value={bankPassword}
										oninput={() => (bankNotice = '')}
									/>
								</label>
								{#if bankNotice}<p role="alert" class="text-red-800">{bankNotice}</p>{/if}
								<Button
									data-guide="bank-login"
									data-coach={cue.login}
									class="min-h-12 w-full bg-blue-800 text-lg text-white hover:bg-blue-900"
									onclick={loginBank}>{localize('Σύνδεση', 'Sign in')}</Button
								>
							</div>
						{:else if bankState === 'dashboard'}
							<div class="grid min-w-0 items-start gap-4 @2xl:grid-cols-[minmax(12rem,1fr)_2fr]">
								<div class="rounded-lg border border-blue-200 bg-blue-50 p-4">
									<p class="text-base text-blue-800">{t('bank_dashboard_balance')}</p>
									<p class="text-2xl font-bold text-blue-900">
										{bankBalance.toLocaleString(locale, { style: 'currency', currency: 'EUR' })}
									</p>
								</div>
								<div class="min-w-0 space-y-3 rounded-xl border border-slate-300 p-4">
									<h2 class="text-xl font-semibold">{t('bank_transfer_menu')}</h2>
									<p>{localize('Παράδειγμα', 'Example')} · {demoRecipient} · {demoIban} · 50 €</p>
									<Button
										variant="outline"
										class="min-h-12 w-full text-base whitespace-normal"
										onclick={() => {
											bankRecipient = demoRecipient;
											bankIBAN = demoIban;
											bankTransferAmount = 50;
											bankNotice = '';
											if (goal) feedback.progress();
										}}>{localize('Συμπλήρωση παραδείγματος', 'Fill example')}</Button
									>
									<label class="block" for="bank-recipient">{t('bank_transfer_recipient')}</label>
									<input
										id="bank-recipient"
										type="text"
										autocomplete="off"
										class={textField}
										bind:value={bankRecipient}
										data-coach={cue.recipient}
										data-coach-action="type"
										data-coach-clip="common.coach.example"
										oninput={() => (bankNotice = '')}
									/>
									<label class="block" for="bank-iban">{t('bank_transfer_iban')}</label>
									<input
										id="bank-iban"
										type="text"
										autocomplete="off"
										class={textField}
										bind:value={bankIBAN}
										data-coach={cue.iban}
										data-coach-action="type"
										data-coach-clip="common.coach.example"
										oninput={() => (bankNotice = '')}
									/>
									<label class="block" for="bank-amount">{t('bank_transfer_amount')}</label>
									<input
										id="bank-amount"
										type="number"
										min="0.01"
										step="0.01"
										inputmode="decimal"
										class={textField}
										bind:value={bankTransferAmount}
										data-coach={cue.amount}
										data-coach-action="type"
										oninput={() => (bankNotice = '')}
									/>
									{#if bankNotice}<p role="alert" class="text-red-800">{bankNotice}</p>{/if}
									<Button
										data-guide="bank-transfer"
										data-coach={cue.transfer}
										data-coach-clip="common.coach.check"
										class="min-h-12 w-full bg-blue-800 text-base whitespace-normal text-white hover:bg-blue-900"
										onclick={reviewTransfer}
									>
										{localize('Έλεγχος μεταφοράς', 'Review transfer')}
									</Button>
								</div>
							</div>
						{:else if bankState === 'review'}
							<div class="mx-auto max-w-md space-y-4 rounded-xl border border-slate-300 p-4">
								<h2 class="text-xl font-bold" tabindex="-1" {@attach (node) => node.focus()}>
									{localize('Ελέγξτε πριν επιβεβαιώσετε', 'Check before confirming')}
								</h2>
								<dl class="space-y-2 text-lg">
									<dt>{t('bank_transfer_recipient')}</dt>
									<dd class="font-semibold">{bankRecipient}</dd>
									<dt>IBAN</dt>
									<dd class="font-semibold">{bankIBAN}</dd>
									<dt>{t('bank_transfer_amount')}</dt>
									<dd class="font-semibold">{bankTransferAmount} €</dd>
								</dl>
								<Button
									variant="outline"
									class="min-h-12 w-full text-base"
									onclick={() => (bankState = 'dashboard')}>{localize('Διόρθωση', 'Edit')}</Button
								>
								<Button
									data-guide="bank-transfer"
									data-coach={cue.confirm}
									data-coach-clip="common.coach.check"
									class="min-h-12 w-full bg-blue-800 text-base whitespace-normal text-white hover:bg-blue-900"
									onclick={transferMoney}
									>{localize('Επιβεβαίωση στην άσκηση', 'Confirm in practice')}</Button
								>
							</div>
						{:else}
							<div
								class="mx-auto max-w-md space-y-3 rounded-lg border border-green-200 bg-green-50 p-5 text-green-900"
							>
								<CircleCheck class="size-8" aria-hidden="true" />
								<h2 class="text-xl font-semibold">
									{localize('Η δοκιμή ολοκληρώθηκε', 'Practice complete')}
								</h2>
								<p>{demoRecipient} · 50 €</p>
								<Button
									variant="outline"
									class="min-h-12"
									onclick={() => {
										bankState = 'dashboard';
										bankRecipient = bankIBAN = '';
										bankTransferAmount = undefined;
									}}>{localize('Επιστροφή', 'Back')}</Button
								>
							</div>
						{/if}
					</div>
				{:else if activeTab.type === 'history'}
					<div class="mx-auto max-w-3xl p-4 @2xl:p-8">
						<h2 class="mb-4 text-2xl font-semibold">{localize('Ιστορικό', 'History')}</h2>
						<div class="divide-y divide-slate-200 border-y border-slate-300">
							{#each history as item, i (i)}
								<button
									type="button"
									class={[
										'flex min-h-14 w-full items-center gap-4 px-2 py-2 text-left text-base hover:bg-slate-100',
										focusRing
									]}
									onclick={() => navigate(item.url)}
								>
									<span class="shrink-0 text-slate-700">{item.time}</span>
									<span class="min-w-0 flex-1">
										<span class="block font-medium [overflow-wrap:anywhere] text-[#0b57d0]"
											>{item.title}</span
										>
										<span class="block truncate text-sm text-slate-700">{displayUrl(item.url)}</span
										>
									</span>
								</button>
							{:else}
								<p class="p-6 text-center text-base text-slate-700">
									{localize('Το ιστορικό είναι κενό', 'History is empty')}
								</p>
							{/each}
						</div>
						{#if history.length > 0}
							<Button
								variant="outline"
								class="mt-4 h-11 text-base"
								onclick={() => {
									history = [];
									toast.success(localize('Το ιστορικό διαγράφηκε', 'History cleared'));
								}}
							>
								{localize('Διαγραφή ιστορικού', 'Clear history')}
							</Button>
						{/if}
					</div>
				{:else if activeTab.type === 'ai'}
					<!-- AI Chat Simulation -->
					<div class="mx-auto flex h-full min-h-60 max-w-3xl flex-col">
						<header class="flex shrink-0 items-center gap-3 border-b border-slate-200 px-4 py-3">
							<Bot class="h-7 w-7 text-teal-700" />
							<h1 class="text-lg font-semibold">{assistantName}</h1>
							<span class="text-base text-slate-700">{localize('Προσομοίωση', 'Practice')}</span>
						</header>
						<div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
							{#each aiChatMessages as msg, i (i)}
								<div
									{@attach (node) => node.scrollIntoView({ block: 'nearest' })}
									class={['flex', msg.role === 'user' && 'justify-end']}
								>
									<div
										class={[
											'max-w-[85%] text-base leading-relaxed [overflow-wrap:anywhere]',
											msg.role === 'user' && 'rounded-2xl bg-slate-200 px-4 py-2'
										]}
									>
										{msg.text}
									</div>
								</div>
							{/each}
							<p class="text-base text-slate-700">
								{localize(
									'Μην γράψετε προσωπικά στοιχεία. Η άσκηση μένει εδώ.',
									'Leave out personal information. Nothing is sent.'
								)}
							</p>
						</div>
						<div data-guide="ai-question" class="shrink-0 p-3">
							<div
								class="flex items-center rounded-full border border-slate-400 pr-1 pl-5 focus-within:ring-2 focus-within:ring-[#0b57d0]"
							>
								<input
									type="text"
									class="h-13 w-full min-w-0 border-0 bg-transparent p-0 text-base outline-none focus:ring-0"
									placeholder={localize('Γράψτε την ερώτησή σας...', 'Write your question...')}
									aria-label={localize('Η ερώτησή σας', 'Your question')}
									data-coach={cue.question}
									data-coach-action="type"
									bind:value={aiChatInput}
									maxlength="350"
									autocomplete="off"
									spellcheck="false"
									onkeydown={(e) => !e.isComposing && e.key === 'Enter' && handleAiQuestion()}
								/>
								<button
									type="button"
									class={[
										'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0b57d0] text-white hover:bg-[#0842a0] disabled:bg-slate-400',
										focusRing,
										'focus-visible:ring-offset-2'
									]}
									data-coach={cue.send}
									data-coach-clip="common.coach.send"
									onclick={handleAiQuestion}
									disabled={!aiChatInput.trim()}
									aria-label={localize('Αποστολή ερώτησης', 'Send question')}
								>
									<Send class="h-5 w-5" />
								</button>
							</div>
						</div>
					</div>
				{:else if activeTab.type === 'browser-settings'}
					<div class="mx-auto max-w-4xl p-4 @2xl:p-8">
						<h2 class="mb-4 text-2xl font-semibold">{localize('Ρυθμίσεις', 'Settings')}</h2>
						<div class="flex flex-col gap-4 @2xl:flex-row @2xl:gap-8">
							<nav
								class="shrink-0 @2xl:w-64"
								aria-label={localize('Ενότητες ρυθμίσεων', 'Settings sections')}
							>
								{#each SETTINGS as section (section.id)}
									<button
										type="button"
										class={[
											'flex min-h-12 w-full items-center gap-3 rounded-full px-4 text-left text-base',
											settingsPage === section.id
												? 'bg-[#d3e3fd] font-medium text-[#041e49]'
												: 'hover:bg-slate-100',
											focusRing
										]}
										data-coach={section.id === 'privacy' ? cue.privacy : undefined}
										aria-current={settingsPage === section.id ? 'page' : undefined}
										onclick={() => {
											settingsPage = section.id;
											if (section.id === 'privacy') handlePrivacySettings();
										}}
									>
										<section.icon class="h-5 w-5 shrink-0" />
										{section.label}
									</button>
								{/each}
							</nav>
							<div class="min-w-0 flex-1 text-base">
								{#if settingsPage === 'general'}
									<h3 class="text-lg font-semibold">
										{localize('Σελίδα έναρξης', 'Start page')}
									</h3>
									<p class="mt-1">
										{localize(
											'Κάθε νέα καρτέλα ανοίγει στο Google.',
											'Every new tab opens on Google.'
										)}
									</p>
								{:else if settingsPage === 'privacy'}
									<h3 class="text-lg font-semibold">
										{localize('Απόρρητο και ασφάλεια', 'Privacy and security')}
									</h3>
									<label class="mt-3 flex min-h-12 cursor-pointer items-center gap-3">
										<input
											type="checkbox"
											class="h-6 w-6 shrink-0 rounded border-slate-500 text-[#0b57d0]"
											bind:checked={blockTrackers}
										/>
										{localize(
											'Αποκλεισμός cookies που σας ακολουθούν από σελίδα σε σελίδα',
											'Block cookies that follow you from page to page'
										)}
									</label>
									<Button
										variant="outline"
										class="mt-3 h-11 text-base"
										onclick={() => {
											history = [];
											toast.success(localize('Το ιστορικό διαγράφηκε', 'History cleared'));
										}}>{localize('Διαγραφή ιστορικού', 'Clear history')}</Button
									>
								{:else if settingsPage === 'appearance'}
									<h3 class="text-lg font-semibold">
										{localize('Μέγεθος σελίδας', 'Page size')}
									</h3>
									<div class="mt-3 flex flex-wrap gap-2">
										{#each [1, 1.25, 1.5] as level (level)}
											<button
												type="button"
												class={[
													'min-h-11 rounded-md border px-4',
													zoomLevel === level
														? 'border-[#0b57d0] bg-[#d3e3fd]'
														: 'border-slate-400 hover:bg-slate-100',
													focusRing
												]}
												aria-pressed={zoomLevel === level}
												onclick={() => (zoomIndex = ZOOM_STEPS.indexOf(level))}
												>{level * 100}%</button
											>
										{/each}
									</div>
								{:else}
									<h3 class="text-lg font-semibold">{localize('Γλώσσα', 'Language')}</h3>
									<p class="mt-1">
										{localize('Τα μενού είναι στα Ελληνικά.', 'The menus are in English.')}
									</p>
								{/if}
							</div>
						</div>
					</div>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	:global(::highlight(browser-find)) {
		background-color: #fde047;
		color: #0f172a;
	}
</style>
