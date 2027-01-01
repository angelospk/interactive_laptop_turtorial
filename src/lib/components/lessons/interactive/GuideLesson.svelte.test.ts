import { expect, test, describe, vi, beforeEach, afterEach } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import '../../../../routes/layout.css';
import GuideLesson from './GuideLesson.svelte';

// A watch-only fixture keeps multi-exercise saves and retries independent of
// the practical tasks exercised in GuideLesson.tasks.svelte.test.ts.
vi.mock('$lib/guides', async (importOriginal) => {
	const real = await importOriginal<typeof import('$lib/guides')>();
	return {
		...real,
		guides: {
			module5: {
				...real.guides.module5,
				steps: [
					{ id: 'tabs', target: 'tabs', lessonIds: ['module5-lesson4'] },
					{ id: 'new-tab', target: 'new-tab', lessonIds: ['module5-lesson1'] },
					{ id: 'close-tab', target: 'close-tab', lessonIds: ['module5-lesson5'] },
					{ id: 'nav-buttons', target: 'nav-buttons', lessonIds: ['module5-lesson12'] },
					{ id: 'address-bar', target: 'address-bar', lessonIds: ['module5-lesson2'] },
					{ id: 'search', target: 'search', lessonIds: ['module5-lesson3', 'module5-lesson11'] },
					{ id: 'bookmark', target: 'bookmark', lessonIds: ['module5-lesson6'] },
					{ id: 'history', target: 'history', lessonIds: ['module5-lesson7'] },
					{ id: 'page', target: 'download', lessonIds: ['module5-lesson8'] },
					{ id: 'zoom', target: 'zoom', lessonIds: ['module5-lesson9'] },
					{ id: 'find', target: 'find', lessonIds: ['module5-lesson10'] }
				]
			}
		}
	};
});

const narration = vi.hoisted(() => ({
	hasGuideAudio: vi.fn(() => false),
	preload: vi.fn(),
	stop: vi.fn(),
	dispose: vi.fn(),
	play: vi.fn((_id: string, _caption: string, onEnd: () => void) => setTimeout(onEnd, 0))
}));
vi.mock('$lib/guides/audioManifest', () => narration);

// Every clip "ends" at once, so the tour runs at click speed.
const nav = vi.hoisted(() => ({ invalidate: vi.fn(async () => {}) }));
vi.mock('$app/navigation', () => nav);

vi.mock('$lib/guides/audio', () => ({
	readingMs: () => 0,
	createGuideAudio: () => ({
		...narration,
		setMuted: () => {}
	})
}));

const lesson = {
	id: 'module5-guide',
	moduleId: 'module5',
	lessonKey: 'guide',
	titleKey: 'module5_guide_title',
	descriptionKey: null,
	difficulty: 'beginner',
	orderIndex: 0,
	lessonType: 'guide',
	config: { guideId: 'module5' },
	enabled: true,
	requiredLessonId: null
};

type Screen = ReturnType<typeof render>;
const spotlight = () => document.querySelector('[data-testid="guide-spotlight"]');
const caption = (screen: Screen) => screen.getByTestId('guide-caption');

function mount(onComplete = vi.fn(), onBack = vi.fn()) {
	const screen = render(GuideLesson as never, { lesson, onComplete, onBack } as never);
	return { screen, onComplete, onBack };
}

async function start(screen: Screen) {
	await screen.getByRole('button', { name: 'Ξεκινάμε' }).click();
	await screen.getByRole('button', { name: 'Πάμε!' }).click();
}

