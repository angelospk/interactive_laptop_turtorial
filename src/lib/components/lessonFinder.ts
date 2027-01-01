import { getModuleDevices, type ModuleDevice } from '$lib/config/moduleOrganization';
import type { LessonMeta } from '$lib/content/catalog';
import { computerLessonNumber } from '$lib/lessons/phoneLearning';

function normalize(text: string) {
	return text
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/ς/g, 'σ')
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim()
		.replace(/\b(wi fi|e mail|chat gpt)\b/g, (word) => word.replace(' ', ''));
}

function keywords({ lessonKey: key, moduleId }: LessonMeta) {
	const words = [key];
	if (key.includes('viber')) words.push('βάιμπερ βαιμπερ βιμπερ');
	if (key === 'viber-photo')
		words.push(
			'φωτογραφία φωτογραφίες φωτο φωτογραφιας στείλω στέλνω βάλω ομάδα γκρουπ οικογένεια εικόνα send photo picture family group'
		);
	if (key === 'viber-group') words.push('ομάδα οικογένεια γκρουπ group family');
	if (key === 'send-viber' || key === 'viber-group')
		words.push('στείλω στέλνω μήνυμα μηνύματα γράψω');
	if (moduleId === 'module6' || key.includes('email') || key === 'mail-reply')
		words.push('email mail gmail μέιλ μαιλ ιμειλ ιμαιλ ηλεκτρονικό ταχυδρομείο αλληλογραφία');
	if (key.includes('reply')) words.push('απαντώ απαντήσω απάντηση reply');
	if (key === 'compose-email') words.push('γράφω γράψω στείλω στέλνω αποστολή send');
	if (
		key.includes('settings') ||
		[
			'font-size',
			'text-size',
			'pointer-size',
			'night-mode',
			'larger-text',
			'connect-wifi',
			'bluetooth-connect'
		].includes(key)
	)
		words.push('ρυθμίσεις ρύθμιση settings');
	if (key === 'connect-wifi') words.push('wifi γουάι φάι γουαιφαι ασύρματο δίκτυο σύνδεση');
	if (moduleId === 'module13' || key.startsWith('assistant-'))
		words.push('AI τεχνητή νοημοσύνη βοηθός βοηθοί βοηθό assistants');
	if (key === 'how-to-ask' || key === 'chatgpt-email') words.push('chatgpt τσατ τζιπιτι');
	if (key === 'gemini-plan') words.push('gemini τζεμινι');
	if (key === 'chatgpt-email' || key === 'gemini-plan')
		words.push('φωνή μικρόφωνο υπαγόρευση μιλάω διορθώνω ώρα');
	if (key.startsWith('assistant-'))
		words.push(moduleId === 'iphone' ? 'siri σίρι' : 'google assistant βοηθός google');
	if (moduleId === 'module10' || key.includes('scam') || key.includes('phishing'))
		words.push('ασφάλεια απάτη απάτες προστασία scams safety phishing');
	if (moduleId === 'module8' || key === 'two-factor')
		words.push('ασφάλεια προστασία safety security');
	return words.join(' ');
}

export function findLessons(
	lessons: LessonMeta[],
	title: (lesson: LessonMeta) => string,
	query: string,
	device: ModuleDevice | null
) {
	if (/^\d{3,4}$/.test(query.trim())) {
		return lessons
			.filter((lesson) => computerLessonNumber(lesson) === query.trim())
			.map((lesson) => ({
				lesson,
				label: title(lesson),
				devices: getModuleDevices(lesson.moduleId),
				score: 1
			}));
	}
	const terms = normalize(query)
		.split(' ')
		.filter(
			(term) =>
				term &&
				![
					'να',
					'σε',
					'στο',
					'στη',
					'στην',
					'στον',
					'στα',
					'το',
					'τα',
					'τον',
					'την',
					'μου',
					'πωσ',
					'θελω'
				].includes(term)
		);
	if (!terms.length) return [];
	return lessons
		.flatMap((lesson) => {
			const label = title(lesson);
			const devices = getModuleDevices(lesson.moduleId);
			const words = normalize([label, keywords(lesson), ...(devices ?? [])].join(' ')).split(' ');
			if (
				!terms.every((term) =>
					words.some((word) => (term === 'ai' ? word === term : word.startsWith(term)))
				)
			)
				return [];
			const priority = !device ? 0 : devices?.includes(device) ? 2 : devices ? 0 : 1;
			const practical = [
				'mail-reply',
				'reply-email',
				'compose-email',
				'chatgpt-email',
				'gemini-plan',
				'scam-spotter-email',
				'scam-sms',
				'display-settings'
			].includes(lesson.lessonKey);
			return [{ lesson, label, devices, score: priority * 2 + Number(practical) }];
		})
		.sort((a, b) => b.score - a.score);
}
