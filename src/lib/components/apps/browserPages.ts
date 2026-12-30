import { localize } from '$lib/i18n/ui';
import type { BrowserPageType } from './browserNavigation';

/** Shared page catalog used by desktop and mobile browser lessons. */
export type BrowserPage = {
	id: string;
	url: string;
	type: BrowserPageType;
	title: string;
	secure: boolean;
	description: string;
};

export const BROWSER_PAGES: readonly BrowserPage[] = [
	{
		id: 'home',
		url: 'home',
		type: 'home',
		title: localize('Αρχική', 'Home'),
		secure: true,
		description: localize('Συχνές σελίδες και αναζήτηση', 'Frequently used pages and search')
	},
	{
		id: 'news',
		url: 'https://news.example.gr',
		type: 'news',
		title: localize('Ειδήσεις', 'News'),
		secure: true,
		description: localize('Ενημέρωση από ειδησεογραφικό site', 'Updates from a news site')
	},
	{
		id: 'weather',
		url: 'https://kairos.example.gr',
		type: 'weather',
		title: localize('Καιρός', 'Weather'),
		secure: true,
		description: localize('Πρόγνωση καιρού', 'Weather forecast')
	},
	{
		id: 'gov',
		url: 'https://gov.example.gr',
		type: 'gov',
		title: 'Gov.gr',
		secure: true,
		description: localize('Δημόσια υπηρεσία', 'Public service')
	},
	{
		id: 'bank',
		url: 'https://bank.example.gr',
		type: 'banking',
		title: 'e-Banking',
		secure: true,
		description: localize('Τραπεζική υπηρεσία', 'Banking service')
	},
	{
		id: 'warning',
		url: 'http://win-prize.example.com',
		type: 'search',
		title: localize('Προσφορά', 'Offer'),
		secure: false,
		description: localize('Παράδειγμα ύποπτης σελίδας', 'Example of a suspicious page')
	}
];

export const browserPageById = (id: string) => BROWSER_PAGES.find((page) => page.id === id);
