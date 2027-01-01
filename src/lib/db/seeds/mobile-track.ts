import type { NewLesson } from '../schema';
// Relative import (όχι $lib): τα seeds τρέχουν και από bun scripts (upsert)
// εκτός Vite, όπου το alias δεν είναι εγγυημένο.
import { parseMobileSimConfig, type MobileSimApp } from '../../lessons/mobileSim';

/**
 * Shared builder for the Android/iPhone tracks (CURRICULUM_PLAN B4).
 *
 * Both tracks teach the same everyday skills (research: κλήσεις → επαφές →
 * μηνύματα → Viber → ρυθμίσεις → Wi-Fi), so the lessons are generated from one
 * definition with variant-specific chrome/apps. IDs and i18n keys follow the
 * existing per-module conventions and are IMMUTABLE once shipped.
 */

export type MobileVariant = 'android' | 'samsung' | 'xiaomi' | 'ios';

const MODULE_ID: Record<MobileVariant, string> = {
	android: 'android',
	samsung: 'android',
	xiaomi: 'android',
	ios: 'iphone'
};

/** Full home screen per variant — every app has a kind so the phone feels alive. */
function homeApps(variant: MobileVariant): MobileSimApp[] {
	return [
		{ id: 'phone', label: 'Τηλέφωνο', icon: '📞', kind: 'phone', color: 'bg-green-100' },
		{ id: 'messages', label: 'Μηνύματα', icon: '💬', kind: 'messages', color: 'bg-blue-100' },
		variant === 'ios'
			? {
					id: 'facetime',
					label: 'FaceTime',
					icon: '📹',
					kind: 'placeholder',
					color: 'bg-emerald-100'
				}
			: { id: 'viber', label: 'Viber', icon: '💜', kind: 'viber', color: 'bg-purple-100' },
		...(variant === 'ios'
			? [
					{
						id: 'viber',
						label: 'Viber',
						icon: '💜',
						kind: 'viber',
						color: 'bg-purple-100'
					} as MobileSimApp
				]
			: []),
		{ id: 'camera', label: 'Κάμερα', icon: '📷', kind: 'camera', color: 'bg-slate-100' },
		{ id: 'photos', label: 'Φωτογραφίες', icon: '🖼️', kind: 'placeholder', color: 'bg-amber-100' },
		variant === 'ios'
			? { id: 'store', label: 'App Store', icon: '🛍️', kind: 'store', color: 'bg-sky-100' }
			: { id: 'store', label: 'Play Store', icon: '🛍️', kind: 'store', color: 'bg-green-100' },
		{
			id: 'assistant',
			label: variant === 'ios' ? 'Siri' : 'Google Assistant',
			icon: '✨',
			kind: 'assistant',
			color: 'bg-indigo-100'
		},
		variant === 'ios'
			? { id: 'browser', label: 'Safari', icon: '🧭', kind: 'browser', color: 'bg-blue-100' }
			: { id: 'browser', label: 'Chrome', icon: '🌐', kind: 'browser', color: 'bg-blue-100' },
		{ id: 'settings', label: 'Ρυθμίσεις', icon: '⚙️', kind: 'settings', color: 'bg-slate-200' }
	];
}

const DOCK = ['phone', 'messages', 'camera'];

const CONTACTS = [
	{ id: 'eleni', name: 'Ελένη (κόρη)', number: '697 111 2233' },
	{ id: 'giorgos', name: 'Γιώργος (γιος)', number: '694 555 6677' },
	{ id: 'katerina', name: 'Κατερίνα (γειτόνισσα)', number: '210 765 4321' }
];

const CONVERSATIONS = [
	{
		id: 'eleni',
		name: 'Ελένη (κόρη)',
		messages: [{ from: 'them' as const, text: 'Καλημέρα! Τι κάνεις;' }]
	},
	{
		id: 'giorgos',
		name: 'Γιώργος (γιος)',
		messages: [{ from: 'them' as const, text: 'Θα περάσω το απόγευμα.' }]
	}
];

