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
		title: 'Αρχική',
		secure: true,
		description: 'Συχνές σελίδες και αναζήτηση'
	},
	{
		id: 'news',
		url: 'https://news.example.gr',
		type: 'news',
		title: 'Ειδήσεις',
		secure: true,
		description: 'Ενημέρωση από ειδησεογραφικό site'
	},
	{
		id: 'weather',
		url: 'https://kairos.example.gr',
		type: 'weather',
		title: 'Καιρός',
		secure: true,
		description: 'Πρόγνωση καιρού'
	},
	{
		id: 'gov',
		url: 'https://gov.example.gr',
		type: 'gov',
		title: 'Gov.gr',
		secure: true,
		description: 'Δημόσια υπηρεσία'
	},
	{
		id: 'bank',
		url: 'https://bank.example.gr',
		type: 'banking',
		title: 'e-Banking',
		secure: true,
		description: 'Τραπεζική υπηρεσία'
	},
	{
		id: 'warning',
		url: 'http://win-prize.example.com',
		type: 'search',
		title: 'Προσφορά',
		secure: false,
		description: 'Παράδειγμα ύποπτης σελίδας'
	}
];

export const browserPageById = (id: string) => BROWSER_PAGES.find((page) => page.id === id);
