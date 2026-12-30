import type { Component, ComponentProps } from 'svelte';
import {
	Folder,
	Globe,
	Mail,
	Grid3X3,
	Download,
	Settings,
	FileText,
	Phone,
	Video,
	Activity
} from 'lucide-svelte';
import type FileExplorerApp from '$lib/components/apps/FileExplorerApp.svelte';
import type EmailApp from '$lib/components/apps/EmailApp.svelte';
import { DESKTOP_APPS, type DesktopAppId } from './desktopApps';

// App components stay lazy so opening the desktop does not load every simulator.
// The cache is shared by lesson instances during one browser session.
export type DesktopAppProps = {
	config?: unknown;
	onAction?: (action: string, data?: Record<string, unknown>) => void;
	device?: unknown;
	active?: boolean;
	initialFiles?: unknown;
	initialData?: unknown;
	emails?: unknown;
};
export type DesktopAppComponent = Component<DesktopAppProps>;
const loadApp = <T extends { default: unknown }>(loader: () => Promise<T>) =>
	loader as () => Promise<{ default: DesktopAppComponent }>;
export const appCache: Partial<Record<DesktopAppId, DesktopAppComponent>> = {};
export const appLoaders: Record<DesktopAppId, () => Promise<{ default: DesktopAppComponent }>> = {
	explorer: loadApp(() => import('$lib/components/apps/FileExplorerApp.svelte')),
	browser: loadApp(() => import('$lib/components/apps/BrowserApp.svelte')),
	email: loadApp(() => import('$lib/components/apps/EmailApp.svelte')),
	excel: loadApp(() => import('$lib/components/apps/SpreadsheetApp.svelte')),
	installer: loadApp(() => import('$lib/components/apps/InstallerApp.svelte')),
	settings: loadApp(() => import('$lib/components/apps/SettingsApp.svelte')),
	word: loadApp(() => import('$lib/components/apps/WordProcessorApp.svelte')),
	viber: loadApp(() => import('$lib/components/apps/VideoCallApp.svelte')),
	meeting: loadApp(() => import('$lib/components/apps/VideoCallApp.svelte')),
	taskmanager: loadApp(() => import('$lib/components/apps/TaskManagerApp.svelte'))
};

const appParts = {
	explorer: { icon: Folder },
	browser: { icon: Globe },
	email: { icon: Mail },
	excel: { icon: Grid3X3 },
	installer: { icon: Download },
	settings: { icon: Settings },
	word: { icon: FileText },
	viber: { icon: Phone },
	meeting: { icon: Video },
	taskmanager: { icon: Activity }
} satisfies Record<DesktopAppId, unknown>;

export const availableApps = DESKTOP_APPS.map((app) => ({ ...app, ...appParts[app.id] }));

// Keep these type imports here so app prop contracts remain checked without
// pulling the app implementations into the desktop chunk.
export type FileExplorerProps = ComponentProps<typeof FileExplorerApp>;
export type EmailProps = ComponentProps<typeof EmailApp>;
