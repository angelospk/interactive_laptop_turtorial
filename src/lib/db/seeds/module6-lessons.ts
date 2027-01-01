import type { NewLesson } from '../schema';

/**
 * Module 6: Email & Security
 */
const otherMail = [
	{
		id: 'library-hours',
		sender: 'Βιβλιοθήκη <books@example.gr>',
		subject: 'Ωράριο βιβλιοθήκης',
		body: 'Την Παρασκευή θα είμαστε ανοιχτά μέχρι τις έξι το απόγευμα.',
		date: 'Χθες',
		isRead: true
	},
	{
		id: 'yesterday-walk',
		sender: 'Κατερίνα <katerina@example.gr>',
		subject: 'Βόλτα στο πάρκο',
		body: 'Περάσαμε ωραία την Κυριακή. Να το ξανακάνουμε!',
		date: 'Δευτέρα',
		isRead: true
	},
	{
		id: 'club-programme',
		sender: 'Πολιτιστικός σύλλογος <club@example.gr>',
		subject: 'Μαθήματα ζωγραφικής',
		body: 'Η ομάδα ζωγραφικής συναντιέται κάθε Τετάρτη. Σας περιμένουμε!',
		date: 'Σάββατο',
		isRead: true
	}
];

export const module6Lessons: NewLesson[] = [
	// «Οδηγός»: το email βήμα-βήμα, πριν τις ασκήσεις.
	{
		id: 'module6-guide',
		moduleId: 'module6',
		lessonKey: 'guide',
		titleKey: 'module6_guide_title',
		descriptionKey: 'module6_guide_desc',
		difficulty: 'beginner',
		orderIndex: 0,
		lessonType: 'guide',
		config: { guideId: 'module6' },
		enabled: true,
		requiredLessonId: null
	},

	{
		id: 'module6-lesson1',
		moduleId: 'module6',
		lessonKey: 'open-email',
		titleKey: 'module6_lesson1_title',
		descriptionKey: 'module6_lesson1_desc',
		difficulty: 'beginner',
		orderIndex: 1,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'open-app',
			emails: otherMail,
			targetAppId: 'email',
			fullscreen: true,
			instructions:
				'Ανοίξτε το Email: πατήστε το εικονίδιο με το γράμμα (✉) στη γραμμή εργασιών, κάτω.'
		},
		enabled: true,
		requiredLessonId: null
	},
	{
		id: 'module6-lesson2',
		moduleId: 'module6',
		lessonKey: 'read-email',
		titleKey: 'module6_lesson2_title',
		descriptionKey: 'module6_lesson2_desc',
		difficulty: 'beginner',
		orderIndex: 2,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'read-all-unread',
			fullscreen: true,
			initialApps: ['email'],
			instructions:
				'Κάντε κλικ σε κάθε μη αναγνωσμένο μήνυμα (με έντονη γραμματοσειρά) για να το διαβάσετε.\n\n💡 Τα μη αναγνωσμένα μηνύματα έχουν έντονο τίτλο.',
			emails: [
				{
					id: 'e1',
					sender: 'Γιάννης <giannis@example.gr>',
					subject: 'Καλημέρα!',
					body: 'Τι κάνεις; Πάμε για καφέ;',
					date: '10:00',
					isRead: false,
					isPhishing: false
				},
				{
					id: 'e2',
					sender: 'Μαρία <maria@example.gr>',
					subject: 'Συνάντηση αύριο',
					body: 'Θες να βρεθούμε αύριο στις 5;',
					date: '09:30',
					isRead: false,
					isPhishing: false
				},
				...otherMail
			]
		},
		enabled: true,
		requiredLessonId: 'module6-lesson1'
	},
	// Lesson 3: Reply to Email
	{
		id: 'module6-lesson3',
		moduleId: 'module6',
		lessonKey: 'reply-email',
		titleKey: 'module6_lesson3_title',
		descriptionKey: 'module6_lesson3_desc',
		difficulty: 'beginner',
		orderIndex: 3,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'reply-email',
			targetEmailId: 'reply-task',
			fullscreen: true,
			initialApps: ['email'],
			targetRecipient: 'giannis@example.gr',
			instructions:
				'Ανοίξτε το μήνυμα του Γιάννη. Πατήστε «Απάντηση», γράψτε π.χ. «Ναι, τα λέμε αύριο.» και ελέγξτε τον παραλήπτη πριν πατήσετε «Αποστολή».',
			emails: [
				{
					id: 'reply-task',
					sender: 'Γιάννης <giannis@example.gr>',
					subject: 'Καφές;',
					body: 'Πάμε για καφέ αύριο;',
					date: '10:00',
					isRead: false,
					isPhishing: false
				},
				...otherMail
			]
		},
		enabled: true,
		requiredLessonId: 'module6-lesson2'
	},

	// Lesson 4: Forward Email
	{
		id: 'module6-lesson4',
		moduleId: 'module6',
		lessonKey: 'forward-email',
		titleKey: 'module6_lesson4_title',
		descriptionKey: 'module6_lesson4_desc',
		difficulty: 'intermediate',
		orderIndex: 4,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'forward-email',
			targetEmailId: 'forward-task',
			fullscreen: true,
			initialApps: ['email'],
			targetRecipient: 'logistis@example.gr',
			instructions:
				'Προωθήστε την ανακοίνωση στον δοκιμαστικό λογιστή logistis@example.gr. Γράψτε ένα σύντομο σχόλιο. Ελέγξτε τη διεύθυνση και πατήστε «Αποστολή».',
			emails: [
				{
					id: 'forward-task',
					sender: 'Ενημέρωση <nea@example.gr>',
					subject: 'Προθεσμία δηλώσεων',
					body: 'Η προθεσμία για τις δηλώσεις παρατάθηκε για μία εβδομάδα. Δοκιμαστική ανακοίνωση χωρίς προσωπικά στοιχεία.',
					date: '09:00',
					isRead: true,
					isPhishing: false
				},
				...otherMail
			]
		},
		enabled: true,
		requiredLessonId: 'module6-lesson3'
	},

	// Lesson 5: Delete Email
	{
		id: 'module6-lesson5',
		moduleId: 'module6',
		lessonKey: 'delete-email',
		titleKey: 'module6_lesson5_title',
		descriptionKey: 'module6_lesson5_desc',
		difficulty: 'beginner',
		orderIndex: 5,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'delete-email',
			targetEmailId: 'spam-task',
			fullscreen: true,
			initialApps: ['email'],
			instructions: 'Διαγράψτε το διαφημιστικό email.',
			emails: [
				{
					id: 'spam-task',
					sender: 'Super Market <offers@example.gr>',
					subject: 'Προσφορές',
					body: 'Δείτε τις προσφορές μας.',
					date: '08:00',
					isRead: false,
					isPhishing: false
				},
				...otherMail
			]
		},
		enabled: true,
		requiredLessonId: 'module6-lesson4'
	},

	// Lesson 6: Email Attachments
	{
		id: 'module6-lesson6',
		moduleId: 'module6',
		lessonKey: 'email-attachments',
		titleKey: 'module6_lesson6_title',
		descriptionKey: 'module6_lesson6_desc',
		difficulty: 'intermediate',
		orderIndex: 6,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'attach-file',
			emails: otherMail,
			fullscreen: true,
			initialApps: ['email'],
			instructions:
				'Ανοίξτε τη «Σύνταξη», πατήστε τον συνδετήρα και επισυνάψτε το δοκιμαστικό αρχείο «Εκδρομή.pdf».',
			availableFiles: [{ id: 'doc1', name: 'Εκδρομή.pdf', size: '450 KB' }]
		},
		enabled: true,
		requiredLessonId: 'module6-lesson5'
	},

	// Lesson 7: Compose a new email to a named person (eapsi001-c1-s3)
	{
		id: 'module6-lesson7',
		moduleId: 'module6',
		lessonKey: 'compose-email',
		titleKey: 'module6_lesson7_title',
		descriptionKey: 'module6_lesson7_desc',
		difficulty: 'intermediate',
		orderIndex: 7,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'send-email',
			emails: otherMail,
			fullscreen: true,
			initialApps: ['email'],
			targetRecipient: 'eleni.papadopoulou@example.gr',
			instructions:
				'Γράψτε ένα νέο email στην κόρη σας. Πατήστε «Σύνταξη», στο «Προς» γράψτε eleni.papadopoulou@example.gr, βάλτε θέμα (π.χ. «Τραπέζι την Κυριακή»), γράψτε δυο λόγια και πατήστε «Αποστολή».'
		},
		enabled: true,
		requiredLessonId: 'module6-lesson6'
	}
];
