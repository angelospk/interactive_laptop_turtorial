import { getContext, setContext } from 'svelte';
import type { MacState } from './macState.svelte';

/**
 * What ties the pieces of one Mac screen together. MacDesktop creates it; the
 * front window and the front app publish what they can do, and the menu bar
 * shows exactly those commands. So a menu item always acts on the window the
 * learner sees, and a command that cannot run now is greyed out with a reason.
 */
export interface MacMenuItem {
	label: string;
	run: () => void;
	/** Shown at the right edge, as on a Mac. */
	shortcut?: string;
	disabled?: boolean;
	/** A tick: the option that is on. */
	checked?: boolean;
	/** Draws a line above the item. */
	separated?: boolean;
}

export interface MacMenu {
	id: string;
	label: string;
	items: MacMenuItem[];
	/** One line under the items, e.g. why some are grey. */
	note?: string;
}

export interface MacAppCommands {
	readonly menus: MacMenu[];
	/** Answer of Help → «Βοήθεια για …». */
	readonly help: string;
}

export interface MacWindowControls {
	close: () => void;
	minimize: () => void;
	zoom: () => void;
}

export type MacScreen = { kind: 'sleep' | 'lock' } | { kind: 'about'; app: string | null };

const keys = new WeakMap<MacAppCommands, number>();
let lastKey = 0;
function keyOf(app: MacAppCommands) {
	if (!keys.has(app)) keys.set(app, (lastKey += 1));
	return keys.get(app)!;
}

export class MacShell {
	machine = $state.raw<MacState | null>(null);
	window = $state.raw<MacWindowControls | null>(null);
	zoomed = $state(false);
	app = $state.raw<MacAppCommands | null>(null);
	/** Changes with every app that comes to the front; the menu bar redraws its menus by it. */
	readonly appKey = $derived(this.app ? keyOf(this.app) : 0);
	/** Something that covers the whole screen: sleep, lock, or an About panel. */
	screen = $state.raw<MacScreen | null>(null);
}

const KEY = Symbol('mac-shell');

export function createMacShell() {
	return setContext(KEY, new MacShell());
}

/** Undefined when a piece is drawn alone, outside a MacDesktop. */
export function getMacShell(): MacShell | undefined {
	return getContext<MacShell | undefined>(KEY);
}

/** Called by an app while it initialises: its menus live as long as its window is in front. */
export function publishMacApp(commands: MacAppCommands) {
	const shell = getMacShell();
	$effect(() => {
		if (!shell) return;
		shell.app = commands;
		return () => {
			if (shell.app === commands) shell.app = null;
		};
	});
}

export function publishMacWindow(controls: MacWindowControls) {
	const shell = getMacShell();
	$effect(() => {
		if (!shell) return;
		shell.window = controls;
		return () => {
			if (shell.window === controls) shell.window = null;
		};
	});
}