describe('GuideLesson', () => {
	let fetchMock: ReturnType<typeof vi.fn>;
	beforeEach(() => {
		vi.clearAllMocks();
		narration.hasGuideAudio.mockReturnValue(false);
		localStorage.removeItem('guide-muted');
		fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ success: true }) }));
		vi.stubGlobal('fetch', fetchMock);
	});
	afterEach(() => vi.unstubAllGlobals());

	test('can explain a non-practical step and return without logging an answer', async () => {
		const { screen } = mount();
		await start(screen);
		const words = caption(screen).element().textContent;
		await screen.getByRole('button', { name: 'Εξηγήστε το' }).click();
		await expect.element(caption(screen)).toHaveTextContent(/Αφήστε το Χ/);
		await screen.getByRole('button', { name: 'Πίσω στην οδηγία' }).click();
		expect(caption(screen).element().textContent).toEqual(words);
		expect(fetchMock).not.toHaveBeenCalled();
	});
	test('starts on a start screen, then the intro, then spotlights the first step', async () => {
		const { screen } = mount();
		await expect.element(screen.getByRole('button', { name: 'Ξεκινάμε' })).toBeInTheDocument();
		expect(spotlight()).toBeNull();
		await screen.getByRole('button', { name: 'Ξεκινάμε' }).click();
		await expect.element(caption(screen)).toHaveTextContent(/\S/);
		await screen.getByRole('button', { name: 'Πάμε!' }).click();
		await expect.element(screen.getByText('Βήμα 1 από 11')).toBeInTheDocument();
		await expect.element(caption(screen)).toHaveTextContent(/καρτέλ/i);
		await vi.waitFor(() => expect(spotlight()?.getAttribute('data-target')).toBe('tabs'));
	});

	test('«Το ξέρω» saves the step’s exercises and moves on by itself', async () => {
		const { screen } = mount();
		await start(screen);
		await screen.getByRole('button', { name: /Το ξέρω/ }).click();
		await expect.element(screen.getByText('Βήμα 2 από 11')).toBeInTheDocument();
		await vi.waitFor(() => expect(spotlight()?.getAttribute('data-target')).toBe('new-tab'));
		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [url, init] = fetchMock.mock.calls[0];
		expect(url).toBe('/api/lessons/guide-answers');
		expect(JSON.parse(init.body)).toEqual({
			guideLessonId: 'module5-guide',
			answers: { 'module5-lesson4': 'known' }
		});
	});

	test('runs to the end: a summary, then Συνέχεια completes the guide', async () => {
		const { screen, onComplete } = mount();
		await start(screen);
		await screen.getByRole('button', { name: /Το ξέρω/ }).click();
		for (let i = 2; i <= 11; i++) {
			await expect.element(screen.getByText(`Βήμα ${i} από 11`)).toBeInTheDocument();
			await screen.getByRole('button', { name: 'Δεν το ξέρω' }).click();
		}
		await expect
			.element(screen.getByRole('heading', { name: 'Ξέρατε 1 από τα 11' }))
			.toBeInTheDocument();
		// Every step stands for at least one exercise (Αναζήτηση for two), so each saves once.
		expect(fetchMock).toHaveBeenCalledTimes(11);
		await screen.getByRole('button', { name: 'Συνέχεια' }).click();
		await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100, expect.any(Array)));
	});

	async function runToEnd(screen: Screen) {
		await start(screen);
		await screen.getByRole('button', { name: /Το ξέρω/ }).click();
		for (let i = 2; i <= 11; i++) {
			await expect.element(screen.getByText(`Βήμα ${i} από 11`)).toBeInTheDocument();
			await screen.getByRole('button', { name: /Το ξέρω/ }).click();
		}
		await expect.element(screen.getByRole('heading', { name: /Ξέρατε/ })).toBeInTheDocument();
	}

	test('Συνέχεια refreshes progress before completing, so Next sees the new green lessons', async () => {
		const { screen, onComplete } = mount();
		await runToEnd(screen);
		await screen.getByRole('button', { name: 'Συνέχεια' }).click();
		await vi.waitFor(() => expect(onComplete).toHaveBeenCalled());
		expect(nav.invalidate).toHaveBeenCalledWith('app:progress');
		expect(nav.invalidate.mock.invocationCallOrder[0]).toBeLessThan(
			onComplete.mock.invocationCallOrder[0]
		);
	});

	test('answers that cannot be saved are named, and Συνέχεια waits until they are', async () => {
		fetchMock.mockImplementation(async () => ({ ok: false, json: async () => ({}) }));
		const { screen, onComplete } = mount();
		await runToEnd(screen);
		await expect.element(screen.getByRole('alert')).toHaveTextContent(/δεν αποθηκεύτηκαν/);
		await screen.getByRole('button', { name: 'Συνέχεια' }).click();
		await expect.element(screen.getByRole('alert')).toHaveTextContent(/δεν αποθηκεύτηκαν/);
		expect(onComplete).not.toHaveBeenCalled();

		fetchMock.mockImplementation(async () => ({ ok: true, json: async () => ({}) }));
		await screen.getByRole('button', { name: 'Συνέχεια' }).click();
		await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100, expect.any(Array)));
	});

	test('a refresh that fails keeps the guide open instead of completing on old progress', async () => {
		nav.invalidate.mockRejectedValueOnce(new Error('offline'));
		const { screen, onComplete } = mount();
		await runToEnd(screen);
		await screen.getByRole('button', { name: 'Συνέχεια' }).click();
		await expect.element(screen.getByRole('alert')).toHaveTextContent(/δεν ανανεώθηκε/);
		expect(onComplete).not.toHaveBeenCalled();
		await screen.getByRole('button', { name: 'Συνέχεια' }).click();
		await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100, expect.any(Array)));
	});

	test('answers that failed are all sent, once, when the network is back', async () => {
		const sent: Record<string, string>[] = [];
		let online = false;
		fetchMock.mockImplementation(async (_url: string, init: { body: string }) => {
			if (online) sent.push(JSON.parse(init.body).answers);
			return { ok: online, json: async () => ({}) };
		});
		const { screen, onComplete } = mount();
		await runToEnd(screen);
		online = true;
		await screen.getByRole('button', { name: 'Συνέχεια' }).click();
		await vi.waitFor(() => expect(onComplete).toHaveBeenCalled());
		const ids = sent.flatMap((answers) => Object.keys(answers));
		expect(ids).toHaveLength(12);
		expect(new Set(ids).size).toBe(12);
		expect(sent.every((answers) => Object.values(answers).every((v) => v === 'known'))).toBe(true);
	});

	test('Συνέχεια waits for a save still in flight, and its retry, before completing', async () => {
		let release!: (res: { ok: boolean; json: () => Promise<object> }) => void;
		const saved: string[] = [];
		fetchMock.mockImplementation(async (_url: string, init: { body: string }) => {
			const ids = Object.keys(JSON.parse(init.body).answers);
			// The last exercise's first attempt hangs, then fails.
			if (ids.includes('module5-lesson10') && !release) {
				return new Promise((resolve) => (release = resolve));
			}
			saved.push(...ids);
			return { ok: true, json: async () => ({}) };
		});
		const { screen, onComplete } = mount();
		await runToEnd(screen);
		await screen.getByRole('button', { name: 'Συνέχεια' }).click();
		await vi.waitFor(() => expect(release).toBeDefined());
		expect(onComplete).not.toHaveBeenCalled();
		release({ ok: false, json: async () => ({}) });
		await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith(100, expect.any(Array)));
		expect(saved.filter((id) => id === 'module5-lesson10')).toHaveLength(1);
		expect(new Set(saved).size).toBe(12);
	});

	test('the start screen holds the keyboard: the demo behind it cannot be tabbed into', async () => {
		const { screen } = mount();
		await expect.element(screen.getByRole('button', { name: 'Ξεκινάμε' })).toHaveFocus();
		expect(document.querySelector('[data-guide="address-bar"]')?.closest('[inert]')).not.toBeNull();
		await screen.getByRole('button', { name: 'Ξεκινάμε' }).click();
		expect(document.querySelector('[data-guide="address-bar"]')?.closest('[inert]')).toBeNull();
	});

	test('the summary takes focus when the tour ends', async () => {
		const { screen } = mount();
		await runToEnd(screen);
		await expect.element(screen.getByRole('heading', { name: /Ξέρατε/ })).toHaveFocus();
	});

	test('what the learner does in the demo stays put from one step to the next', async () => {
		const { screen } = mount();
		await start(screen);
		await screen.getByText('Ειδήσεις', { exact: true }).click();
		await screen.getByRole('button', { name: /Το ξέρω/ }).click();
		await expect.element(screen.getByText('Βήμα 2 από 11')).toBeInTheDocument();
		// Still on the news page: the step change did not reload the demo.
		expect(document.querySelector('[data-guide="search"]')).toBeNull();
	});

	test('a step whose element the learner navigated away from brings the demo back', async () => {
		const { screen } = mount();
		await start(screen);
		// Step 1: the learner opens the news tab, so the Google box of step 6 is gone.
		await screen.getByText('Ειδήσεις', { exact: true }).click();
		expect(document.querySelector('[data-guide="search"]')).toBeNull();
		for (let i = 1; i <= 5; i++) {
			await expect.element(screen.getByText(`Βήμα ${i} από 11`)).toBeInTheDocument();
			await screen.getByRole('button', { name: /Το ξέρω/ }).click();
		}
		await expect.element(screen.getByText('Βήμα 6 από 11')).toBeInTheDocument();
		// The guide first waits a moment for a late target, then resets the demo.
		await vi.waitFor(() => expect(spotlight()?.getAttribute('data-target')).toBe('search'), {
			timeout: 5000
		});
		expect(document.querySelector('[data-guide="search"]')).not.toBeNull();
	});

	test('download, zoom and find each spotlight their own control, not the whole page', async () => {
		const { screen } = mount();
		await start(screen);
		for (let i = 1; i <= 8; i++) {
			await expect.element(screen.getByText(`Βήμα ${i} από 11`)).toBeInTheDocument();
			await screen.getByRole('button', { name: /Το ξέρω/ }).click();
		}
		for (const [i, target] of [
			[9, 'download'],
			[10, 'zoom'],
			[11, 'find']
		] as const) {
			await expect.element(screen.getByText(`Βήμα ${i} από 11`)).toBeInTheDocument();
			await vi.waitFor(() => expect(spotlight()?.getAttribute('data-target')).toBe(target));
			expect(document.querySelector(`[data-guide="${target}"]`)).not.toBeNull();
			if (i < 11) await screen.getByRole('button', { name: /Το ξέρω/ }).click();
		}
	});

	test('no idle help: nothing is timed to speak over a learner who waits', async () => {
		const timers = vi.spyOn(window, 'setTimeout');
		try {
			const { screen } = mount();
			await start(screen);
			await expect.element(caption(screen)).toHaveTextContent(/καρτέλ/i);
			await screen.getByRole('button', { name: /Το ξέρω/ }).click();
			await expect.element(screen.getByText('Βήμα 2 από 11')).toBeInTheDocument();
			// The old watcher armed 30 s and 75 s nudges on every step.
			const long = timers.mock.calls.filter(([, ms]) => (ms ?? 0) >= 30_000);
			expect(long).toEqual([]);
		} finally {
			timers.mockRestore();
		}
	});

	test('the captions stay usable without recordings or misleading sound controls', async () => {
		const { screen } = mount();
		await start(screen);
		await expect.element(caption(screen)).toHaveTextContent(/καρτέλ/i);
		await expect.element(screen.getByText('Μόνο κείμενο')).toBeVisible();
		expect(screen.getByRole('button', { name: /Σίγαση|Ξανά/ }).elements()).toHaveLength(0);
	});

	test('replay works with blocked storage and leaving cancels narration', async () => {
		narration.hasGuideAudio.mockReturnValue(true);
		const blocked = () => {
			throw new Error('blocked');
		};
		const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
		const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
		try {
			const { screen } = mount();
			await start(screen);
			await expect.element(caption(screen)).toHaveTextContent(/καρτέλ/i);
			expect(narration.preload).toHaveBeenCalledWith('common.intro.how');
			await screen.getByRole('button', { name: 'Σίγαση' }).click();
			await screen.getByRole('button', { name: 'Άνοιγμα φωνής' }).click();
			narration.play.mockClear();
			await screen.getByRole('button', { name: 'Ξανά' }).click();
			expect(narration.play).toHaveBeenCalledWith(
				'module5.step.tabs',
				expect.any(String),
				expect.any(Function)
			);
			await screen.getByRole('button', { name: 'Έξοδος' }).click();
			expect(narration.stop).toHaveBeenCalled();
		} finally {
			read.mockRestore();
			write.mockRestore();
		}
	});

	test('at 320px with large text the start, caption and controls fit', async () => {
		const { innerWidth, innerHeight } = window;
		const root = document.documentElement;
		const size = root.style.fontSize;
		try {
			await page.viewport(320, 640);
			root.style.fontSize = '24px';
			const { screen } = mount();
			const checkWidth = () => {
				for (const element of document.querySelectorAll(
					'.controls, .controls button, [data-testid="guide-caption"]'
				)) {
					expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth + 1);
					expect(element.getBoundingClientRect().right).toBeLessThanOrEqual(320);
				}
			};
			checkWidth();
			await start(screen);
			await expect.element(caption(screen)).toHaveTextContent(/καρτέλ/i);
			checkWidth();
		} finally {
			root.style.fontSize = size;
			await page.viewport(innerWidth, innerHeight);
		}
	});

	test('hiding or leaving stops playback and unmount releases it', async () => {
		const { screen } = mount();
		await start(screen);
		const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
		try {
			document.dispatchEvent(new Event('visibilitychange'));
			expect(narration.stop).toHaveBeenCalledOnce();
		} finally {
			hidden.mockRestore();
		}
		window.dispatchEvent(new Event('pagehide'));
		expect(narration.stop).toHaveBeenCalledTimes(2);
		await screen.unmount();
		expect(narration.dispose).toHaveBeenCalledOnce();
	});

	test('the mute button is remembered', async () => {
		narration.hasGuideAudio.mockReturnValue(true);
		const { screen } = mount();
		await screen.getByRole('button', { name: 'Σίγαση' }).click();
		await expect
			.element(screen.getByRole('button', { name: 'Άνοιγμα φωνής' }))
			.toHaveAttribute('aria-pressed', 'true');
		expect(localStorage.getItem('guide-muted')).toBe('1');
	});

	test('Έξοδος leaves at any point', async () => {
		const { screen, onBack } = mount();
		await start(screen);
		await screen.getByRole('button', { name: 'Έξοδος' }).click();
		expect(onBack).toHaveBeenCalled();
	});
});
