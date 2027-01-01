import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import BrowserApp from './BrowserApp.svelte';
import type { LearnerDevice } from '$lib/lessons/shortcuts';
// Real styles, so the toolbar test measures the real layout.
import '../../../routes/layout.css';

/**
 * The zoom and find lessons told the learner to press "Ctrl+" but only reacted
 * to clicks on two small grey icons, so the keyboard did nothing in the lesson
 * and a Mac learner's ⌘+ zoomed the real browser instead.
 */
const mount = (goal: string, device: LearnerDevice, active = true) => {
	const onAction = vi.fn();
	const screen = render(BrowserApp, { config: { goal }, onAction, device, active } as never);
	return { screen, onAction };
};

const press = (init: KeyboardEventInit) => {
	const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
	window.dispatchEvent(event);
	return event;
};

describe('BrowserApp keyboard shortcuts', () => {
	it('zooms in with ⌘ + on a Mac and keeps the real browser from zooming', () => {
		const { onAction } = mount('zoom-page', 'mac');
		const event = press({ key: '=', metaKey: true });
		expect(onAction).toHaveBeenCalledWith('zoom-page', { direction: 'in' });
		expect(event.defaultPrevented).toBe(true);
	});

	it('zooms out with Ctrl - on Windows, and accepts the numpad +', () => {
		const { onAction } = mount('zoom-page', 'windows');
		press({ key: '-', ctrlKey: true });
		expect(onAction).toHaveBeenCalledWith('zoom-page', { direction: 'out' });
		press({ key: '+', ctrlKey: true });
		expect(onAction).toHaveBeenCalledWith('zoom-page', { direction: 'in' });
	});

	it('ignores the modifier the learner’s keyboard does not use', () => {
		const { onAction } = mount('zoom-page', 'mac');
		const event = press({ key: '=', ctrlKey: true });
		expect(onAction).not.toHaveBeenCalled();
		expect(event.defaultPrevented).toBe(false);
	});

	it('does nothing while the window is minimised', () => {
		const { onAction } = mount('zoom-page', 'mac', false);
		press({ key: '=', metaKey: true });
		expect(onAction).not.toHaveBeenCalled();
	});

	it('leaves the keyboard alone in lessons about something else', () => {
		const { onAction } = mount('download-file', 'mac');
		const event = press({ key: '=', metaKey: true });
		expect(onAction).not.toHaveBeenCalled();
		expect(event.defaultPrevented).toBe(false);
	});

	it('stops listening once the window is gone', () => {
		const { screen, onAction } = mount('zoom-page', 'mac');
		screen.unmount();
		press({ key: '=', metaKey: true });
		expect(onAction).not.toHaveBeenCalled();
	});

	it('⌘F puts the cursor in the find field without finishing the lesson', async () => {
		const { screen, onAction } = mount('find-on-page', 'mac');
		const event = press({ key: 'f', metaKey: true });
		expect(event.defaultPrevented).toBe(true);
		await expect.element(screen.getByPlaceholder('Αναζήτηση στη σελίδα...')).toHaveFocus();
		expect(onAction).not.toHaveBeenCalled();
	});

	// Size is checked in e2e/lesson-layout.test.ts: the stylesheet is not loaded here.
	it('names the zoom buttons for a screen reader, not only a tooltip', async () => {
		const { screen } = mount('zoom-page', 'mac');
		for (const name of ['Μεγέθυνση', 'Σμίκρυνση']) {
			await expect.element(screen.getByRole('button', { name })).toBeVisible();
		}
	});
});

/**
 * The module5 guide pointed its download, zoom and find steps at the whole page:
 * those controls only appeared in their own lessons, so there was nothing to see.
 */
