/**
 * The apps the Windows simulation can open. Kept apart from DesktopLesson so the
 * seed contracts can check that every lesson names an app that really exists.
 *
 * `name` is the window title and the Start-menu label; `shortName` is how an
 * instruction refers to the app, so a learner reading «Ανοίξτε το Excel» finds
 * the same word on screen.
 */
import { localize } from '$lib/i18n/ui';

export const DESKTOP_APPS = [
	{
		id: 'explorer',
		name: localize('Εξερεύνηση', 'File Explorer'),
		shortName: localize('Εξερεύνηση', 'File Explorer')
	},
	{ id: 'browser', name: 'Browser', shortName: 'Browser' },
	{ id: 'email', name: 'Email', shortName: 'Email' },
	{
		id: 'excel',
		name: localize('Excel (Υπολογιστικά Φύλλα)', 'Excel (Spreadsheets)'),
		shortName: 'Excel'
	},
	{
		id: 'installer',
		name: localize('Εγκατάσταση', 'Install'),
		shortName: localize('Εγκατάσταση', 'Install')
	},
	{
		id: 'settings',
		name: localize('Ρυθμίσεις', 'Settings'),
		shortName: localize('Ρυθμίσεις', 'Settings')
	},
	{
		id: 'word',
		name: localize('Word (Επεξεργασία Κειμένου)', 'Word (Word Processing)'),
		shortName: 'Word'
	},
	{ id: 'viber', name: 'Viber', shortName: 'Viber' },
	{
		id: 'meeting',
		name: localize('Βιντεοσύσκεψη', 'Video Meeting'),
		shortName: localize('Βιντεοσύσκεψη', 'Video Meeting')
	},
	{
		id: 'taskmanager',
		name: localize('Διαχείριση εργασιών', 'Task Manager'),
		shortName: localize('Διαχείριση εργασιών', 'Task Manager')
	}
] as const;

export type DesktopAppId = (typeof DESKTOP_APPS)[number]['id'];

/** Shortcuts on the wallpaper: the everyday apps, the way a home PC has them. */
export const DESKTOP_ICON_APP_IDS: readonly DesktopAppId[] = ['browser', 'email', 'word', 'excel'];

const shortNameOf = (id: string | undefined) => DESKTOP_APPS.find((a) => a.id === id)?.shortName;

/**
 * A learner told «Ανοίξτε το Excel» who opens Word should hear why nothing
 * happened, instead of opening apps one after another.
 */
export function wrongAppHint(
	config: { goal?: string; targetAppId?: string },
	openedAppId: string
): string | null {
	if (config.goal !== 'open-app' || !config.targetAppId) return null;
	if (openedAppId === config.targetAppId) return null;
	const opened = shortNameOf(openedAppId);
	const wanted = shortNameOf(config.targetAppId);
	if (!opened || !wanted) return null;
	return localize(
		`Ανοίξατε: ${opened}. Το μάθημα ζητά: ${wanted}.`,
		`You opened: ${opened}. The lesson asks for: ${wanted}.`
	);
}
