import type { ComponentProps } from 'svelte';
import type FileExplorerApp from '$lib/components/apps/FileExplorerApp.svelte';
import type EmailApp from '$lib/components/apps/EmailApp.svelte';
import { DESKTOP_APPS, type DesktopAppId } from '$lib/components/desktop/desktopApps';
import { isValidGoalId, type GoalId } from './goals';

export type DesktopSimConfig = Record<string, unknown> & {
	goal?: GoalId;
	instructions?: string;
	targetAppId?: DesktopAppId;
	initialApps?: (
		| DesktopAppId
		| { appId: DesktopAppId; minimized?: boolean; maximized?: boolean }
	)[];
	initialPage?: string;
	initialFiles?: ComponentProps<typeof FileExplorerApp>['initialFiles'];
	initialData?: Record<string, string>;
	emails?: ComponentProps<typeof EmailApp>['emails'];
	/** Visual details of the simulated Windows machine can vary per lesson. */
	desktopTheme?: 'bloom' | 'dark' | 'sunset';
	desktopIconAppIds?: DesktopAppId[];
	pinnedAppIds?: DesktopAppId[];
};

const desktopAppIds = new Set<string>(DESKTOP_APPS.map((app) => app.id));
const namespacedGoals = /^(mobile|mac|health-|gov-(login|find-service|authorize))/;

function assertAppId(value: unknown, label: string): asserts value is DesktopAppId {
	if (typeof value !== 'string' || !desktopAppIds.has(value)) {
		throw new Error(`${label} must name a registered desktop app`);
	}
}

export function parseDesktopSimConfig(raw: unknown): DesktopSimConfig {
	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
		throw new Error('desktop-simulation config must be an object');
	}
	const config = { ...(raw as Record<string, unknown>) } as DesktopSimConfig;
	if (config.goal !== undefined) {
		if (
			typeof config.goal !== 'string' ||
			!isValidGoalId(config.goal) ||
			namespacedGoals.test(config.goal)
		) {
			throw new Error(
				`desktop-simulation config has an invalid desktop goal "${String(config.goal)}"`
			);
		}
	}
	if (config.targetAppId !== undefined) assertAppId(config.targetAppId, 'targetAppId');
	if (
		config.desktopTheme !== undefined &&
		!['bloom', 'dark', 'sunset'].includes(config.desktopTheme)
	) {
		throw new Error('desktopTheme must be bloom, dark or sunset');
	}
	for (const key of ['desktopIconAppIds', 'pinnedAppIds'] as const) {
		const apps = config[key];
		if (apps !== undefined) {
			if (!Array.isArray(apps)) throw new Error(`${key} must be an array`);
			apps.forEach((app) => assertAppId(app, `${key} item`));
		}
	}
	if (config.initialApps !== undefined) {
		if (!Array.isArray(config.initialApps)) throw new Error('initialApps must be an array');
		for (const app of config.initialApps) {
			if (typeof app === 'string') assertAppId(app, 'initialApps item');
			else if (app && typeof app === 'object' && 'appId' in app) {
				assertAppId(app.appId, 'initialApps.appId');
			} else throw new Error('initialApps items must be app ids or app descriptors');
		}
	}
	return config;
}
