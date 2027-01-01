import { expect, test, type Page } from '@playwright/test';

test.skip(process.env.E2E_STATIC !== '1', 'static-only');

const LEVEL_STORAGE_KEY = 'ilp-skill-v1';
const DEVICE_STORAGE_KEY = 'ilp-device-v1';
const PROGRESS_STORAGE_KEY = 'ilp-progress-v1';

async function seed(page: Page, values: Record<string, string>) {
	await page.goto('/');
	await page.evaluate((entries) => {
		localStorage.clear();
		for (const [key, value] of entries) localStorage.setItem(key, value);
	}, Object.entries(values));
	await page.reload();
}

test('a new learner sees the starter card and closed folds, and reload keeps the level', async ({
	page
}) => {
	await page.goto('/');
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('button', { name: /Υπολογιστής Windows/ }).click();
	await expect(dialog).toContainText('Πόσο εξοικειωμένος νιώθεις;');
	await expect(
		dialog.getByText('Διάλεξε πώς θέλεις να ξεκινήσεις. Μπορείς να αλλάξεις επίπεδο αργότερα.')
	).toBeVisible();
	await dialog.getByRole('button', { name: /^Ξεκινώ τώρα/ }).click();
	await expect(dialog).toBeHidden();

	await expect(page.getByTestId('starter-continue')).toBeVisible();
	await expect(page.getByTestId('resume-continue')).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Ας ξεκινήσουμε' })).toBeVisible();
	const allLessons = page
		.locator('details')
		.filter({ has: page.locator('summary', { hasText: 'Όλα τα μαθήματα' }) });
	await expect(allLessons).toHaveCount(1);
	await expect(allLessons).toHaveJSProperty('open', false);
	await expect(page.getByText('Περισσότερα μαθήματα')).toHaveCount(0);

	const stored = await page.evaluate((key) => localStorage.getItem(key), LEVEL_STORAGE_KEY);
	expect(JSON.parse(stored!)).toEqual({ level: 'new', cleanAtSet: 0, snoozedAtClean: null });

	await page.reload();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByTestId('starter-continue')).toBeVisible();
	await expect(page.getByText('Διάλεξε το επίπεδό σου')).toHaveCount(0);
	await expect(page.getByText('Επίπεδο:')).toBeVisible();
	const reloaded = await page.evaluate(
		(key) => JSON.parse(localStorage.getItem(key) ?? 'null'),
		LEVEL_STORAGE_KEY
	);
	expect(reloaded).toMatchObject({ level: 'new' });
});

test('«Παράλειψη» stores the device and leaves no skill level behind', async ({ page }) => {
	await page.goto('/');
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('button', { name: /Υπολογιστής Windows/ }).click();
	await expect(dialog).toContainText('Πόσο εξοικειωμένος νιώθεις;');
	await dialog.getByRole('button', { name: 'Παράλειψη' }).click();
	await expect(dialog).toBeHidden();

	const storage = await page.evaluate(
		(keys) => {
			return {
				device: localStorage.getItem(keys.device),
				skill: localStorage.getItem(keys.skill)
			};
		},
		{ device: DEVICE_STORAGE_KEY, skill: LEVEL_STORAGE_KEY }
	);
	expect(storage.device).toBe('windows');
	expect(storage.skill).toBeNull();

	await expect(page.getByTestId('resume-continue')).toBeVisible();
	await page.reload();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	const afterReload = await page.evaluate((key) => localStorage.getItem(key), LEVEL_STORAGE_KEY);
	expect(afterReload).toBeNull();
});

test('«Πίσω» returns to the device question without saving', async ({ page }) => {
	await page.goto('/');
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('button', { name: /Υπολογιστής Windows/ }).click();
	await expect(dialog).toContainText('Πόσο εξοικειωμένος νιώθεις;');
	await expect(dialog).toContainText('Υπολογιστής Windows');
	await dialog.getByRole('button', { name: 'Πίσω' }).click();
	await expect(dialog.getByRole('button', { name: /Υπολογιστής Windows/ })).toBeFocused();
	await expect(dialog).toContainText('Τι θέλεις να μάθεις');
	const storage = await page.evaluate(
		(keys) => {
			return {
				device: localStorage.getItem(keys.device),
				skill: localStorage.getItem(keys.skill)
			};
		},
		{ device: DEVICE_STORAGE_KEY, skill: LEVEL_STORAGE_KEY }
	);
	expect(storage).toEqual({ device: null, skill: null });
});

