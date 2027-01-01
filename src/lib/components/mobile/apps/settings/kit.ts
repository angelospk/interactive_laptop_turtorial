import { localize } from '$lib/i18n/ui';
import type { MobileVariant } from '$lib/lessons/mobileSim';

/** Every screen of the simulated Settings app. */
export type SettingsPageId =
	| 'wifi'
	| 'bluetooth'
	| 'network'
	| 'font'
	| 'night'
	| 'display'
	| 'sleep'
	| 'sound'
	| 'ringtone'
	| 'notifications'
	| 'find'
	| 'security'
	| 'location'
	| 'emergency'
	| 'accessibility'
	| 'reader'
	| 'easy'
	| 'battery'
	| 'storage'
	| 'account'
	| 'general'
	| 'about'
	| 'update'
	| 'reset';

/** Titles as each phone words them; a row and the page it opens share one. */
export function pageTitle(id: SettingsPageId, variant: MobileVariant): string {
	const by = (ios: string, samsung: string, xiaomi: string, android: string) =>
		({ ios, samsung, xiaomi, android })[variant];
	switch (id) {
		case 'wifi':
			return 'Wi-Fi';
		case 'bluetooth':
			return 'Bluetooth';
		case 'network':
			return by(
				localize('Κινητό δίκτυο', 'Cellular'),
				localize('Συνδέσεις κινητής', 'Mobile connections'),
				localize('Κάρτες SIM και δίκτυα κινητής', 'SIM cards & mobile networks'),
				localize('Δίκτυο και κάρτα SIM', 'Network & SIM')
			);
		case 'font':
			return localize('Μέγεθος γραμμάτων', 'Text size');
		case 'night':
			return localize('Νυχτερινή λειτουργία', 'Night mode');
		case 'display':
			return localize('Οθόνη', 'Display');
		case 'sleep':
			return variant === 'ios'
				? localize('Αυτόματο κλείδωμα', 'Auto-Lock')
				: localize('Χρόνος μέχρι να σβήσει', 'Screen timeout');
		case 'sound':
			return localize('Ήχος και δόνηση', 'Sound & vibration');
		case 'ringtone':
			return localize('Ήχος κλήσης', 'Ringtone');
		case 'notifications':
			return localize('Ειδοποιήσεις', 'Notifications');
		case 'find':
			return localize('Εύρεση συσκευής', 'Find device');
		case 'security':
			return localize('Ασφάλεια και απόρρητο', 'Security & privacy');
		case 'location':
			return localize('Τοποθεσία', 'Location');
		case 'emergency':
			return variant === 'ios'
				? localize('SOS έκτακτης ανάγκης', 'Emergency SOS')
				: localize('Έκτακτη ανάγκη', 'Safety & emergency');
		case 'accessibility':
			return localize('Προσβασιμότητα', 'Accessibility');
		case 'reader':
			return variant === 'ios' ? 'VoiceOver' : 'TalkBack';
		case 'easy':
			return variant === 'xiaomi'
				? localize('Απλή λειτουργία', 'Lite mode')
				: localize('Εύκολη λειτουργία', 'Easy mode');
		case 'battery':
			return localize('Μπαταρία', 'Battery');
		case 'storage':
			return localize('Αποθηκευτικός χώρος', 'Storage');
		case 'account':
			return by(
				localize('Λογαριασμός Apple', 'Apple Account'),
				localize('Λογαριασμός Samsung', 'Samsung Account'),
				localize('Λογαριασμοί και αντίγραφα', 'Accounts & backup'),
				localize('Λογαριασμός Google', 'Google Account')
			);
		case 'general':
			return by(
				localize('Γενικά', 'General'),
				localize('Γενική διαχείριση', 'General management'),
				localize('Πρόσθετες ρυθμίσεις', 'Additional settings'),
				localize('Σύστημα', 'System')
			);
		case 'about':
			return variant === 'ios'
				? localize('Πληροφορίες', 'About')
				: localize('Σχετικά με το τηλέφωνο', 'About phone');
		case 'update':
			return localize('Ενημέρωση λογισμικού', 'Software update');
		case 'reset':
			return localize('Επαναφορά ρυθμίσεων', 'Reset settings');
	}
}

/** The white (or dark) card every group of settings sits on; colours come from the app root. */
export const CARD =
	'mx-[var(--s-gap)] overflow-hidden rounded-[var(--s-radius)] bg-[var(--s-card)] divide-y divide-[var(--s-line)]';
export const FOCUS =
	'focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:outline-none focus-visible:ring-inset';
/** Small explanations: 15px at «Μεσαία». */
export const NOTE = 'phone-text leading-snug text-[var(--s-muted)] [--phone-text-size:15px]';