describe('BrowserApp guide showcase', () => {
	const showcase = () => {
		const onAction = vi.fn();
		const screen = render(BrowserApp, {
			config: { initialTabs: ['home', 'news.gr'], guideShowcase: true },
			onAction
		} as never);
		return { screen, onAction };
	};
	const target = (name: string) => document.querySelector(`[data-guide="${name}"]`);

	it('puts the download, zoom and find controls on screen, each with its own target', () => {
		const { screen } = showcase();
		for (const name of ['download', 'zoom', 'find']) expect(target(name), name).not.toBeNull();
		screen.unmount();
	});

	it('keeps them hidden in an ordinary browser window', () => {
		const screen = render(BrowserApp, { config: {}, onAction: vi.fn() } as never);
		for (const name of ['download', 'zoom', 'find']) expect(target(name), name).toBeNull();
		screen.unmount();
	});

	it('the zoom buttons really zoom the page, within limits', async () => {
		const { screen } = showcase();
		const level = screen.getByTestId('zoom-level');
		await expect.element(level).toHaveTextContent('100%');
		await screen.getByRole('button', { name: 'Μεγέθυνση' }).click();
		await expect.element(level).toHaveTextContent('110%');
		for (let i = 0; i < 12; i++) await screen.getByRole('button', { name: 'Σμίκρυνση' }).click();
		await expect.element(level).toHaveTextContent('50%');
	});

	it('find tells how often the word is on the page', async () => {
		const { screen, onAction } = showcase();
		await screen.getByPlaceholder('Αναζήτηση στη σελίδα...').fill('google');
		await screen.getByRole('button', { name: 'Εύρεση' }).click();
		await expect.element(screen.getByRole('status')).toHaveTextContent(/Βρέθηκε \d+ φορ/);
		expect(onAction).toHaveBeenCalledWith('find-on-page', { term: 'google' });
		await screen.getByPlaceholder('Αναζήτηση στη σελίδα...').fill('ανύπαρκτη');
		await screen.getByRole('button', { name: 'Εύρεση' }).click();
		await expect.element(screen.getByRole('status')).toHaveTextContent('Δεν βρέθηκε');
	});

	it('answers the zoom and find shortcuts, so the real browser does not', () => {
		const { screen } = showcase();
		expect(press({ key: '=', ctrlKey: true }).defaultPrevented).toBe(true);
		expect(press({ key: 'f', ctrlKey: true }).defaultPrevented).toBe(true);
		screen.unmount();
	});
});

// On a 390px phone the toolbar is ~366px wide and the zoom-in button stuck out
// past its right edge, cut off.
describe('BrowserApp toolbar on a narrow screen', () => {
	for (const width of [340, 366, 1000]) {
		it(`keeps the zoom-in button inside a ${width}px browser`, async () => {
			const { screen } = mount('zoom-page', 'windows');
			screen.container.style.cssText = `width: ${width}px;`;
			const root = screen.container;
			const zoomIn = screen.getByRole('button', { name: 'Μεγέθυνση' }).element();
			const address = root.querySelector<HTMLElement>('[data-guide="address-bar"]')!;
			await expect
				.poll(() => zoomIn.getBoundingClientRect().right)
				.toBeLessThanOrEqual(root.getBoundingClientRect().right);
			// The address bar stays usable: wide enough to read a short address.
			expect(address.getBoundingClientRect().width).toBeGreaterThanOrEqual(200);
		});
	}
});

/**
 * The AI chat page sat after the «search» branch, and chatgpt.com counted as a
 * search page, so the AI lesson never showed its chat box.
 */
describe('BrowserApp AI assistant page', () => {
	it('opens the AI chat for a chatgpt.com tab, and reports the question', async () => {
		const onAction = vi.fn();
		const screen = render(BrowserApp, {
			config: { goal: 'type-ai-question', initialTabs: ['chatgpt.com'] },
			onAction
		} as never);
		const box = screen.getByPlaceholder('Γράψτε την ερώτησή σας...');
		await expect.element(box).toBeVisible();
		await box.fill('Πώς ανανεώνω την ταυτότητά μου;');
		await screen.getByRole('button', { name: 'Αποστολή ερώτησης' }).click();
		expect(onAction).toHaveBeenCalledWith('type-ai-question', {
			message: 'Πώς ανανεώνω την ταυτότητά μου;'
		});
	});

	it('opens the AI chat for a gemini.google.com tab, not a Google search', async () => {
		const screen = render(BrowserApp, {
			config: { initialTabs: ['gemini.google.com'] },
			onAction: vi.fn()
		} as never);
		await expect.element(screen.getByPlaceholder('Γράψτε την ερώτησή σας...')).toBeVisible();
	});

	it('opens the AI chat when the learner types chatgpt.com in the address bar', async () => {
		const screen = render(BrowserApp, { config: {}, onAction: vi.fn() } as never);
		const bar = screen.getByPlaceholder('Πληκτρολογήστε μια διεύθυνση Web');
		await bar.fill('chatgpt.com');
		(bar.element() as HTMLInputElement).dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
		);
		await expect.element(screen.getByPlaceholder('Γράψτε την ερώτησή σας...')).toBeVisible();
	});
});

