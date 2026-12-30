import type { PageLoad } from './$types';
import { listEnabledLessonsForModule } from '$lib/content/catalog';
import { getLocale } from '$lib/paraglide/runtime';

export interface ScamCard {
	id: string;
	channel: 'email' | 'sms' | 'viber' | 'phone';
	from: string;
	fromAddress?: string;
	subject?: string;
	body: string;
	link?: string;
	isScam: boolean;
	redFlags: string[];
	explanation: string;
	takeaway?: string;
}

export interface ScamExercise {
	id: string;
	lessonType: string;
	config: { instructions?: string; cards: ScamCard[] };
}

/**
 * Public "Απάτη ή Όχι;" practice page.
 *
 * Serves the `scam-spotter` exercises straight from the seed data — no account,
 * no login, no progress tracking. In English only the translated ones.
 */
export const load: PageLoad = async () => {
	const exercises: ScamExercise[] = listEnabledLessonsForModule('module10', getLocale())
		.filter((lesson) => lesson.lessonType === 'scam-spotter')
		.map((lesson) => ({
			id: lesson.id,
			lessonType: lesson.lessonType,
			config: lesson.config as ScamExercise['config']
		}));

	return { exercises, untranslated: exercises.length === 0 };
};
