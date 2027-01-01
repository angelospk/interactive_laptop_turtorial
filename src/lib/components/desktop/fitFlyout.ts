/**
 * Keeps a taskbar flyout inside the simulated screen: never taller than the
 * desktop above the taskbar, so with large text or a short screen it scrolls
 * instead of losing its top. Use with `{@attach fitFlyout}`.
 */
export function fitFlyout(flyout: HTMLElement) {
	const bar = flyout.closest<HTMLElement>('[data-taskbar]');
	const room = (bar?.offsetTop ?? 0) - 16;
	if (room > 120) flyout.style.maxHeight = `${room}px`;
}