describe('BrowserApp bank page', () => {
	it('opens the bank login for a mybank.gr tab', async () => {
		render(BrowserApp, { config: { initialTabs: ['mybank.gr'] }, onAction: vi.fn() } as never);
		await vi.waitFor(() =>
			expect(document.querySelector('[data-guide="bank-login"]')).not.toBeNull()
		);
	});

	it('says which page the address opened, so a guide can wait for the bank', async () => {
		const onAction = vi.fn();
		const screen = render(BrowserApp, { config: {}, onAction } as never);
		const bar = screen.getByPlaceholder('Πληκτρολογήστε μια διεύθυνση Web');
		await bar.fill('mybank.gr');
		(bar.element() as HTMLInputElement).dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
		);
		expect(onAction).toHaveBeenCalledWith(
			'navigate',
			expect.objectContaining({ page: 'banking', isSecure: true })
		);
	});
});

const openBrowser = (initialTabs: string[] = ['home'], width = 900) => {
	const onAction = vi.fn();
	const screen = render(BrowserApp, { config: { initialTabs }, onAction } as never);
	screen.container.style.cssText = `width: ${width}px; height: 620px;`;
	return { screen, onAction };
};
const goTo = async (screen: ReturnType<typeof openBrowser>['screen'], address: string) => {
	const bar = screen.getByRole('textbox', { name: 'Γραμμή διευθύνσεων' });
	await bar.fill(address);
	(bar.element() as HTMLInputElement).dispatchEvent(
		new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
	);
	return bar;
};

/** The privacy lesson says «μενού → Ρυθμίσεις → Απόρρητο»: every menu entry was disabled. */
describe('BrowserApp menu', () => {
	it('leads to the privacy settings', async () => {
		const { screen, onAction } = openBrowser();
		await screen.getByRole('button', { name: 'Μενού' }).click();
		await screen.getByRole('button', { name: 'Ρυθμίσεις' }).click();
		await screen.getByRole('button', { name: 'Απόρρητο και ασφάλεια' }).click();
		expect(onAction).toHaveBeenLastCalledWith('open-privacy-settings', {});
		await expect.element(screen.getByRole('checkbox')).toBeVisible();
	});

	it('closes with Escape', async () => {
		const { screen } = openBrowser();
		const menu = screen.getByRole('button', { name: 'Μενού' });
		await menu.click();
		press({ key: 'Escape' });
		await expect.element(menu).toHaveAttribute('aria-expanded', 'false');
	});
});

