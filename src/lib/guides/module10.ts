import type { GuideDefinition } from './types';

export const module10Guide = {
	id: 'module10',
	moduleId: 'module10',
	sim: 'desktop',
	simConfig: { initialApps: ['email'], targetEmailId: '1' },
	steps: [
		{ id: 'inbox', target: 'email-list', lessonIds: [], task: { type: 'read-email' } },
		{
			id: 'signs',
			target: 'email-list',
			lessonIds: [],
			discussionOnly: ['module10-lesson7', 'module10-lesson9']
		},
		{
			id: 'report',
			// Reopen the example even if it was already reported or reading was skipped.
			target: 'email-report',
			lessonIds: ['module10-lesson5'],
			task: { type: 'report-phishing', where: { id: '1', correct: true } }
		},
		{
			id: 'payments',
			target: 'email-list',
			lessonIds: [],
			discussionOnly: ['module10-lesson1', 'module10-lesson2']
		},
		{
			id: 'attachments',
			target: 'email-list',
			lessonIds: [],
			discussionOnly: ['module10-lesson3']
		},
		{ id: 'passwords', target: 'email-list', lessonIds: [], discussionOnly: ['module10-lesson8'] },
		{
			id: 'other-scams',
			target: 'email-list',
			lessonIds: [],
			discussionOnly: ['module10-lesson4', 'module10-lesson6', 'module10-lesson12']
		},
		{
			id: 'family-call',
			target: 'email-list',
			lessonIds: [],
			discussionOnly: ['module10-lesson14']
		},
		{
			id: 'phone-messages',
			target: 'email-list',
			lessonIds: [],
			discussionOnly: ['module10-lesson10', 'module10-lesson11', 'module10-lesson13']
		}
	]
} satisfies GuideDefinition;