const FAMILY_CHATS = [
	{
		id: 'family',
		name: 'Οικογένεια 👨‍👩‍👧 (ομάδα)',
		messages: [
			{ from: 'them' as const, text: 'Ελένη: Κυριακή στις 2 στο σπίτι μας!' },
			{ from: 'them' as const, text: 'Γιώργος: Εγώ φέρνω το κρασί 🍷' }
		]
	},
	...CONVERSATIONS
];

const WIFI_NETWORKS = ['SPITI-WIFI', 'COSMOTE-4G-1234', 'CAFE-KENTRO'];

/**
 * The whole phone for the Android-family and iPhone guides: every app, contact,
 * conversation and network. The guide embeds the phone, so the goal only
 * satisfies the config parser and never scores anything.
 */
export function mobileGuideConfig(variant: MobileVariant) {
	return {
		goal: 'mobile-dial-number',
		variant,
		prompt: 'Εξερεύνησε το κινητό.',
		targetAppId: 'phone',
		apps: homeApps(variant),
		dockAppIds: DOCK,
		contacts: CONTACTS,
		conversations: [...CONVERSATIONS, FAMILY_CHATS[0]],
		wifiNetworks: WIFI_NETWORKS
	};
}

/**
 * Goal-driven lessons 2..22 for one variant. Lesson 1 (mobile-tap) stays
 * hand-written in each track file — it predates the builder and its shape
 * must not change (data policy: shipped lessons are immutable).
 */
