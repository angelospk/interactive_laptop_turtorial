import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { COMMON_CLIPS } from '$lib/guides/types';
import { localProgress } from '$lib/localProgress.svelte';
import { WIZARD_CLIPS, type WizardStep } from '$lib/wizard/types';

const audioMock = vi.hoisted(() => ({
	played: [] as string[],
	stops: 0,
	hold: false,
	pending: null as (() => void) | null
}));

vi.mock('$lib/guides/audio', () => ({
	readingMs: () => 0,
	createGuideAudio: () => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		return {
			play: (id: string, _caption: string, onEnd: () => void) => {
				audioMock.played.push(id);
				clearTimeout(timer);
				audioMock.pending = null;
				if (audioMock.hold) {
					audioMock.pending = onEnd;
					return;
				}
				timer = setTimeout(onEnd, 0);
			},
			stop: () => {
				audioMock.stops++;
				clearTimeout(timer);
				audioMock.pending = null;
			},
			setMuted: () => {}
		};
	}
}));

const toastError = vi.fn();
vi.mock('svelte-sonner', () => ({
	toast: { error: (...a: unknown[]) => toastError(...a), success: vi.fn() },
	Toaster: () => null
}));

import LessonWizard from './LessonWizard.svelte';
import ClickLesson from './interactive/ClickLesson.svelte';

type WizardInstance = {
	report: (event: { type: string; [key: string]: unknown }) => void;
};

function endClip() {
	const done = audioMock.pending;
	audioMock.pending = null;
	audioMock.hold = false;
	done?.();
}

function makeHost() {
	const host = document.createElement('div');
	host.style.cssText = 'position:relative;width:800px;height:600px;';
	host.innerHTML = `
		<button data-wizard-target="one" id="target-one" style="position:absolute;left:100px;top:100px;width:120px;height:48px">One</button>
		<button data-wizard-target="two" id="target-two" style="position:absolute;left:100px;top:300px;width:120px;height:48px">Two</button>`;
	document.body.appendChild(host);
	return host;
}

function mountWizard(steps: WizardStep[]) {
	const host = makeHost();
	const screen = render(
		LessonWizard as never,
		{
			target: host,
			props: { container: host, steps, open: true }
		} as never
	);
	return { screen, wizard: screen.component as unknown as WizardInstance, host };
}

function makeClickLesson(config: Record<string, unknown>) {
	return {
		id: 'module1-lesson10',
		moduleId: 'module1',
		lessonType: 'click',
		titleKey: 'module1_lesson10',
		descriptionKey: 'module1_lesson10_desc',
		difficulty: 'beginner',
		config
	} as never;
}

beforeEach(() => {
	audioMock.played.length = 0;
	audioMock.stops = 0;
	audioMock.hold = false;
	audioMock.pending = null;
	toastError.mockClear();
	localProgress.hydrated = true;
	localProgress.skill = null;
	localProgress.progress = {};
	localStorage.removeItem('ilp-progress-v1');
	localStorage.removeItem('ilp-skill-v1');
	localStorage.removeItem('guide-muted');
});

afterEach(() => {
	localProgress.hydrated = false;
	localProgress.skill = null;
	localProgress.progress = {};
	vi.restoreAllMocks();
});

