import type { GuideDefinition } from './types';

export const module5Guide: GuideDefinition = {
	id: 'module5',
	moduleId: 'module5',
	sim: 'browser',
	simConfig: { initialTabs: ['home', 'news.gr'], guideShowcase: true },
	steps: [
		{
			id: 'tabs',
			target: 'tabs',
			lessonIds: ['module5-lesson4'],
			task: { type: 'switch-tab', where: { id: 2 } }
		},
		{ id: 'new-tab', target: 'new-tab', lessonIds: ['module5-lesson1'], task: { type: 'new-tab' } },
		{ id: 'search', target: 'search', lessonIds: ['module5-lesson3'], task: { type: 'search' } },
		// Choosing keywords is a separate skill. An arbitrary search cannot demonstrate it.
		{ id: 'keywords', target: 'page', lessonIds: ['module5-lesson11'] },
		// Back and forward change the visible page but emit no event.
		{ id: 'nav-buttons', target: 'nav-buttons', lessonIds: ['module5-lesson12'] },
		{
			id: 'close-tab',
			target: 'close-tab',
			lessonIds: ['module5-lesson5'],
			task: { type: 'close-tab' }
		},
		// A news site can cover the download button with a cookie banner.
		{
			id: 'page',
			target: 'download',
			lessonIds: ['module5-lesson8'],
			task: { type: 'download-file' }
		},
		{
			id: 'address-bar',
			target: 'address-bar',
			lessonIds: ['module5-lesson2'],
			task: { type: 'navigate', site: 'news.gr' }
		},
		{
			id: 'bookmark',
			target: 'bookmark',
			lessonIds: ['module5-lesson6'],
			task: { type: 'bookmark', site: 'gov.gr' }
		},
		{
			id: 'history',
			target: 'history',
			lessonIds: ['module5-lesson7'],
			task: { type: 'navigate', where: { page: 'history' } }
		},
		{
			id: 'zoom',
			target: 'zoom',
			lessonIds: ['module5-lesson9'],
			task: { type: 'zoom-page', where: { direction: 'in' } }
		},
		{ id: 'find', target: 'find', lessonIds: ['module5-lesson10'], task: { type: 'find-on-page' } }
	]
};
