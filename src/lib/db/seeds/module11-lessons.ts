import type { NewLesson } from '../schema';

/**
 * Module 11: Βιντεοκλήση (Video Calls)
 */
export const module11Lessons: NewLesson[] = [
	// «Οδηγός»: η βιντεοκλήση βήμα-βήμα, πριν τις ασκήσεις.
	{
		id: 'module11-guide',
		moduleId: 'module11',
		lessonKey: 'guide',
		titleKey: 'module11_guide_title',
		descriptionKey: 'module11_guide_desc',
		difficulty: 'beginner',
		orderIndex: 0,
		lessonType: 'guide',
		config: { guideId: 'module11' },
		enabled: true,
		requiredLessonId: null
	},

	// Lesson 1: What is a Video Call (Quiz)
	{
		id: 'module11-lesson1',
		moduleId: 'module11',
		lessonKey: 'what-is-videocall',
		titleKey: 'module11_lesson1_title',
		descriptionKey: 'module11_lesson1_desc',
		difficulty: 'beginner',
		orderIndex: 1,
		lessonType: 'quiz',
		config: {
			question: 'quiz_what_is_videocall_question',
			explanation: 'quiz_what_is_videocall_explanation',
			options: [
				{ id: 'a', text: 'quiz_what_is_videocall_opt_a', correct: false },
				{ id: 'b', text: 'quiz_what_is_videocall_opt_b', correct: true },
				{ id: 'c', text: 'quiz_what_is_videocall_opt_c', correct: false }
			]
		},
		enabled: true,
		requiredLessonId: null
	},

	// Lesson 2: Open Video Call App
	{
		id: 'module11-lesson2',
		moduleId: 'module11',
		lessonKey: 'open-viber',
		titleKey: 'module11_lesson2_title',
		descriptionKey: 'module11_lesson2_desc',
		difficulty: 'beginner',
		orderIndex: 2,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'open-app',
			targetAppId: 'viber',
			instructions:
				'Ανοίξτε το Viber:\n1. Πατήστε το κουμπί «Έναρξη» (τα τέσσερα μπλε τετράγωνα), κάτω στη γραμμή εργασιών.\n2. Στο μενού που ανοίγει, πατήστε «Viber».'
		},
		enabled: true,
		requiredLessonId: 'module11-lesson1'
	},

	// Lesson 3: Start a Video Call
	{
		id: 'module11-lesson3',
		moduleId: 'module11',
		lessonKey: 'start-call',
		titleKey: 'module11_lesson3_title',
		descriptionKey: 'module11_lesson3_desc',
		difficulty: 'beginner',
		orderIndex: 3,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'start-videocall',
			initialApps: ['viber'],
			instructions:
				'Η συνομιλία με την Ελένη είναι ανοιχτή. Πατήστε την κάμερα δίπλα στο όνομά της για να ξεκινήσει η βιντεοκλήση.'
		},
		enabled: true,
		requiredLessonId: 'module11-lesson2'
	},

	// Lesson 4: Mute/Unmute
	{
		id: 'module11-lesson4',
		moduleId: 'module11',
		lessonKey: 'mute-unmute',
		titleKey: 'module11_lesson4_title',
		descriptionKey: 'module11_lesson4_desc',
		difficulty: 'beginner',
		orderIndex: 4,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'mute-call',
			initialApps: ['viber'],
			instructions:
				'Πατήστε την κάμερα δίπλα στο όνομα. Όταν ανοίξει η βιντεοκλήση, πατήστε το μικρόφωνο για σίγαση.'
		},
		enabled: true,
		requiredLessonId: 'module11-lesson3'
	},

	// Lesson 5: End Call
	{
		id: 'module11-lesson5',
		moduleId: 'module11',
		lessonKey: 'end-call',
		titleKey: 'module11_lesson5_title',
		descriptionKey: 'module11_lesson5_desc',
		difficulty: 'beginner',
		orderIndex: 5,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'end-call',
			initialApps: ['viber'],
			instructions:
				'Πατήστε την κάμερα δίπλα στο όνομα. Για να κλείσετε τη βιντεοκλήση, πατήστε το κόκκινο ακουστικό.'
		},
		enabled: true,
		requiredLessonId: 'module11-lesson4'
	},

	// Lesson 6: Best Practices & Tips (Quiz)
	{
		id: 'module11-lesson6',
		moduleId: 'module11',
		lessonKey: 'videocall-tips',
		titleKey: 'module11_lesson6_title',
		descriptionKey: 'module11_lesson6_desc',
		difficulty: 'beginner',
		orderIndex: 6,
		lessonType: 'quiz',
		config: {
			question: 'quiz_videocall_tips_question',
			explanation: 'quiz_videocall_tips_explanation',
			options: [
				{ id: 'a', text: 'quiz_videocall_tips_opt_a', correct: false },
				{ id: 'b', text: 'quiz_videocall_tips_opt_b', correct: false },
				{ id: 'c', text: 'quiz_videocall_tips_opt_c', correct: true }
			]
		},
		enabled: true,
		requiredLessonId: 'module11-lesson5'
	},

	// Lesson 7: join a scheduled meeting from an emailed invitation (eapsi001-c3-s3..s5)
	{
		id: 'module11-lesson7',
		moduleId: 'module11',
		lessonKey: 'join-meeting',
		titleKey: 'module11_lesson7_title',
		descriptionKey: 'module11_lesson7_desc',
		difficulty: 'intermediate',
		orderIndex: 7,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'join-meeting',
			initialApps: ['meeting', 'email'],
			meetingCode: '845 220 193',
			emails: [
				{
					id: 'invite',
					sender: 'ΚΑΠΗ Δήμου <kapi@example.gr>',
					subject: 'Πρόσκληση: Διαδικτυακή ομιλία για την υγεία, Πέμπτη 11:00',
					body: 'Καλησπέρα σας! Την Πέμπτη στις 11:00 θα γίνει διαδικτυακή ομιλία με τη γιατρό του ΚΑΠΗ. Για να μπείτε, ανοίξτε την εφαρμογή βιντεοσύσκεψης και γράψτε τον κωδικό σύσκεψης: 845 220 193. Μπείτε λίγα λεπτά νωρίτερα.',
					date: '09:15',
					isRead: false,
					isPhishing: false
				}
			],
			instructions:
				'Σας ήρθε πρόσκληση για διαδικτυακή ομιλία. Ανοίξτε το email από το ΚΑΠΗ, βρείτε τον κωδικό σύσκεψης, γράψτε τον στο παράθυρο «Βιντεοσύσκεψη» και πατήστε «Συμμετοχή».'
		},
		enabled: true,
		requiredLessonId: 'module11-lesson6'
	}
];
