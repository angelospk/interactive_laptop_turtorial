import type { GuideDefinition } from './types';

/**
 * «Περιβάλλον Windows 11»: the desktop, the Start menu, and a window's three
 * buttons. Start with a clear desktop. The demonstration brings Word
 * forward only for the steps about a window.
 */
export const module3Guide: GuideDefinition = {
	id: 'module3',
	moduleId: 'module3',
	sim: 'desktop',
	simConfig: { initialApps: [] },
	steps: [
		{ id: 'desktop', target: 'desktop-icons', lessonIds: [] },
		{ id: 'taskbar', target: 'taskbar', lessonIds: [] },
		{
			id: 'start',
			target: 'start-button',
			lessonIds: ['module3-lesson7'],
			task: { type: 'open-start-menu' }
		},
		{
			id: 'minimize',
			target: 'window-minimize',
			lessonIds: ['module3-lesson2'],
			task: { type: 'minimize-app', where: { appId: 'word' } }
		},
		{
			id: 'restore',
			target: 'taskbar-word',
			lessonIds: ['module3-lesson3'],
			task: { type: 'restore-app', where: { appId: 'word' } }
		},
		{
			id: 'maximize',
			target: 'window-maximize',
			lessonIds: ['module3-lesson4'],
			task: { type: 'maximize-app', where: { appId: 'word' } }
		},
		{
			id: 'close',
			target: 'window-close',
			lessonIds: ['module3-lesson5'],
			task: { type: 'close-app', where: { appId: 'word' } }
		},
		{
			id: 'open-explorer',
			target: 'taskbar-explorer',
			lessonIds: ['module3-lesson1'],
			task: { type: 'open-app', where: { appId: 'explorer' } }
		},
		{
			id: 'quick-settings',
			target: 'quick-settings',
			lessonIds: ['module3-lesson6'],
			task: { type: 'open-quick-settings' }
		},
		{
			id: 'task-view',
			target: 'task-view',
			lessonIds: ['module3-lesson8'],
			task: { type: 'open-task-view' }
		}
	]
};