test('a returning visitor with only a device and progress sees the full home page', async ({
	page
}) => {
	await seed(page, {
		[DEVICE_STORAGE_KEY]: 'windows',
		[PROGRESS_STORAGE_KEY]: JSON.stringify({
			'module1-lesson1': {
				completed: true,
				score: 100,
				completedAt: '2026-12-01T10:00:00.000Z'
			}
		})
	});

	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByTestId('resume-continue')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Διαδίκτυο & Επικοινωνία' })).toBeVisible();
	await expect(page.getByText('Όλα τα μαθήματα')).toHaveCount(0);
	await expect(page.getByText('Περισσότερα μαθήματα')).toHaveCount(0);
	await expect(page.getByText('Διάλεξε το επίπεδό σου')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Αλλαγή επιπέδου' })).toBeVisible();
});

test('five clean lessons show the level-up banner, and «Όχι τώρα» stays closed after reload', async ({
	page
}) => {
	await seed(page, {
		[DEVICE_STORAGE_KEY]: 'windows',
		[LEVEL_STORAGE_KEY]: JSON.stringify({ level: 'new', cleanAtSet: 0, snoozedAtClean: null }),
		[PROGRESS_STORAGE_KEY]: JSON.stringify(cleanProgress(5))
	});

	await expect(page.getByRole('heading', { name: 'Τα πας πολύ ωραία!' })).toBeVisible();
	await expect(page.getByText(/Έχεις κάνει ήδη 5 ασκήσεις/)).toBeVisible();

	await page.getByRole('button', { name: 'Όχι τώρα' }).click();
	await expect(page.getByRole('heading', { name: 'Τα πας πολύ ωραία!' })).toHaveCount(0);
	const snoozed = await page.evaluate(
		(key) => JSON.parse(localStorage.getItem(key) ?? 'null'),
		LEVEL_STORAGE_KEY
	);
	expect(snoozed).toEqual({ level: 'new', cleanAtSet: 0, snoozedAtClean: 5 });

	await page.reload();
	await expect(page.getByRole('heading', { name: 'Τα πας πολύ ωραία!' })).toHaveCount(0);
	await expect(page.getByText(/Έχεις κάνει ήδη 5 ασκήσεις/)).toHaveCount(0);
});

test('«Ναι, δείξε μου» raises the level and confirms it on screen', async ({ page }) => {
	await seed(page, {
		[DEVICE_STORAGE_KEY]: 'windows',
		[LEVEL_STORAGE_KEY]: JSON.stringify({ level: 'new', cleanAtSet: 0, snoozedAtClean: null }),
		[PROGRESS_STORAGE_KEY]: JSON.stringify(cleanProgress(5))
	});

	await page.getByRole('button', { name: 'Ναι, δείξε μου' }).click();
	await expect(page.getByRole('status').filter({ hasText: 'Έτοιμο!' })).toHaveText(
		'Έτοιμο! Τώρα βλέπεις περισσότερα μαθήματα.'
	);
	const accepted = await page.evaluate(
		(key) => JSON.parse(localStorage.getItem(key) ?? 'null'),
		LEVEL_STORAGE_KEY
	);
	expect(accepted).toMatchObject({ level: 'beginner' });
});

test('shared links open without the onboarding dialog', async ({ page }) => {
	await page.goto('/playground');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Ελεύθερη Εξάσκηση' })).toBeVisible();

	await page.goto('/');
	await expect(page.getByRole('dialog')).toBeVisible();
});

function cleanProgress(count: number): Record<string, unknown> {
	return Object.fromEntries(
		Array.from({ length: count }, (_, index) => [
			`module1-lesson${index + 1}`,
			{
				completed: true,
				score: 100,
				attempts: 1,
				completedAt: '2026-12-01T10:00:00.000Z'
			}
		])
	);
}