describe('LessonWizard', () => {
	it('shows a step’s own text, plays no clip for it, and moves on with the action', async () => {
		const steps: WizardStep[] = [
			{
				id: 'first',
				target: 'one',
				action: 'press',
				text: 'Πατήστε το πρώτο.',
				task: { type: 'hit-one' }
			},
			{ id: 'second', target: 'two', action: 'drop', task: { type: 'hit-two' } }
		];
		const { screen, wizard } = mountWizard(steps);

		await expect
			.element(screen.getByTestId('wizard-bubble'))
			.toHaveTextContent('Πατήστε το πρώτο.');
		await expect
			.element(screen.getByTestId('guide-spotlight'))
			.toHaveAttribute('data-target', 'one');
		await expect.element(screen.getByTestId('guide-spotlight')).toHaveClass(/spotlight-no-dim/);
		expect(
			screen.getByTestId('wizard-bubble').element().querySelector('[aria-live="polite"]')
				?.textContent
		).toContain('Πατήστε το πρώτο.');
		expect(audioMock.played).not.toContain(WIZARD_CLIPS.press);

		wizard.report({ type: 'hit-one' });

		await expect.element(screen.getByTestId('wizard-bubble')).toHaveTextContent('Αφήστε το εδώ.');
		await expect
			.element(screen.getByTestId('guide-spotlight'))
			.toHaveAttribute('data-target', 'two');
		expect(audioMock.played).toContain(COMMON_CLIPS.done[0]);

		wizard.report({ type: 'hit-two' });

		await expect
			.element(screen.getByTestId('wizard-bubble'))
			.toHaveTextContent('Συνεχίστε με τον ίδιο τρόπο.');
		expect(audioMock.played).toContain(WIZARD_CLIPS.finish);

		// The last line stays until the learner acts again, then the wizard closes.
		await new Promise((resolve) => setTimeout(resolve, 40));
		await expect
			.element(screen.getByTestId('wizard-bubble'))
			.toHaveTextContent('Συνεχίστε με τον ίδιο τρόπο.');
		wizard.report({ type: 'anything' });
		await expect.element(screen.getByTestId('wizard-bubble')).not.toBeInTheDocument();
	});

	it('runs a quiet pick step, the calm retry line, and the finish line', async () => {
		const steps: WizardStep[] = [
			{
				id: 'pick',
				target: 'one',
				action: 'drag',
				quiet: true,
				task: { type: 'drag-start', where: { pieceId: 'p1' } }
			},
			{
				id: 'drop',
				target: 'two',
				action: 'drop',
				text: 'Πιάστε το και αφήστε το εδώ.',
				task: { type: 'dropped', where: { pieceId: 'p1', ok: true } },
				retryOn: [{ type: 'dropped', where: { ok: false } }]
			}
		];
		audioMock.hold = true;
		const { screen, wizard } = mountWizard(steps);

		await expect
			.element(screen.getByTestId('wizard-bubble'))
			.toHaveTextContent('Πιάστε το από εδώ και σύρετέ το.');

		wizard.report({ type: 'drag-start', pieceId: 'p1' });
		await expect
			.element(screen.getByTestId('wizard-bubble'))
			.toHaveTextContent('Πιάστε το και αφήστε το εδώ.');
		await expect
			.element(screen.getByTestId('guide-spotlight'))
			.toHaveAttribute('data-target', 'two');
		expect(audioMock.played).not.toContain(COMMON_CLIPS.done[0]);

		wizard.report({ type: 'dropped', ok: false });
		await expect
			.element(screen.getByTestId('wizard-bubble'))
			.toHaveTextContent('Δοκιμάστε ξανά, με την ησυχία σας.');
		expect(audioMock.played).toContain(WIZARD_CLIPS.retry);

		endClip();
		await expect
			.element(screen.getByTestId('wizard-bubble'))
			.toHaveTextContent('Πιάστε το και αφήστε το εδώ.');

		wizard.report({ type: 'dropped', pieceId: 'p1', ok: true });
		await expect
			.element(screen.getByTestId('wizard-bubble'))
			.toHaveTextContent('Συνεχίστε με τον ίδιο τρόπο.');
	});

	it('closes with Κλείσιμο and stops the audio', async () => {
		audioMock.hold = true;
		const { screen } = mountWizard([
			{ id: 'one', target: 'one', action: 'press', task: { type: 'hit' } }
		]);
		await expect.element(screen.getByTestId('wizard-bubble')).toBeVisible();
		const button = screen.getByTestId('wizard-close');
		expect(button.element().className).toContain('pointer-events-auto');
		expect(screen.getByTestId('wizard-bubble').element().className).toContain(
			'pointer-events-none'
		);
		const stopsBefore = audioMock.stops;
		await button.click();
		await expect.element(screen.getByTestId('wizard-bubble')).not.toBeInTheDocument();
		expect(audioMock.stops).toBeGreaterThan(stopsBefore);
	});
});

describe('ClickLesson wizard integration', () => {
	it('opens by itself at level new and keeps the target clickable', async () => {
		localProgress.skill = { level: 'new', cleanAtSet: 0, snoozedAtClean: null };
		const onComplete = vi.fn();
		const screen = render(ClickLesson, {
			lesson: makeClickLesson({ targetCount: 3, timeLimit: 45, theme: 'default' }),
			onComplete,
			onBack: vi.fn()
		} as never);

		await expect.element(screen.getByTestId('wizard-bubble')).toBeVisible();
		await expect
			.element(screen.getByTestId('guide-spotlight'))
			.toHaveAttribute('data-target', 'click-target');
		const target = screen.getByRole('button', { name: 'CLICK' });
		expect(target.element().getAttribute('data-wizard-target')).toBe('click-target');

		await target.click();
		await expect.element(screen.getByText(/1\/3/)).toBeInTheDocument();
		await expect
			.element(screen.getByTestId('wizard-bubble'))
			.toHaveTextContent('Συνεχίστε με τον ίδιο τρόπο.');
		expect(onComplete).not.toHaveBeenCalled();
	});

	it('reports the same score with the wizard closed at familiar and open at new', async () => {
		localProgress.skill = { level: 'familiar', cleanAtSet: 0, snoozedAtClean: null };
		const familiarComplete = vi.fn();
		const first = render(ClickLesson, {
			lesson: makeClickLesson({ targetCount: 1, timeLimit: 45, theme: 'default' }),
			onComplete: familiarComplete,
			onBack: vi.fn()
		} as never);

		await expect.element(first.getByTestId('wizard-bubble')).not.toBeInTheDocument();
		await first.getByRole('button', { name: 'CLICK' }).click();
		await vi.waitFor(() => expect(familiarComplete).toHaveBeenCalled(), { timeout: 3500 });
		first.unmount();

		localProgress.skill = { level: 'new', cleanAtSet: 0, snoozedAtClean: null };
		const newComplete = vi.fn();
		const second = render(ClickLesson, {
			lesson: makeClickLesson({ targetCount: 1, timeLimit: 45, theme: 'default' }),
			onComplete: newComplete,
			onBack: vi.fn()
		} as never);

		await expect.element(second.getByTestId('wizard-bubble')).toBeVisible();
		await second.getByRole('button', { name: 'CLICK' }).click();
		await vi.waitFor(() => expect(newComplete).toHaveBeenCalled(), { timeout: 3500 });
		expect(newComplete.mock.calls[0][0]).toBe(familiarComplete.mock.calls[0][0]);
	});
});
