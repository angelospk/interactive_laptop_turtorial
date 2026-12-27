import { describe, expect, it } from 'vitest';
import { DESKTOP_APPS } from './desktopApps';
import { appLoaders, availableApps } from './desktopAppRegistry';

describe('desktop app registry', () => {
	it('keeps every registered app available and lazy-loadable', () => {
		expect(availableApps.map((app) => app.id)).toEqual(DESKTOP_APPS.map((app) => app.id));
		for (const app of DESKTOP_APPS) expect(appLoaders[app.id]).toBeTypeOf('function');
	});
});
