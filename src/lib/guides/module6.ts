import type { GuideDefinition } from './types';

/**
 * «Email»: the learner opens the mail app from the taskbar, reads a message,
 * replies, forwards, deletes and sends a new one with a practice attachment.
 */
const emails = [
	{
		id: 'outing',
		sender: 'Ελένη <eleni@example.gr>',
		subject: 'Εκδρομή το Σάββατο',
		body: 'Θα έρθετε στην εκδρομή; Μπορείτε να ενημερώσετε και τον Γιάννη;',
		date: '10:00',
		isRead: false
	}
];
export const module6Guide: GuideDefinition = {
	id: 'module6',
	moduleId: 'module6',
	sim: 'desktop',
	simConfig: { initialApps: [], emails },
	// Closed the mail by mistake? The demo comes back with it open.
	resumeConfig: { initialApps: ['email'], emails },
	steps: [
		{
			id: 'open',
			target: 'taskbar-email',
			lessonIds: ['module6-lesson1'],
			task: { type: 'open-app', where: { appId: 'email' } }
		},
		{
			id: 'read',
			target: 'email-list',
			lessonIds: ['module6-lesson2'],
			task: { type: 'read-email', where: { id: 'outing' } }
		},
		{
			id: 'reply',
			target: 'email-reply',
			lessonIds: ['module6-lesson3'],
			task: { type: 'reply-email', where: { id: 'outing', to: 'eleni@example.gr' } }
		},
		{
			id: 'forward',
			target: 'email-forward',
			lessonIds: ['module6-lesson4'],
			task: { type: 'forward-email', where: { id: 'outing', to: 'giannis@example.gr' } }
		},
		{
			id: 'delete',
			target: 'email-delete',
			lessonIds: ['module6-lesson5'],
			task: { type: 'delete-email', where: { id: 'outing' } }
		},
		{
			id: 'attach',
			target: 'email-compose',
			lessonIds: ['module6-lesson6'],
			task: { type: 'attach-file', where: { fileName: 'Εκδρομή.pdf' } }
		},
		{
			id: 'send',
			target: 'email-compose',
			lessonIds: ['module6-lesson7'],
			task: { type: 'send-email', where: { to: 'eleni@example.gr' } }
		}
	]
};
