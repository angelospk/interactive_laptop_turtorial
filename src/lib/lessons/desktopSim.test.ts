import { describe, expect, it } from 'vitest';
import { parseDesktopSimConfig } from './desktopSim';

describe('parseDesktopSimConfig', () => {
	it('accepts a valid desktop goal and app list', () => {
		expect(
			parseDesktopSimConfig({
				goal: 'open-app',
				targetAppId: 'browser',
				initialApps: ['browser'],
				desktopTheme: 'sunset',
				desktopIconAppIds: ['browser', 'email'],
				pinnedAppIds: ['explorer', 'settings']
			})
		).toMatchObject({ goal: 'open-app', targetAppId: 'browser' });
	});

	it('rejects unknown apps and goals from another simulator', () => {
		expect(() => parseDesktopSimConfig({ goal: 'mobile-open-app' })).toThrow();
		expect(() => parseDesktopSimConfig({ targetAppId: 'not-an-app' })).toThrow();
		expect(() => parseDesktopSimConfig({ initialApps: [{ appId: 'not-an-app' }] })).toThrow();
		expect(() => parseDesktopSimConfig({ desktopTheme: 'green' })).toThrow();
		expect(() => parseDesktopSimConfig({ pinnedAppIds: ['not-an-app'] })).toThrow();
	});
});
