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

export const isAiSite = (url: string) => /chatgpt|openai|gemini|copilot/.test(url);

/** Derive the simulated page shown for a browser address. */
export function classifyBrowserUrl(url: string): {
	type: BrowserPageType;
	title: string;
	isSecure: boolean;
} {
	let type: BrowserPageType = 'search';
	let title = url;
	let isSecure = true;

	if (isAiSite(url)) {
		type = 'ai';
		title = 'AI Assistant';
	} else if (url.includes('news') || url.includes('eidiseis')) {
		type = 'news';
		title = 'Ειδήσεις';
	} else if (url.includes('weather') || url.includes('kairos')) {
		type = 'weather';
		title = 'Καιρός';
	} else if (url.includes('gov')) {
		type = 'gov';
		title = 'Gov.gr';
	} else if (url.includes('bank')) {
		type = 'banking';
		title = 'e-Banking';
	} else if (url === 'history') {
		type = 'history';
		title = 'Ιστορικό';
	} else if (url === 'home') {
		type = 'home';
		title = 'Αρχική';
	} else if (url.includes('settings') || url.includes('privacy')) {
		type = 'browser-settings';
		title = 'Ρυθμίσεις Browser';
	}

	if (url.includes('unsecure') || url.includes('game') || url.includes('win')) {
		isSecure = false;
	}

	return { type, title, isSecure };
}
