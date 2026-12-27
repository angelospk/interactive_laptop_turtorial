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
export type DesktopAppComponent = Component<any>;
export const appCache: Partial<Record<DesktopAppId, DesktopAppComponent>> = {};
export const appLoaders: Record<DesktopAppId, () => Promise<{ default: DesktopAppComponent }>> = {
	explorer: () => import('$lib/components/apps/FileExplorerApp.svelte'),
	browser: () => import('$lib/components/apps/BrowserApp.svelte'),
	email: () => import('$lib/components/apps/EmailApp.svelte'),
	excel: () => import('$lib/components/apps/SpreadsheetApp.svelte'),
	installer: () => import('$lib/components/apps/InstallerApp.svelte'),
	settings: () => import('$lib/components/apps/SettingsApp.svelte'),
	word: () => import('$lib/components/apps/WordProcessorApp.svelte'),
	viber: () => import('$lib/components/apps/VideoCallApp.svelte'),
	meeting: () => import('$lib/components/apps/VideoCallApp.svelte'),
	taskmanager: () => import('$lib/components/apps/TaskManagerApp.svelte')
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
