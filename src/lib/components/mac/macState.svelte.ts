import type { MacSimFolderItem } from '$lib/lessons/macSim';

/**
 * The simulated Mac's machine state, owned by the lesson host (MacSimLesson
 * creates one per lesson) and passed to the menu bar, Control Center, Finder
 * and System Settings. One owner means Wi-Fi switched off in Control Center is
 * off in System Settings too, and a Finder folder stays open when the learner
 * switches apps and comes back — the frontmost-only rendering of MacSimLesson
 * would otherwise lose component-local state.
 */
export type MacSize = 'small' | 'medium' | 'large';
export type MacAppearance = 'light' | 'dark';
export type MacWallpaper = 'hills' | 'sea' | 'olive';
/** A file and the Finder place it belongs to (see `finderPlace`). */
export interface MacFile {
	place: string;
	item: MacSimFolderItem;
}

/** How much the windows grow with the Accessibility text size. */
export const TEXT_SCALE: Record<MacSize, number> = { small: 0.9, medium: 1, large: 1.25 };

export const finderPlace = (folderId: string, subfolder: string | null) =>
	`${folderId}/${subfolder ?? ''}`;

export class MacState {
	wifiOn = $state(true);
	connectedSsid = $state<string | null>('SPITI-WIFI');
	bluetoothOn = $state(true);
	mouseConnected = $state(true);
	airdropOn = $state(false);
	focusOn = $state(false);
	brightness = $state(100);
	nightShift = $state(false);
	volume = $state(60);
	muted = $state(false);
	appearance = $state<MacAppearance>('light');
	wallpaper = $state<MacWallpaper>('hills');
	textSize = $state<MacSize>('medium');
	pointerSize = $state<MacSize>('medium');
	increaseContrast = $state(false);
	reduceTransparency = $state(false);
	reduceMotion = $state(false);
	/** Privacy: what Safari may use. */
	safariPermissions = $state({ location: false, camera: false, microphone: false });
	/** Which System Settings pane is selected in the sidebar. */
	settingsSection = $state('accessibility');
	/** Finder: the folder open in the front window (null = nothing picked yet). */
	finderFolderId = $state<string | null>(null);
	/** Finder: a folder opened inside that one, by name. */
	finderSubfolder = $state<string | null>(null);
	finderView = $state<'list' | 'icons'>('list');
	finderPathBar = $state(true);
	/** Folders the learner made, and everything moved to the Trash. */
	createdFiles = $state.raw<MacFile[]>([]);
	trash = $state.raw<MacFile[]>([]);
	/** Notes: the text of the note, kept while the window is hidden. */
	noteText = $state('');
	noteZoom = $state(1);
	/** Safari: the opened address ('' = the start page). */
	safariUrl = $state('');
	safariZoom = $state(1);
	/** Mail: the learner's changes to the sample messages, by message id. */
	mailFlagged = $state.raw<string[]>([]);
	mailDeleted = $state.raw<string[]>([]);
	mailRead = $state.raw<string[]>([]);
	/** Copy/paste inside the exercise. The computer's own clipboard is never touched. */
	clipboard = $state('');
	/** Battery is display only; it never drains during a lesson. */
	readonly batteryPercent = 86;

	readonly networks = ['SPITI-WIFI', 'COSMOTE-4G-1234', 'CAFE-KENTRO'];

	setWifi(on: boolean) {
		this.wifiOn = on;
		if (!on) this.connectedSsid = null;
	}

	connect(ssid: string) {
		if (!this.wifiOn) return;
		this.connectedSsid = ssid;
	}

	moveToTrash(file: MacFile) {
		this.trash = [...this.trash, file];
	}

	putBack(file: MacFile) {
		this.trash = this.trash.filter((f) => f.place !== file.place || f.item.name !== file.item.name);
	}
}
