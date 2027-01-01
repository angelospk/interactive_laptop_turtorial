import type { NewLesson } from '../schema';

/**
 * Module 4: File Explorer & File Management
 * Refactored to use desktop-simulation
 */
export const module4Lessons: NewLesson[] = [
	// «Οδηγός»: Εξερεύνηση αρχείων, βήμα-βήμα, πριν τις ασκήσεις.
	{
		id: 'module4-guide',
		moduleId: 'module4',
		lessonKey: 'guide',
		titleKey: 'module4_guide_title',
		descriptionKey: 'module4_guide_desc',
		difficulty: 'beginner',
		orderIndex: 0,
		lessonType: 'guide',
		config: { guideId: 'module4' },
		enabled: true,
		requiredLessonId: null
	},

	// Lesson 1: Navigating Folders
	{
		id: 'module4-lesson1',
		moduleId: 'module4',
		lessonKey: 'navigate-folders',
		titleKey: 'module4_lesson1_title',
		descriptionKey: 'module4_lesson1_desc',
		difficulty: 'beginner',
		orderIndex: 1,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'open-app',
			targetAppId: 'explorer',
			initialApps: [],
			instructions:
				'Ανοίξτε την «Εξερεύνηση», το πρόγραμμα με τους φακέλους σας: πατήστε το εικονίδιο με τον φάκελο στη γραμμή εργασιών, κάτω.'
		},
		enabled: true,
		requiredLessonId: null
	},

	// Lesson 2: Creating a New Folder
	{
		id: 'module4-lesson2',
		moduleId: 'module4',
		lessonKey: 'create-folder',
		titleKey: 'module4_lesson2_title',
		descriptionKey: 'module4_lesson2_desc',
		difficulty: 'beginner',
		orderIndex: 2,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'create-folder',
			instructions:
				'Πατήστε «Νέος Φάκελος». Γράψτε ένα όνομα, όπως «Εκδρομή», και πατήστε «Δημιουργία».',
			initialApps: ['explorer']
		},
		enabled: true,
		requiredLessonId: 'module4-lesson1'
	},

	// Lesson 3: Selecting Files (Just opening explorer simulates this for now in new architecture, or we can add specific select goal later)
	// Simplified to just open for now or kept as 'select' if supported
	{
		id: 'module4-lesson3',
		moduleId: 'module4',
		lessonKey: 'select-files',
		titleKey: 'module4_lesson3_title',
		descriptionKey: 'module4_lesson3_desc',
		difficulty: 'beginner',
		orderIndex: 3,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'select-file',
			instructions: 'Πατήστε μία φορά ένα αρχείο ή έναν φάκελο για να το επιλέξετε.',
			initialApps: ['explorer']
		},
		enabled: true,
		requiredLessonId: 'module4-lesson2'
	},

	// Lesson 4: Copying Files
	{
		id: 'module4-lesson4',
		moduleId: 'module4',
		lessonKey: 'copy-files',
		titleKey: 'module4_lesson4_title',
		descriptionKey: 'module4_lesson4_desc',
		difficulty: 'intermediate',
		orderIndex: 4,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'paste-copy',
			targetFileId: 'doc1',
			targetFolderId: 'work-folder',
			initialApps: ['explorer'],
			instructions:
				'1. Κάντε δεξί κλικ στο "Έγγραφο.txt" και επιλέξτε "Αντιγραφή".\n2. Ανοίξτε τον φάκελο "Εργασία".\n3. Κάντε δεξί κλικ στον κενό χώρο και επιλέξτε "Επικόλληση".',
			initialFiles: [
				{ id: 'doc1', name: 'Έγγραφο.txt', type: 'text', parentId: 'root' },
				{ id: 'work-folder', name: 'Εργασία', type: 'folder', parentId: 'root' }
			],
			targetFile: 'Έγγραφο.txt'
		},
		enabled: true,
		requiredLessonId: 'module4-lesson3'
	},

	// Lesson 5: Cutting & Moving Files
	{
		id: 'module4-lesson5',
		moduleId: 'module4',
		lessonKey: 'cut-move-files',
		titleKey: 'module4_lesson5_title',
		descriptionKey: 'module4_lesson5_desc',
		difficulty: 'intermediate',
		orderIndex: 5,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'paste-cut-file',
			targetFileId: 'note1',
			targetFolderId: 'work-folder',
			initialApps: ['explorer'],
			instructions:
				'1. Κάντε δεξί κλικ στο αρχείο "Σημείωση.txt".\n2. Επιλέξτε "Αποκοπή" από το μενού.\n3. Ανοίξτε τον φάκελο "Εργασία" (διπλό κλικ).\n4. Κάντε δεξί κλικ στον κενό χώρο.\n5. Επιλέξτε "Επικόλληση".',
			initialFiles: [
				{ id: 'note1', name: 'Σημείωση.txt', type: 'text', parentId: 'root' },
				{ id: 'work-folder', name: 'Εργασία', type: 'folder', parentId: 'root' }
			]
		},
		enabled: true,
		requiredLessonId: 'module4-lesson4'
	},

	// Lesson 6: Renaming Files and Folders
	{
		id: 'module4-lesson6',
		moduleId: 'module4',
		lessonKey: 'rename-items',
		titleKey: 'module4_lesson6_title',
		descriptionKey: 'module4_lesson6_desc',
		difficulty: 'intermediate',
		orderIndex: 6,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'rename-file',
			targetFileId: '3',
			newName: 'Ψώνια Σαββάτου.txt',
			initialApps: ['explorer'],
			instructions:
				'Αλλάξτε το όνομα του αρχείου «Λίστα Ψώνια.txt» σε «Ψώνια Σαββάτου.txt».\n1. Κάντε δεξί κλικ στο αρχείο «Λίστα Ψώνια.txt».\n2. Επιλέξτε «Μετονομασία» από το μενού.\n3. Γράψτε το νέο όνομα: Ψώνια Σαββάτου.txt\n4. Πατήστε Enter για να το κρατήσετε.'
		},
		enabled: true,
		requiredLessonId: 'module4-lesson5'
	},

	// Lesson 7: Deleting Files
	{
		id: 'module4-lesson7',
		moduleId: 'module4',
		lessonKey: 'delete-files',
		titleKey: 'module4_lesson7_title',
		descriptionKey: 'module4_lesson7_desc',
		difficulty: 'intermediate',
		orderIndex: 7,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'delete-file',
			instructions: 'Επιλέξτε ένα δοκιμαστικό αρχείο. Πατήστε τον κάδο για να το διαγράψετε.',
			initialApps: ['explorer']
		},
		enabled: true,
		requiredLessonId: 'module4-lesson6'
	},

	// Lesson 8: Drag & Drop Files
	{
		id: 'module4-lesson8',
		moduleId: 'module4',
		lessonKey: 'drag-drop-files',
		titleKey: 'module4_lesson8_title',
		descriptionKey: 'module4_lesson8_desc',
		difficulty: 'advanced',
		orderIndex: 8,
		lessonType: 'desktop-simulation',
		config: {
			goal: 'drag-drop-file',
			targetFileId: 'photo1',
			targetFolderId: 'photos-folder',
			initialApps: ['explorer'],
			instructions:
				'1. Κρατήστε πατημένο το αριστερό κλικ πάνω στο "Φωτογραφία.jpg".\n2. Σύρετέ το (χωρίς να αφήσετε το κλικ) πάνω από τον φάκελο "Φωτογραφίες".\n3. Αφήστε το κουμπί του ποντικιού για να μετακινηθεί το αρχείο.',
			initialFiles: [
				{ id: 'photo1', name: 'Φωτογραφία.jpg', type: 'image', parentId: 'root' },
				{ id: 'photos-folder', name: 'Φωτογραφίες', type: 'folder', parentId: 'root' }
			]
		},
		enabled: true,
		requiredLessonId: 'module4-lesson7'
	}
];