export function buildMobileTrackLessons(variant: MobileVariant): NewLesson[] {
	const mod = MODULE_ID[variant];
	const apps = homeApps(variant);
	// Samsung and Xiaomi keep their keys and buttons elsewhere than stock Android.
	const isBrandSkin = variant === 'samsung' || variant === 'xiaomi';

	const defs = [
		{
			n: 2,
			lessonKey: 'call-number',
			config: {
				goal: 'mobile-dial-number',
				prompt: 'Άνοιξε το Τηλέφωνο και κάλεσε το 210 1234567.',
				targetAppId: 'phone',
				targetNumber: '2101234567',
				successMessage: 'Μπράβο! Έκανες την πρώτη σου κλήση.',
				hint: 'Πάτησε πρώτα το πράσινο εικονίδιο «Τηλέφωνο» και μετά τα ψηφία ένα-ένα.'
			}
		},
		{
			n: 3,
			lessonKey: 'call-contact',
			config: {
				goal: 'mobile-call-contact',
				prompt: 'Βρες την «Ελένη (κόρη)» στις Επαφές και κάλεσέ την.',
				targetAppId: 'phone',
				targetContactId: 'eleni',
				contacts: CONTACTS,
				successMessage: 'Μπράβο! Κάλεσες την Ελένη από τις Επαφές.',
				hint: 'Άνοιξε το «Τηλέφωνο» και πάτησε την καρτέλα «Επαφές».'
			}
		},
		{
			n: 4,
			lessonKey: 'send-sms',
			config: {
				goal: 'mobile-send-sms',
				prompt: 'Στείλε μήνυμα (SMS) στην «Ελένη (κόρη)».',
				targetAppId: 'messages',
				targetConversationId: 'eleni',
				conversations: CONVERSATIONS,
				successMessage: 'Μπράβο! Το μήνυμα στάλθηκε.',
				hint: 'Άνοιξε τα «Μηνύματα», διάλεξε την Ελένη, γράψε και πάτησε το κουμπί αποστολής.'
			}
		},
		{
			n: 5,
			lessonKey: 'send-viber',
			config: {
				goal: 'mobile-send-chat',
				prompt: 'Στείλε μήνυμα στην «Ελένη (κόρη)» μέσα από το Viber.',
				targetAppId: 'viber',
				targetConversationId: 'eleni',
				conversations: CONVERSATIONS,
				successMessage: 'Μπράβο! Έστειλες μήνυμα στο Viber.',
				hint: 'Το Viber έχει μωβ χρώμα. Λειτουργεί όπως τα Μηνύματα.'
			}
		},
		{
			n: 6,
			lessonKey: 'font-size',
			config: {
				goal: 'mobile-change-font-size',
				prompt: 'Κάνε τα γράμματα του κινητού Μεγάλα από τις Ρυθμίσεις.',
				targetAppId: 'settings',
				targetSize: 'large',
				successMessage: 'Μπράβο! Τώρα τα γράμματα φαίνονται καλύτερα.',
				hint: 'Ρυθμίσεις → Μέγεθος γραμμάτων → Μεγάλα.'
			}
		},
		{
			n: 7,
			lessonKey: 'connect-wifi',
			config: {
				goal: 'mobile-connect-wifi',
				prompt: 'Σύνδεσε το κινητό στο δίκτυο «SPITI-WIFI».',
				targetAppId: 'settings',
				targetSsid: 'SPITI-WIFI',
				wifiNetworks: WIFI_NETWORKS,
				successMessage: 'Μπράβο! Συνδέθηκες στο Wi-Fi του σπιτιού.',
				hint: 'Ρυθμίσεις → Wi-Fi → πάτησε το όνομα του δικτύου σου.'
			}
		},
		// «Καθημερινή χρήση» — πρώτο intermediate μάθημα (wave 3, digital tips).
		{
			n: 8,
			difficulty: 'intermediate' as const,
			lessonKey: 'videocall-viber',
			config: {
				goal: 'mobile-start-videocall',
				prompt: 'Κάνε βιντεοκλήση στην «Ελένη (κόρη)» μέσα από το Viber.',
				targetAppId: 'viber',
				targetConversationId: 'eleni',
				conversations: CONVERSATIONS,
				successMessage: 'Μπράβο! Η βιντεοκλήση ξεκίνησε, βλέπεις και ακούς την Ελένη.',
				hint: 'Άνοιξε τη συνομιλία με την Ελένη και πάτησε το εικονίδιο της κάμερας πάνω δεξιά.'
			}
		},
		{
			n: 9,
			difficulty: 'intermediate' as const,
			lessonKey: 'screenshot',
			config: {
				goal: 'mobile-screenshot',
				prompt:
					variant === 'ios'
						? 'Τράβηξε στιγμιότυπο οθόνης: πάτησε μαζί το Πλαϊνό κουμπί και το «Ένταση πάνω».'
						: 'Τράβηξε στιγμιότυπο οθόνης: πάτησε μαζί το Κουμπί λειτουργίας και το «Ένταση κάτω».',
				successMessage: 'Μπράβο! Τράβηξες στιγμιότυπο της οθόνης.',
				hint:
					variant === 'ios'
						? 'Στο iPhone: Πλαϊνό κουμπί (δεξιά) + Ένταση πάνω (αριστερά), ταυτόχρονα.'
						: isBrandSkin
							? 'Και τα δύο κουμπιά είναι στη δεξιά πλευρά: Ένταση κάτω και, πιο χαμηλά, Κουμπί λειτουργίας. Πάτησέ τα ταυτόχρονα.'
							: 'Στο Android: Κουμπί λειτουργίας (δεξιά) + Ένταση κάτω (αριστερά), ταυτόχρονα.'
			}
		},
		{
			n: 10,
			difficulty: 'intermediate' as const,
			lessonKey: 'force-close',
			config: {
				goal: 'mobile-force-close',
				prompt: 'Η «Κάμερα» κόλλησε. Άνοιξε τις πρόσφατες εφαρμογές και κλείσ’ την.',
				targetAppId: 'camera',
				recentAppIds: ['messages', 'camera', 'settings'],
				successMessage: 'Μπράβο! Έκλεισες την εφαρμογή που κόλλησε.',
				hint:
					variant === 'ios'
						? 'Σάρωσε προς τα πάνω από το κάτω μέρος της οθόνης· βρες την «Κάμερα» και σύρε την κάρτα της προς τα πάνω για να κλείσει.'
						: `Πάτησε το κουμπί «Πρόσφατες εφαρμογές» (κάτω ${isBrandSkin ? 'αριστερά' : 'δεξιά'})· βρες την «Κάμερα» και πάτησε «Κλείσιμο» ή σύρε την προς τα πάνω.`
			}
		},
		{
			n: 11,
			difficulty: 'intermediate' as const,
			lessonKey: 'scan-qr',
			config: {
				goal: 'mobile-scan-qr',
				prompt:
					'Σκάναρε τον κωδικό QR με την Κάμερα και άνοιξε τον σύνδεσμο, αφού βεβαιωθείς ότι είναι το επίσημο gov.gr.',
				targetAppId: 'camera',
				qrUrl: 'https://www.gov.gr/el/categories/polites-kai-kathemerinoteta',
				targetHost: 'gov.gr',
				successMessage: 'Μπράβο! Έλεγξες τη διεύθυνση και άνοιξες τον επίσημο σύνδεσμο.',
				hint: 'Άνοιξε την «Κάμερα», πάτησε «Σάρωση» και διάβασε τη διεύθυνση: πρέπει να λέει gov.gr.'
			}
		},
		{
			n: 12,
			difficulty: 'advanced' as const,
			lessonKey: 'night-mode',
			config: {
				goal: 'mobile-night-mode',
				prompt:
					'Άνοιξε τη «Νυχτερινή λειτουργία» από τις Ρυθμίσεις για να ξεκουράζονται τα μάτια σου το βράδυ.',
				targetAppId: 'settings',
				successMessage: 'Μπράβο! Άνοιξες τη νυχτερινή λειτουργία.',
				hint: 'Ρυθμίσεις → Νυχτερινή λειτουργία → πάτησε τον διακόπτη ώστε να γίνει πράσινος.'
			}
		},
		{
			n: 13,
			difficulty: 'advanced' as const,
			lessonKey: 'find-device',
			config: {
				goal: 'mobile-find-device',
				prompt:
					'Ενεργοποίησε την «Εύρεση συσκευής» από τις Ρυθμίσεις, για να βρίσκεις το κινητό αν χαθεί.',
				targetAppId: 'settings',
				successMessage: 'Μπράβο! Τώρα μπορείς να εντοπίσεις το κινητό αν χαθεί.',
				hint: 'Ρυθμίσεις → Εύρεση συσκευής → πάτησε τον διακόπτη ώστε να γίνει πράσινος.'
			}
		},
		{
			n: 14,
			difficulty: 'advanced' as const,
			lessonKey: 'update-app',
			config: {
				goal: 'mobile-update-app',
				prompt: `Ενημέρωσε το «Viber» από το ${variant === 'ios' ? 'App Store' : 'Play Store'} (το επίσημο κατάστημα).`,
				targetAppId: 'store',
				storeName: variant === 'ios' ? 'App Store' : 'Play Store',
				targetUpdateId: 'viber',
				storeItems: [
					{ id: 'viber', label: 'Viber', icon: '💜', hasUpdate: true },
					{ id: 'maps', label: 'Χάρτες', icon: '🗺️', hasUpdate: true },
					{ id: 'weather', label: 'Καιρός', icon: '⛅' }
				],
				successMessage: 'Μπράβο! Ενημέρωσες το Viber από το επίσημο κατάστημα.',
				hint: 'Άνοιξε το κατάστημα, βρες το «Viber» και πάτησε «Ενημέρωση».'
			}
		},
		{
			n: 15,
			difficulty: 'advanced' as const,
			lessonKey: 'assistant-alarm',
			config: {
				goal: 'mobile-assistant-task',
				prompt:
					variant === 'ios'
						? 'Ανοίξτε τη Siri στην άσκηση. Ζητήστε ξυπνητήρι για τις 7 το πρωί.'
						: 'Ανοίξτε το Google Assistant στην άσκηση. Ζητήστε ξυπνητήρι για τις 7 το πρωί.',
				targetAppId: 'assistant',
				intent: 'alarm',
				phrases: [
					{ id: 'vague', text: 'Ξυπνητήρι' },
					{ id: 'clear', text: 'Βάλε ξυπνητήρι για τις 7 το πρωί', correct: true },
					{ id: 'off', text: 'Πρέπει να ξυπνήσω νωρίς αύριο' }
				],
				successMessage: 'Μπράβο! Έδωσες μια ξεκάθαρη εντολή στον βοηθό.',
				hint: 'Ο βοηθός καταλαβαίνει καλύτερα όταν του λέτε τι και πότε: «Βάλε ξυπνητήρι για τις 7».'
			}
		},
		{
			n: 16,
			difficulty: 'advanced' as const,
			lessonKey: 'assistant-reminder',
			config: {
				goal: 'mobile-assistant-task',
				prompt:
					variant === 'ios'
						? 'Ανοίξτε τη Siri και ζητήστε υπενθύμιση για τις 9 το βράδυ.'
						: 'Ανοίξτε το Google Assistant και ζητήστε υπενθύμιση για τις 9 το βράδυ.',
				targetAppId: 'assistant',
				intent: 'reminder',
				phrases: [
					{ id: 'clear', text: 'Θύμισέ μου να πάρω το χάπι μου στις 9 το βράδυ', correct: true },
					{ id: 'vague', text: 'Χάπι' },
					{ id: 'off', text: 'Ξεχνάω συνέχεια τα φάρμακά μου' }
				],
				successMessage: 'Μπράβο! Ζήτησες με σαφήνεια υπενθύμιση.',
				hint: 'Πείτε τι να σας θυμίσει και πότε: «Θύμισέ μου να πάρω το χάπι στις 9».'
			}
		},
		{
			n: 17,
			difficulty: 'advanced' as const,
			lessonKey: 'assistant-ask',
			config: {
				goal: 'mobile-assistant-task',
				prompt:
					variant === 'ios'
						? 'Ρωτήστε τη Siri ποια φαρμακεία είναι ανοιχτά τώρα.'
						: 'Ρωτήστε το Google Assistant ποια φαρμακεία είναι ανοιχτά τώρα.',
				targetAppId: 'assistant',
				intent: 'ask',
				phrases: [
					{ id: 'vague', text: 'Φαρμακείο' },
					{ id: 'off', text: 'Δεν νιώθω καλά' },
					{ id: 'clear', text: 'Ποια φαρμακεία είναι ανοιχτά κοντά μου τώρα;', correct: true }
				],
				successMessage: 'Μπράβο! Έκανες μια καθαρή, συγκεκριμένη ερώτηση.',
				hint: 'Μια καλή ερώτηση λέει τι ψάχνετε και πού ή πότε: «ανοιχτά φαρμακεία κοντά μου τώρα».'
			}
		},
		{
			n: 18,
			difficulty: 'advanced' as const,
			lessonKey: 'scam-sms',
			config: {
				goal: 'mobile-spot-scam-sms',
				prompt:
					'Άνοιξε τα Μηνύματα, διάβασε το SMS από άγνωστο αριθμό και κρίνε: ασφαλές ή ύποπτο;',
				targetAppId: 'messages',
				targetConversationId: 'unknown',
				smsIsScam: true,
				conversations: [
					{
						id: 'unknown',
						name: 'Άγνωστος αριθμός',
						messages: [
							{
								from: 'them' as const,
								text: 'ΕΛΤΑ: Το δέμα σας εκκρεμεί. Πληρώστε 1,99€ τελωνείου εδώ: http://elta-parcel.info/pay'
							}
						]
					}
				],
				successMessage: 'Μπράβο! Το αναγνώρισες ως ύποπτο. Μην πατήσεις τον σύνδεσμο.',
				hint: 'Άγνωστος αριθμός, βιασύνη για πληρωμή και περίεργη διεύθυνση = σημάδια απάτης.'
			}
		},
		{
			n: 19,
			difficulty: 'advanced' as const,
			lessonKey: 'two-factor',
			config: {
				goal: 'mobile-enter-2fa',
				prompt:
					'Συνδέσου με ασφάλεια: διάβασε τον κωδικό μιας χρήσης από το SMS και γράψ’ τον στη σελίδα.',
				targetAppId: 'browser',
				loginUrl: 'https://www.mybank.gr/login',
				twofaCode: '482913',
				serviceName: 'MyBank',
				successMessage: 'Μπράβο! Χρησιμοποίησες σωστά τον κωδικό μιας χρήσης.',
				hint: 'Πάτησε «Άνοιξε το SMS», δες τα 6 ψηφία και γράψ’ τα. Μην τα πεις ποτέ σε άλλον.'
			}
		},
		// «Περισσότερα για κάθε μέρα» — σενάρια από τη θεωρία (docs/theory-exercise-mapping.md).
		{
			n: 20,
			difficulty: 'intermediate' as const,
			lessonKey: 'viber-group',
			config: {
				goal: 'mobile-send-chat',
				prompt:
					'Την Κυριακή τρώτε όλοι μαζί. Γράψε στην ομάδα «Οικογένεια» του Viber ότι θα φέρεις το γλυκό — ένα μήνυμα, να το δουν όλοι.',
				targetAppId: 'viber',
				targetConversationId: 'family',
				conversations: FAMILY_CHATS,
				successMessage: 'Μπράβο! Το μήνυμα πήγε σε όλη την ομάδα με μία αποστολή.',
				hint: 'Στο Viber, η ομάδα φαίνεται σαν μια συνομιλία με το όνομά της. Πάτησε «Οικογένεια», όχι την Ελένη ή τον Γιώργο.'
			}
		},
		{
			n: 21,
			difficulty: 'intermediate' as const,
			lessonKey: 'install-app',
			config: {
				goal: 'mobile-install-app',
				prompt: `Ο εγγονός σας είπε να βάλετε στο κινητό το «Gov.gr Wallet», για την ψηφιακή ταυτότητα. Βρείτε το στο ${variant === 'ios' ? 'App Store' : 'Play Store'} και εγκαταστήστε το επίσημο.`,
				targetAppId: 'store',
				storeName: variant === 'ios' ? 'App Store' : 'Play Store',
				targetInstallId: 'govwallet',
				storeItems: [
					{ id: 'viber', label: 'Viber', icon: '💜' },
					{ id: 'weather', label: 'Καιρός', icon: '⛅' },
					{
						id: 'fake-wallet',
						label: 'Wallet Ταυτότητα 2024',
						icon: '💳',
						installed: false,
						developer: 'QuickApps Ltd'
					},
					{
						id: 'govwallet',
						label: 'Gov.gr Wallet',
						icon: '🪪',
						installed: false,
						developer: 'Ελληνική Δημοκρατία'
					}
				],
				successMessage:
					'Μπράβο! Εγκατέστησες την επίσημη εφαρμογή — φτιαγμένη από την Ελληνική Δημοκρατία.',
				hint: 'Γράψε «wallet» στην αναζήτηση του καταστήματος. Διάλεξε αυτή που από κάτω γράφει «Ελληνική Δημοκρατία».'
			}
		},
		{
			n: 22,
			lessonKey: 'quick-torch',
			config: {
				goal: 'mobile-quick-toggle',
				prompt:
					variant === 'ios'
						? 'Κόπηκε το ρεύμα και ψάχνετε την κλειδαριά. Σύρετε το δάχτυλο από την πάνω δεξιά γωνία της οθόνης προς τα κάτω (Κέντρο Ελέγχου) και ανάψτε τον «Φακό».'
						: 'Κόπηκε το ρεύμα και ψάχνετε την κλειδαριά. Σύρετε το δάχτυλο από την πάνω άκρη της οθόνης προς τα κάτω (ή πατήστε τη γραμμή με την ώρα) και ανάψτε τον «Φακό».',
				targetTile: 'torch',
				successMessage:
					'Μπράβο! Ο φακός άναψε. Από εκεί ανοίγετε γρήγορα και το Wi-Fi ή το Bluetooth.',
				hint:
					variant === 'ios'
						? 'Το Κέντρο Ελέγχου ανοίγει συρώντας από την πάνω δεξιά γωνία. Ο φακός έχει εικονίδιο 🔦.'
						: 'Η γραμμή με την ώρα και την μπαταρία, πάνω-πάνω, ανοίγει τις γρήγορες ρυθμίσεις. Ο φακός έχει εικονίδιο 🔦.'
			}
		}
	];

	return defs.map(({ n, lessonKey, config, difficulty }, i) => {
		const full = parseMobileSimConfig({
			...config,
			variant,
			apps,
			dockAppIds: DOCK
		});
		return {
			id: `${mod}-${lessonKey}`,
			moduleId: mod,
			lessonKey,
			titleKey: `${mod}_lesson${n}_title`,
			descriptionKey: `${mod}_lesson${n}_desc`,
			difficulty: difficulty ?? ('beginner' as const),
			orderIndex: n,
			lessonType: 'mobile-sim',
			config: full,
			enabled: true,
			// Chain: lesson 2 requires the track's lesson 1 (mobile-tap), then 3→2 κ.ο.κ.
			requiredLessonId:
				i === 0
					? mod === 'android'
						? 'android-open-viber'
						: 'iphone-open-facetime'
					: `${mod}-${defs[i - 1].lessonKey}`
		};
	});
}