describe('BrowserApp pages', () => {
	it('a weather search shows the city, and its result opens the weather page', async () => {
		const { screen, onAction } = openBrowser();
		await screen.getByRole('textbox', { name: 'Αναζήτηση στο Google' }).fill('καιρός Θεσσαλονίκη');
		await screen.getByRole('button', { name: 'Αναζήτηση Google' }).click();
		expect(onAction).toHaveBeenCalledWith('search', { query: 'καιρός Θεσσαλονίκη' });
		await expect.element(screen.getByText('Βροχή', { exact: true })).toBeVisible();
		await screen.getByRole('button', { name: /^weather\.gr/ }).click();
		await expect.element(screen.getByRole('heading', { name: 'Καιρός' })).toBeVisible();
		await expect
			.element(screen.getByRole('textbox', { name: 'Γραμμή διευθύνσεων' }))
			.toHaveValue('weather.gr');
	});

	it('the address follows Back and the open tab', async () => {
		const { screen } = openBrowser(['news.gr', 'gov.gr']);
		const bar = screen.getByRole('textbox', { name: 'Γραμμή διευθύνσεων' });
		await expect.element(bar).toHaveValue('news.gr');
		await screen.getByRole('button', { name: 'Gov.gr' }).click();
		await expect.element(bar).toHaveValue('gov.gr');
		await goTo(screen, 'weather.gr');
		await screen.getByRole('button', { name: 'Πίσω' }).click();
		await expect.element(bar).toHaveValue('gov.gr');
	});

	it('reads «Gov.gr», as a phone keyboard writes it, as gov.gr', async () => {
		const { screen, onAction } = openBrowser();
		await goTo(screen, ' Gov.gr ');
		expect(onAction).toHaveBeenLastCalledWith(
			'navigate',
			expect.objectContaining({ url: 'gov.gr', page: 'gov' })
		);
	});

	it('an unknown address explains itself and offers pages that open', async () => {
		const { screen } = openBrowser();
		await goTo(screen, 'skroutz.gr');
		await expect.element(screen.getByText('Αυτή η σελίδα δεν ανοίγει εδώ')).toBeVisible();
		await screen.getByRole('button', { name: 'news.gr' }).click();
		await expect.element(screen.getByRole('heading', { name: 'Ειδήσεις 24/7' })).toBeVisible();
	});

	it('a page that is not secure says so, and leads back', async () => {
		const { screen } = openBrowser(['news.gr']);
		await goTo(screen, 'http://win-prize.example.com');
		await expect
			.element(screen.getByRole('button', { name: /Μη ασφαλής σύνδεση/ }))
			.toHaveTextContent('Μη ασφαλής');
		await screen.getByRole('button', { name: 'Επιστροφή σε ασφαλή σελίδα' }).click();
		await expect.element(screen.getByRole('heading', { name: 'Ειδήσεις 24/7' })).toBeVisible();
	});

	it('a news title opens its article', async () => {
		const { screen } = openBrowser(['news.gr']);
		await screen.getByRole('button', { name: /ύποπτο email/ }).click();
		await expect.element(screen.getByText(/ολόκληρη τη διεύθυνση/)).toBeVisible();
		await screen.getByRole('button', { name: 'Όλες οι ειδήσεις' }).click();
		await expect.element(screen.getByRole('button', { name: /Λαϊκή αγορά/ })).toBeVisible();
	});

	it('the declaration names the missing field, then shows the document', async () => {
		const { screen, onAction } = openBrowser(['gov.gr']);
		await screen.getByRole('button', { name: 'Υπεύθυνη Δήλωση' }).click();
		await screen.getByLabelText('Ονοματεπώνυμο').fill('Μαρία Παπαδοπούλου');
		await screen.getByRole('button', { name: 'Έκδοση' }).click();
		await expect.element(screen.getByRole('alert')).toHaveTextContent('ΑΦΜ');
		await screen.getByLabelText('ΑΦΜ').fill('123456789');
		await screen.getByRole('button', { name: 'Έκδοση' }).click();
		expect(onAction).toHaveBeenLastCalledWith('gov-submit', {
			name: 'Μαρία Παπαδοπούλου',
			afm: '123456789'
		});
		await expect.element(screen.getByText('Το έγγραφο εκδόθηκε')).toBeVisible();
	});
});

describe('BrowserApp bookmarks and find', () => {
	it('a bookmark appears under the address bar and opens its page', async () => {
		const { screen, onAction } = openBrowser();
		await goTo(screen, 'gov.gr');
		await screen.getByRole('button', { name: 'Προσθήκη στα Αγαπημένα' }).click();
		expect(onAction).toHaveBeenLastCalledWith('bookmark', { url: 'gov.gr' });
		await goTo(screen, 'news.gr');
		await screen
			.getByRole('group', { name: 'Γραμμή Αγαπημένων' })
			.getByRole('button', { name: 'Gov.gr' })
			.click();
		await expect.element(screen.getByRole('heading', { name: 'gov.gr' })).toBeVisible();
	});

	it('find marks the word on the page, also without accents', async () => {
		const screen = render(BrowserApp, {
			config: { initialTabs: ['news.gr'], guideShowcase: true },
			onAction: vi.fn()
		} as never);
		await screen.getByPlaceholder('Αναζήτηση στη σελίδα...').fill('ειδησεις');
		await screen.getByRole('button', { name: 'Εύρεση' }).click();
		await expect.element(screen.getByRole('status')).toHaveTextContent(/Βρέθηκε \d+/);
		const marks = [...(CSS.highlights.get('browser-find') as unknown as Set<Range>)];
		expect(marks.map(String)).toContain('Ειδήσεις');
	});
});

