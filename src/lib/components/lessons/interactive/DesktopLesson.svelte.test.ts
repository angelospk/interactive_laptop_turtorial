import { describe, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import DesktopLesson from './DesktopLesson.svelte';
import { module3Lessons } from '$lib/db/seeds/module3-lessons';
import { module5Lessons } from '$lib/db/seeds/module5-lessons';
import { module4Lessons } from '$lib/db/seeds/module4-lessons';
import { module9Lessons } from '$lib/db/seeds/module9-lessons';
import { module11Lessons } from '$lib/db/seeds/module11-lessons';
import { module6Lessons } from '$lib/db/seeds/module6-lessons';
import { module7Lessons } from '$lib/db/seeds/module7-lessons';
import { module10Lessons } from '$lib/db/seeds/module10-lessons';
import { wordLessons } from '$lib/db/seeds/module-word-lessons';
import { nextControl } from '$lib/wizard/coach';
import type { Lesson } from '$lib/db/schema';
// Geometry is the point here, so the real styles have to be on the page.
import '../../../../routes/layout.css';

// The simulated screen used to be a fixed 600px box, and a maximized window ran
// to its very bottom, under the taskbar. In the download lesson the "Λήψη"
// button sits at the bottom of the page, so it was hidden behind the taskbar:
// a beginner had no way to find it.

const downloadLesson = (module5Lessons as Lesson[]).find((l) => l.id === 'module5-lesson8')!;

function mountIn(width: number, height: number, lesson: Lesson) {
	const target = document.body.appendChild(document.createElement('div'));
	target.style.cssText = `width:${width}px;height:${height}px;display:flex;flex-direction:column`;
	return render(
		DesktopLesson as never,
		{
			target,
			props: { lesson, onComplete: vi.fn(), onBack: vi.fn() }
		} as never
	);
}

const rect = (el: Element | null) => el!.getBoundingClientRect();

describe('the simulated Windows screen', () => {
	test('fills the space it is given instead of a fixed 600px', async () => {
		const screen = mountIn(1200, 900, downloadLesson);
		await expect.element(screen.getByRole('button', { name: 'Λήψη' })).toBeInTheDocument();
		const desktop = rect(screen.container.querySelector('[data-desktop]'));
		expect(desktop.height).toBeGreaterThan(650);
		// Runs to the bottom of the lesson, give or take its padding.
		expect(rect(screen.container).bottom - desktop.bottom).toBeLessThan(32);
	});

	test('the browser of the download lesson opens filling the screen', async () => {
		const screen = mountIn(1200, 700, downloadLesson);
		await expect.element(screen.getByRole('button', { name: 'Λήψη' })).toBeInTheDocument();
		const desktop = rect(screen.container.querySelector('[data-desktop]'));
		const win = rect(screen.container.querySelector('[data-window]'));
		expect(win.width).toBeGreaterThan(desktop.width - 20);
	});

	test('"Λήψη" is above the taskbar, not behind it', async () => {
		const screen = mountIn(1200, 700, downloadLesson);
		const button = screen.getByRole('button', { name: 'Λήψη' });
		await expect.element(button).toBeInTheDocument();
		const taskbar = rect(screen.container.querySelector('[data-taskbar]'));
		const win = rect(screen.container.querySelector('[data-window]'));
		expect(win.bottom).toBeLessThanOrEqual(taskbar.top + 1);
		expect(rect(button.element()).bottom).toBeLessThanOrEqual(taskbar.top);
		// Big enough for an unsteady hand.
		expect(rect(button.element()).height).toBeGreaterThanOrEqual(44);
	});

	test('the "maximize" lesson still starts with a window that is not maximized', async () => {
		const lesson = (module3Lessons as Lesson[]).find(
			(l) => (l.config as { goal?: string })?.goal === 'maximize-app'
		)!;
		const screen = mountIn(1200, 700, lesson);
		await vi.waitFor(() => expect(screen.container.querySelector('[data-window]')).not.toBeNull());
		const desktop = rect(screen.container.querySelector('[data-desktop]'));
		const win = rect(screen.container.querySelector('[data-window]'));
		expect(win.width).toBeLessThan(desktop.width - 100);
	});
});

// A guide step that points at a taskbar icon: on a narrow screen the icon must
// not hide in «•••», or the guide has nothing to light up.
describe('the desktop inside a guide, on a narrow screen', () => {
	const shown = (target: string) => {
		const el = document.querySelector(`[data-guide="${target}"]`);
		return !!el && el.getBoundingClientRect().width > 0;
	};

	function mountGuide(guideTarget: string | null) {
		const target = document.body.appendChild(document.createElement('div'));
		target.style.cssText = 'width:360px;height:600px;display:flex;flex-direction:column';
		const lesson = {
			id: 'guide-desktop-simulation',
			lessonType: 'desktop-simulation',
			config: { initialApps: [] }
		} as unknown as Lesson;
		return render(
			DesktopLesson as never,
			{
				target,
				props: { lesson, embedded: true, guideTarget, onComplete: vi.fn(), onBack: vi.fn() }
			} as never
		);
	}

	test('keeps the taskbar icon the step points at out of «•••»', async () => {
		mountGuide('taskbar-settings');
		await vi.waitFor(() => expect(shown('taskbar-settings')).toBe(true));
		// The guide's own spotlight points at it: no second «Πατήστε εδώ» bubble.
		expect(document.querySelector('[data-highlight]')).toBeNull();
	});

	test('without a target the narrow taskbar still overflows (the case above is real)', async () => {
		mountGuide(null);
		await vi.waitFor(() =>
			expect(document.querySelector('[aria-label="Εμφάνιση περισσότερων"]')).not.toBeNull()
		);
		await vi.waitFor(() => expect(shown('taskbar-settings')).toBe(false));
	});
});

describe('windows behave like Windows', () => {
	function mountDesktop(config: Record<string, unknown>, onEvent = vi.fn(), width = 1200) {
		const target = document.body.appendChild(document.createElement('div'));
		target.style.cssText = `width:${width}px;height:700px;display:flex;flex-direction:column`;
		const onComplete = vi.fn();
		const screen = render(
			DesktopLesson as never,
			{
				target,
				props: {
					lesson: { id: 'sim', lessonType: 'desktop-simulation', config } as unknown as Lesson,
					embedded: true,
					onEvent,
					onComplete,
					onBack: vi.fn()
				}
			} as never
		);
		return { screen, onEvent, onComplete };
	}
	const win = (name: string) =>
		document.querySelector<HTMLElement>(`[data-window][aria-label="${name}"]`)!;
	const WORD = 'Word (Επεξεργασία Κειμένου)';
	const two = {
		initialApps: [
			{ appId: 'explorer', maximized: false },
			{ appId: 'word', maximized: false }
		]
	};

	test('a minimised window keeps the text the learner wrote', async () => {
		const { screen, onEvent } = mountDesktop({ initialApps: ['word'] });
		const editor = screen.getByRole('textbox', { name: 'Επεξεργαστής κειμένου' });
		await editor.fill('Αγαπητή Μαρία');
		await screen.getByRole('button', { name: 'Ελαχιστοποίηση' }).click();
		await vi.waitFor(() => expect(win(WORD).offsetWidth).toBe(0));
		expect(onEvent).toHaveBeenCalledWith('minimize-app', { appId: 'word' });

		await screen.getByRole('button', { name: WORD, exact: true }).click();
		await expect.element(editor).toBeVisible();
		await expect.element(editor).toHaveTextContent('Αγαπητή Μαρία');
		expect(onEvent).toHaveBeenCalledWith('restore-app', { appId: 'word' });
	});

	test('one window is in front, and clicking another brings it forward', async () => {
		mountDesktop(two);
		await vi.waitFor(() => expect(win(WORD)?.dataset.active).toBe('true'));
		expect(win('Εξερεύνηση').dataset.active).toBe('false');
		const before = [...document.querySelectorAll('[data-window]')];

		win('Εξερεύνηση').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
		await vi.waitFor(() => expect(win('Εξερεύνηση').dataset.active).toBe('true'));
		expect(Number(win('Εξερεύνηση').style.zIndex)).toBeGreaterThan(Number(win(WORD).style.zIndex));
		// Raised by z-index only: moving the DOM would lose scroll and focus.
		expect([...document.querySelectorAll('[data-window]')]).toEqual(before);
	});

	test('a small window can be in front of a maximised one', async () => {
		mountDesktop({ initialApps: ['browser', { appId: 'word', maximized: false }] });
		await vi.waitFor(() => expect(win(WORD)).not.toBeNull());
		expect(Number(win(WORD).style.zIndex)).toBeGreaterThan(Number(win('Browser').style.zIndex));
	});

	test('the taskbar marks which open app is in front', async () => {
		mountDesktop(two);
		const mark = (id: string) =>
			document
				.querySelector(`[data-guide="taskbar-${id}"]`)
				?.parentElement?.querySelector<HTMLElement>('[data-running]')?.dataset.running;
		await vi.waitFor(() => expect(mark('word')).toBe('active'));
		expect(mark('explorer')).toBe('background');
		expect(mark('email')).toBeUndefined();
	});

	test('dragging cannot lose a window, nor squeeze it', async () => {
		mountDesktop({ initialApps: [{ appId: 'word', maximized: false }] });
		await vi.waitFor(() => expect(win(WORD)).not.toBeNull());
		const width = win(WORD).offsetWidth;
		const at = (type: string, clientX: number, clientY: number) =>
			new MouseEvent(type, { bubbles: true, clientX, clientY });
		const bar = win(WORD).querySelector('[data-titlebar]')!;
		const start = rect(bar);
		bar.dispatchEvent(at('mousedown', start.left + 10, start.top + 10));
		window.dispatchEvent(at('mousemove', 9000, 9000));
		window.dispatchEvent(at('mouseup', 9000, 9000));
		const taskbar = rect(document.querySelector('[data-taskbar]'));
		await vi.waitFor(() => expect(rect(bar).left).toBeGreaterThan(start.left + 100));
		await vi.waitFor(() => expect(rect(bar).left).toBeLessThan(taskbar.right - 100));
		expect(rect(bar).bottom).toBeLessThanOrEqual(taskbar.top + 1);
		expect(win(WORD).offsetWidth).toBe(width);
	});

	test('on a phone-wide screen a small window still shows its buttons', async () => {
		mountDesktop({ initialApps: [{ appId: 'word', maximized: false }] }, vi.fn(), 360);
		await vi.waitFor(() => expect(win(WORD)).not.toBeNull());
		expect(win(WORD).offsetWidth).toBeGreaterThan(320);
		const close = win(WORD).querySelector('[data-guide="window-close"]');
		expect(rect(close).right).toBeLessThanOrEqual(
			rect(document.querySelector('[data-desktop]')).right
		);
	});

	test('right-click on the wallpaper opens the Windows menu', async () => {
		const { screen, onComplete } = mountDesktop({ goal: 'open-display-settings' });
		const desktop = document.querySelector('[data-desktop]')!;
		const rightClick = async () => {
			const event = new MouseEvent('contextmenu', {
				bubbles: true,
				cancelable: true,
				clientX: 600,
				clientY: 300
			});
			desktop.dispatchEvent(event);
			expect(event.defaultPrevented).toBe(true);
		};
		await rightClick();
		await screen.getByRole('menuitemradio', { name: 'Μεγάλα εικονίδια' }).click();
		await expect
			.element(screen.getByTestId('desktop-icons'))
			.toHaveAttribute('data-icon-size', 'large');

		await rightClick();
		await screen.getByRole('menuitem', { name: 'Ρυθμίσεις οθόνης' }).click();
		await expect.element(screen.getByRole('heading', { name: 'Οθόνη', exact: true })).toBeVisible();
		await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100), 3000);
	});

	test('Start is ready to type: search, Enter, the app opens', async () => {
		const { screen, onEvent } = mountDesktop({});
		await screen.getByRole('button', { name: 'Έναρξη' }).click();
		const search = screen.getByRole('textbox', { name: 'Αναζήτηση' });
		await expect.element(search).toHaveFocus();
		await search.fill('ρυθμισεις');
		search.element().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		await vi.waitFor(() => expect(onEvent).toHaveBeenCalledWith('open-app', { appId: 'settings' }));
		await expect.element(screen.getByTestId('start-menu')).not.toBeInTheDocument();
	});
});