/** A separate inbox exercise. It does not depend on the 22-step phone track. */
export function mobileMailLesson(variant: 'android' | 'ios'): NewLesson {
	const mod = MODULE_ID[variant];
	return {
		id: `${mod}-mail-reply`,
		moduleId: mod,
		lessonKey: 'mail-reply',
		titleKey: `${mod}_lesson23_title`,
		descriptionKey: `${mod}_lesson23_desc`,
		difficulty: 'beginner',
		orderIndex: 23,
		lessonType: 'mail-practice',
		config: {
			variant,
			prompt: 'Βρείτε το μήνυμα της Ελένης για τις φωτογραφίες και απαντήστε της.'
		},
		enabled: true,
		requiredLessonId: null
	};
}

/** Share only a bundled example. The family group already exists in lesson 20. */
export function mobilePhotoLesson(variant: 'android' | 'ios'): NewLesson {
	const mod = MODULE_ID[variant];
	return {
		id: `${mod}-viber-photo`,
		moduleId: mod,
		lessonKey: 'viber-photo',
		titleKey: `${mod}_lesson24_title`,
		descriptionKey: `${mod}_lesson24_desc`,
		difficulty: 'beginner',
		orderIndex: 24,
		lessonType: 'mobile-sim',
		config: parseMobileSimConfig({
			goal: 'mobile-send-chat',
			variant,
			apps: homeApps(variant),
			dockAppIds: DOCK,
			prompt: 'Στείλτε στην ομάδα «Οικογένεια» του Viber τη φωτογραφία με το ιστιοφόρο.',
			targetAppId: 'viber',
			targetConversationId: 'family',
			targetPhotoId: 'sea',
			conversations: FAMILY_CHATS,
			successMessage:
				'Σωστά! Στην ομάδα βλέπουν τη φωτογραφία όλα τα μέλη. Εδώ δεν στάλθηκε τίποτα.',
			hint: 'Ανοίξτε την ομάδα «Οικογένεια». Πατήστε την εικόνα δίπλα στο μήνυμα. Ελέγξτε την ομάδα και τη φωτογραφία πριν πατήσετε «Αποστολή».'
		}),
		enabled: true,
		requiredLessonId: null
	};
}