describe('BrowserApp targets', () => {
	for (const width of [340, 900]) {
		it(`are 44px and inside a ${width}px window`, () => {
			const screen = render(BrowserApp, {
				config: { initialTabs: ['home', 'news.gr'], guideShowcase: true },
				onAction: vi.fn()
			} as never);
			screen.container.style.cssText = `width: ${width}px; height: 620px;`;
			const edge = screen.container.getBoundingClientRect().right;
			const buttons = [...screen.container.querySelectorAll('button')].filter(
				(el) => el.getBoundingClientRect().width > 0
			);
			expect(buttons.length).toBeGreaterThan(10);
			for (const el of buttons) {
				const box = el.getBoundingClientRect();
				const name = el.getAttribute('aria-label') ?? el.textContent ?? '';
				expect(box.height, name).toBeGreaterThanOrEqual(44);
				if (!el.closest('[data-guide="tabs"]')) expect(box.right, name).toBeLessThanOrEqual(edge);
			}
		});
	}
});

it('fills the star of a bookmarked page', async () => {
	const screen = render(BrowserApp, {
		config: { initialTabs: ['gov.gr'] },
		onAction: vi.fn()
	} as never);
	const star = screen.getByRole('button', { name: 'Προσθήκη στα Αγαπημένα' });
	await star.click();
	await expect.element(star).toHaveAttribute('aria-pressed', 'true');
	expect(star.element().querySelector('svg')!.classList.contains('fill-amber-400')).toBe(true);
});

describe('practice browser guidance', () => {
	function setup(config: Record<string, unknown>) {
		const onAction = vi.fn();
		const screen = render(BrowserApp, { config, onAction } as never);
		const target = () => {
			const controls = screen.container.querySelectorAll<HTMLElement>('[data-coach]');
			expect(controls).toHaveLength(1);
			expect(controls[0].matches(':disabled')).toBe(false);
			return controls[0];
		};
		return { screen, onAction, target };
	}
	it('does not count the transfer before checking the example, and supports corrections', async () => {
		const { screen, onAction, target } = setup({ goal: 'make-transfer', targetUrl: 'mybank.gr' });
		expect(target().dataset.coach).toContain('mybank.gr');
		await screen.getByRole('textbox', { name: 'Γραμμή διευθύνσεων' }).fill('mybank.gr');
		await screen.getByRole('button', { name: 'Μετάβαση στη διεύθυνση' }).click();
		expect(target().dataset.coach).toContain('demo');
		const press = async (name: string) => screen.getByRole('button', { name, exact: true }).click();
		await press('Σύνδεση');
		await expect.element(screen.getByRole('alert')).toHaveTextContent(/στοιχεία της άσκησης/);
		await press('Συμπλήρωση παραδείγματος');
		expect(target().textContent).toContain('Σύνδεση');
		await press('Σύνδεση');
		expect(target().id).toBe('bank-recipient');
		await press('Συμπλήρωση παραδείγματος');
		await screen.getByRole('spinbutton').fill('-1');
		await press('Έλεγχος μεταφοράς');
		await expect.element(screen.getByRole('alert')).toHaveTextContent('50 €');
		expect(target().id).toBe('bank-amount');
		await screen.getByRole('spinbutton').fill('50');
		await press('Έλεγχος μεταφοράς');
		expect(target().textContent).toContain('Επιβεβαίωση');
		await press('Διόρθωση');
		expect(onAction).not.toHaveBeenCalledWith('bank-transfer', expect.anything());
		await press('Έλεγχος μεταφοράς');
		await press('Επιβεβαίωση στην άσκηση');
		expect(onAction).toHaveBeenLastCalledWith('bank-transfer', {
			amount: 50,
			recipient: 'Μαρία Παπαδοπούλου'
		});
	});
	it('can recover when a learner chooses a different menu', async () => {
		const { screen, target, onAction } = setup({ goal: 'open-privacy-settings' });
		expect(target().getAttribute('aria-label')).toBe('Μενού');
		await screen.getByRole('button', { name: 'Μενού' }).click();
		expect(target().textContent).toContain('Ρυθμίσεις');
		await screen.getByRole('button', { name: 'Ρυθμίσεις' }).click();
		expect(target().textContent).toContain('Απόρρητο');
		await screen.getByRole('button', { name: 'Απόρρητο και ασφάλεια' }).click();
		expect(onAction).toHaveBeenCalledWith('open-privacy-settings', {});
	});
});
