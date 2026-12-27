import type { Component } from 'svelte';
import AppWindow from '@lucide/svelte/icons/app-window';
import BookOpen from '@lucide/svelte/icons/book-open';
import CreditCard from '@lucide/svelte/icons/credit-card';
import FileCheck from '@lucide/svelte/icons/file-check';
import FileText from '@lucide/svelte/icons/file-text';
import Folder from '@lucide/svelte/icons/folder';
import Globe from '@lucide/svelte/icons/globe';
import HeartPulse from '@lucide/svelte/icons/heart-pulse';
import Keyboard from '@lucide/svelte/icons/keyboard';
import Landmark from '@lucide/svelte/icons/landmark';
import Laptop from '@lucide/svelte/icons/laptop';
import Mail from '@lucide/svelte/icons/mail';
import MessageSquareText from '@lucide/svelte/icons/message-square-text';
import Mouse from '@lucide/svelte/icons/mouse';
import Settings from '@lucide/svelte/icons/settings';
import ShieldAlert from '@lucide/svelte/icons/shield-alert';
import ShieldCheck from '@lucide/svelte/icons/shield-check';
import Smartphone from '@lucide/svelte/icons/smartphone';
import Table2 from '@lucide/svelte/icons/table-2';
import Video from '@lucide/svelte/icons/video';

export type ModuleIcon = Component<{
	class?: string;
	strokeWidth?: number;
	'aria-hidden'?: 'true';
}>;

/** The thing each module is about, so it can be recognised before it is read. */
const icons: Record<string, ModuleIcon> = {
	module1: Mouse,
	module2: Keyboard,
	module3: AppWindow,
	module4: Folder,
	module5: Globe,
	module6: Mail,
	word: FileText,
	module7: Table2,
	module8: ShieldCheck,
	module9: Settings,
	module10: ShieldAlert,
	module11: Video,
	module12: Landmark,
	module13: MessageSquareText,
	android: Smartphone,
	iphone: Smartphone,
	mac: Laptop,
	gov: FileCheck,
	health: HeartPulse,
	bank: CreditCard
};

export function moduleIcon(moduleId: string): ModuleIcon {
	return icons[moduleId] ?? BookOpen;
}
