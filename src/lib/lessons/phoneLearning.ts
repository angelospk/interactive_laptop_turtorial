import type { LessonMeta } from '$lib/content/catalog';
import type { ModuleDevice } from '$lib/config/moduleOrganization';
import { localize } from '$lib/i18n/ui';
import { detectDevice } from '$lib/utils/deviceDetect';

export type PhonePlatform = 'android' | 'iphone';
export type LessonSurface = Pick<LessonMeta, 'moduleId' | 'lessonType'>;

// The device used to read the page and the device the learner wants to study
// are independent. A small laptop window alone is never evidence of a phone.
export function phoneInHand(nav: Navigator, touchOnly: boolean, preferred: ModuleDevice | null) {
	const { device } = detectDevice(nav);
	if (device === 'iphone' || device === 'android') return device;
	if (!touchOnly || !nav.maxTouchPoints) return null;
	return preferred === 'iphone' ? 'iphone' : 'android';
}

const computerTypes = new Set([
	'hover',
	'click',
	'double-click',
	'right-click',
	'drag',
	'scroll',
	'typing',
	'keyboard-action',
	'desktop-simulation',
	'browser',
	'mac-simulation',
	'file-explorer',
	'window-management'
]);

export function needsComputer(lesson: LessonSurface) {
	if (lesson.lessonType === 'guide') {
		return !['android', 'iphone', 'health', 'gov'].includes(lesson.moduleId);
	}
	return computerTypes.has(lesson.lessonType);
}

// A public catalogue number. Only stable seed ids are used, never a user's
// progress, the array position, a random token or a name. 00 is the guide.
const namedModules: Record<string, number> = { word: 14, mac: 15, bank: 16 };
const specialNumbers: Record<string, number> = {
	'module2-lesson6b': 61,
	'module2-lesson6c': 62,
	'mac-open-dock': 1,
	'mac-close-window': 2,
	'mac-quit': 3,
	'mac-finder': 4,
	'mac-spotlight': 5,
	'mac-text-size': 6,
	'mac-copy-paste': 7,
	'mac-pointer-size': 8,
	'bank-open-secure': 1,
	'bank-secure-login': 2,
	'bank-transfer': 3
};
export function computerLessonNumber(lesson: LessonSurface & { id: string }): string | null {
	if (!needsComputer(lesson)) return null;
	const prefix =
		namedModules[lesson.moduleId] ?? Number(/^module(\d+)$/.exec(lesson.moduleId)?.[1]);
	const step =
		lesson.lessonType === 'guide'
			? 0
			: (specialNumbers[lesson.id] ?? Number(/-lesson(\d+)$/.exec(lesson.id)?.[1]));
	if (!prefix || !Number.isInteger(step) || step > 99) return null;
	return String(prefix * 100 + step);
}

export const phoneExamples = [
	'send-viber',
	'font-size',
	'mail-reply',
	'scam-sms',
	'viber-photo',
	'assistant-alarm',
	'connect-wifi',
	'quick-torch',
	'videocall-viber'
] as const;

export function phoneLessons(lessons: LessonMeta[], platform: PhonePlatform) {
	return phoneExamples.flatMap((key) => {
		const match = lessons.find((l) => l.moduleId === platform && l.lessonKey === key);
		return match ? [match] : [];
	});
}

export type TouchAction =
	| (typeof phoneExamples)[number]
	| 'force-close'
	| 'install-app'
	| 'update-app';
export function phoneAction(key: string) {
	const labels = {
		'viber-photo': localize(
			'Στέλνω φωτογραφία σε ομάδα στο Viber',
			'Send a photo to a Viber group'
		),
		'send-viber': localize('Στέλνω μήνυμα στο Viber', 'Send a Viber message'),
		'font-size': localize('Μεγαλώνω τα γράμματα', 'Make the text bigger'),
		'mail-reply': localize('Απαντώ σε email', 'Reply to an email'),
		'scam-sms': localize('Ελέγχω ένα ύποπτο SMS', 'Check a suspicious text'),
		'assistant-alarm': localize('Ζητώ ένα ξυπνητήρι', 'Ask for an alarm'),
		'connect-wifi': localize('Συνδέομαι στο Wi-Fi', 'Connect to Wi-Fi'),
		'quick-torch': localize('Ανάβω τον φακό', 'Turn on the torch'),
		'videocall-viber': localize('Κάνω βιντεοκλήση στο Viber', 'Make a Viber video call'),
		'install-app': localize('Δοκιμάζω την εγκατάσταση εφαρμογής', 'Try installing an app'),
		'update-app': localize('Ενημερώνω μια εφαρμογή', 'Update an app'),
		'force-close': localize('Κλείνω μια εφαρμογή που κόλλησε', 'Close an unresponsive app')
	} satisfies Record<TouchAction, string>;
	return labels[key as TouchAction];
}
