import type { NewLesson } from '../schema';
import { buildMobileTrackLessons, mobileMailLesson, mobilePhotoLesson } from './mobile-track';

/**
 * iPhone track (ROADMAP Φάση 2) — vertical slice, mirrors the Android one but
 * with the iOS chrome (MobileFrame variant 'ios'). Same 'mobile-tap' lessonType.
 */

interface MobileApp {
	id: string;
	label: string;
	icon: string;
}

const homeApps: MobileApp[] = [
	{ id: 'phone', label: 'Τηλέφωνο', icon: '📞' },
	{ id: 'messages', label: 'Μηνύματα', icon: '💬' },
	{ id: 'facetime', label: 'FaceTime', icon: '📹' },
	{ id: 'camera', label: 'Κάμερα', icon: '📷' },
	{ id: 'photos', label: 'Φωτογραφίες', icon: '🌼' },
	{ id: 'settings', label: 'Ρυθμίσεις', icon: '⚙️' }
];

export const iphoneLessons: NewLesson[] = [
	// «Οδηγός»: το iPhone βήμα-βήμα, πριν τις ασκήσεις.
	{
		id: 'iphone-guide',
		moduleId: 'iphone',
		lessonKey: 'guide',
		titleKey: 'iphone_guide_title',
		descriptionKey: 'iphone_guide_desc',
		difficulty: 'beginner',
		orderIndex: 0,
		lessonType: 'guide',
		config: { guideId: 'iphone' },
		enabled: true,
		requiredLessonId: null
	},

	{
		id: 'iphone-open-facetime',
		moduleId: 'iphone',
		lessonKey: 'open-facetime',
		titleKey: 'iphone_lesson1_title',
		descriptionKey: 'iphone_lesson1_desc',
		difficulty: 'beginner',
		orderIndex: 1,
		lessonType: 'mobile-tap',
		config: {
			prompt: 'Πάτησε το εικονίδιο του FaceTime για βιντεοκλήση.',
			apps: homeApps,
			targetAppId: 'facetime',
			successMessage: 'Μπράβο! Άνοιξες το FaceTime.',
			hint: 'Το FaceTime έχει μια πράσινη κάμερα.',
			variant: 'ios'
		},
		enabled: true,
		requiredLessonId: null
	},

	// Lessons 2..7 — goal-driven mobile-sim lessons από τον κοινό builder (B4).
	...buildMobileTrackLessons('ios'),
	mobileMailLesson('ios'),
	mobilePhotoLesson('ios')
];

// Fail fast at import time if a target app is missing from its own list.
for (const lesson of iphoneLessons) {
	const config = lesson.config as { apps?: MobileApp[]; targetAppId?: string };
	// System-control goals (e.g. screenshot) have no targetAppId — skip them.
	if (config.targetAppId && !config.apps?.some((a) => a.id === config.targetAppId)) {
		throw new Error(
			`Seed error in "${lesson.id}": targetAppId "${config.targetAppId}" is not in apps.`
		);
	}
}
