import { practiceHost } from '$lib/lessons/practiceSite';
export type BrowserPageType =
	| 'home'
	| 'search'
	| 'news'
	| 'weather'
	| 'gov'
	| 'banking'
	| 'history'
	| 'browser-settings'
	| 'ai';

import { localize } from '$lib/i18n/ui';
import { BROWSER_PAGES } from './browserPages';

export const isAiSite = (url: string) =>
	['chatgpt.com', 'chat.openai.com', 'gemini.google.com', 'copilot.microsoft.com'].includes(
		practiceHost(url) ?? ''
	);

/** Derive the simulated page shown for a browser address. */
export function classifyBrowserUrl(url: string): {
	type: BrowserPageType;
	title: string;
	isSecure: boolean;
} {
	const catalogPage = BROWSER_PAGES.find((page) => page.url === url);
	if (catalogPage) {
		return {
			type: catalogPage.type,
			title: catalogPage.title,
			isSecure: catalogPage.secure
		};
	}
	let type: BrowserPageType = 'search';
	let title = url;
	let isSecure = true;

	const host = practiceHost(url);
	if (isAiSite(url)) {
		type = 'ai';
		title = 'AI Assistant';
	} else if (url.includes('news') || url.includes('eidiseis')) {
		type = 'news';
		title = localize('Ειδήσεις', 'News');
	} else if (url.includes('weather') || url.includes('kairos')) {
		type = 'weather';
		title = localize('Καιρός', 'Weather');
	} else if (host === 'gov.gr' || url === 'gov') {
		type = 'gov';
		title = 'Gov.gr';
	} else if (host === 'mybank.gr' || host === 'piraeusbank.gr' || url === 'bank') {
		type = 'banking';
		title = 'e-Banking';
	} else if (url === 'history') {
		type = 'history';
		title = localize('Ιστορικό', 'History');
	} else if (url === 'home') {
		type = 'home';
		title = localize('Αρχική', 'Home');
	} else if (url.includes('settings') || url.includes('privacy')) {
		type = 'browser-settings';
		title = localize('Ρυθμίσεις Browser', 'Browser Settings');
	}

	if (
		url.startsWith('http://') ||
		url.includes('unsecure') ||
		url.includes('game') ||
		url.includes('win')
	) {
		isSecure = false;
	}

	return { type, title, isSecure };
}