describe('Windows practice hints', () => {
	const lessons = [
		...module3Lessons,
		...module4Lessons,
		...module6Lessons,
		...module7Lessons,
		...module9Lessons,
		...module10Lessons,
		...module11Lessons,
		...wordLessons
	].filter(
		(lesson) =>
			lesson.lessonType === 'desktop-simulation' &&
			(lesson.config as { goal?: string }).goal !== 'download-file'
	) as Lesson[];

	test.each(lessons)('$id starts with a visible, enabled hint', async (lesson) => {
		const { container } = mountIn(1200, 800, lesson);
		await vi.waitFor(() => expect(nextControl(container)).not.toBeNull(), 3000);
	});

	function practice(goal: string, width = 1200) {
		const lesson = lessons.find(
			(row) => (row.config as { goal?: string })?.goal === goal
		) as Lesson;
		const { container } = mountIn(width, 800, lesson);
		return async (selector: string) => {
			return vi.waitFor(() => {
				const control = nextControl(container);
				expect(control?.element.matches(selector), selector).toBe(true);
				return control!.element;
			}, 3000);
		};
	}

	test('returns to the invitation and then points to the meeting on a narrow taskbar', async () => {
		const next = practice('join-meeting', 360);
		const invitation = await next('[data-guide="email-list"] button');
		expect(invitation.textContent).toContain('ΚΑΠΗ');
		invitation
			.closest('[data-window]')!
			.querySelector<HTMLElement>('[data-guide="window-minimize"]')!
			.click();
		(await next('[data-guide="taskbar-email"]')).click();
		(await next('[data-guide="email-list"] button')).click();
		(await next('[data-guide="taskbar-meeting"]')).click();
		await next('input[data-coach-action="type"]');
	});

	test('right-clicking the taskbar moves the hint to Task Manager and then the frozen row', async () => {
		const next = practice('end-task');
		const bar = await next('[data-taskbar][data-coach-action="rightPress"]');
		bar.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
		(await next('[role="menuitem"]')).click();
		const row = await next('tr');
		expect(row.textContent).toContain('Δεν αποκρίνεται');
	});

	test.each(['paste-copy', 'paste-cut-file'])('%s follows the file to its folder', async (goal) => {
		const next = practice(goal);
		(await next('[role="button"][data-coach-action="press"]')).click();
		(
			await next(
				goal === 'paste-copy' ? '[data-guide="explorer-copy"]' : '[data-guide="explorer-cut"]'
			)
		).click();
		const folder = await next('[data-coach-action="doublePress"]');
		folder.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
		await next('[data-guide="explorer-paste"]');
	});
});
