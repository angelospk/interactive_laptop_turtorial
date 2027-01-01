import { module5Guide } from '../src/lib/guides/module5';
import { expect, test, type Page } from '@playwright/test';

async function walkBrowserGuide(page: Page, skip: Set<string>) {
	const { steps } = module5Guide;
	const address = page.locator('[data-guide="address-bar"] input');
	async function visit(url: string) {
		await address.fill(url);
		await address.press('Enter');
	}

	for (const [index, step] of steps.entries()) {
		await expect(page.getByText(`Βήμα ${index + 1} από ${steps.length}`)).toBeVisible({
			timeout: 15000
		});
		await expect(page.getByTestId('guide-spotlight')).toHaveAttribute('data-target', step.target);
		const target = page.locator(`[data-guide="${step.target}"]`);
		await expect(target).toBeVisible();
		if (!step.task) {
			await page
				.getByRole('button', { name: skip.has(step.id) ? 'Δεν το ξέρω' : /Το ξέρω/ })
				.click();
		} else if (skip.has(step.id)) {
			await page.getByRole('button', { name: 'Παράλειψη' }).click();
		} else {
			switch (step.id) {
				case 'tabs':
					await page.getByRole('button', { name: 'Βοήθεια', exact: true }).click();
					await expect(page.getByText(/Αφήστε το Χ/)).toBeVisible();
					await target.getByText('Ειδήσεις', { exact: true }).click();
					break;
				case 'new-tab':
				case 'close-tab':
				case 'history':
					await target.click();
					break;
				case 'search':
					await target.locator('input').fill('καιρός');
					await target.locator('input').press('Enter');
					break;
				case 'address-bar':
					await visit('news.gr');
					break;
				case 'bookmark':
					await visit('gov.gr');
					await target.click();
					break;
				case 'page':
					await target.getByRole('button', { name: 'Λήψη' }).click();
					break;
				case 'zoom':
					await target.getByRole('button', { name: 'Μεγέθυνση' }).click();
					break;
				case 'find':
					await target.locator('input').fill('Google');
					await target.getByRole('button', { name: 'Εύρεση' }).click();
					break;
				default:
					throw new Error(`Missing guide action for ${step.id}`);
			}
		}
	}
}

test('unknown guide answers request practice even after earlier real completions', async ({
	page
}) => {
	test.setTimeout(120_000);
	await page.goto('/login');
	await page.fill('#username', `guide_practice_${Date.now()}`);
	await page.getByRole('button', { name: /Σύνδεση \/ Δημιουργία/ }).click();
	await expect(page).toHaveURL('/');
	const picker = page.getByRole('dialog').filter({ hasText: 'Τι θέλεις να μάθεις' });
	await picker.getByRole('button', { name: /Υπολογιστής Windows/ }).click();
	await expect(picker).toBeHidden();
	// Use the browser's signed session, as the lesson runner does. The standalone
	// request client omits the Secure cookie on a local HTTP production preview.
	await page.evaluate(async () => {
		for (let i = 1; i <= 12; i++) {
			const response = await fetch('/api/lessons/complete', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ lessonId: `module5-lesson${i}`, score: 100 })
			});
			if (!response.ok) throw new Error(`Could not complete lesson ${i} (${response.status})`);
		}
	});
	await page.evaluate(() => localStorage.setItem('guide-muted', '1'));
	await page.goto('/modules/module5/guide');
	await page.getByRole('button', { name: 'Ξεκινάμε' }).click();
	await page.getByRole('button', { name: 'Πάμε!' }).click();
	await walkBrowserGuide(page, new Set(['close-tab', 'page', 'zoom']));
	await page.getByRole('button', { name: 'Συνέχεια' }).click();
	await page.getByRole('button', { name: /Επόμενο Μάθημα/ }).click();
	await expect(page).toHaveURL(/\/modules\/module5\/close-tab/);
	await page.reload();
	// SSR buttons are visible before hydration: retry the interaction until it closes a tab.
	await expect(async () => {
		await page.getByRole('button', { name: 'Κλείσιμο καρτέλας', exact: true }).first().click();
		await expect(page.getByRole('button', { name: 'Κλείσιμο καρτέλας', exact: true })).toHaveCount(
			2
		);
	}).toPass({ timeout: 15_000 });
	await page.getByRole('button', { name: /Επόμενο Μάθημα/ }).click();
	await expect(page).toHaveURL(/\/modules\/module5\/download/);
});

// Completing practical steps turns those exercises green,
// and Next after the guide skips straight past them.
test('a guide marks what you know, and Next skips it', async ({ page }) => {
	// Each step with ~2.5s of muted feedback.
	test.setTimeout(120_000);
	await page.goto('/login');
	await page.fill('#username', `guide_${Date.now()}`);
	await page.getByRole('button', { name: /Σύνδεση \/ Δημιουργία/ }).click();
	await expect(page).toHaveURL('/');
	const picker = page.getByRole('dialog').filter({ hasText: 'Τι θέλεις να μάθεις' });
	await picker.getByRole('button', { name: /Υπολογιστής Windows/ }).click();
	await expect(picker).toBeHidden();

	// Silent: the clips "end" after their reading time, which keeps this short.
	await page.evaluate(() => localStorage.setItem('guide-muted', '1'));
	await page.goto('/modules/module5/guide');

	await page.getByRole('button', { name: 'Ξεκινάμε' }).click();
	await page.getByRole('button', { name: 'Πάμε!' }).click();
	await expect(page.getByTestId('guide-spotlight')).toHaveAttribute('data-target', 'tabs');

	await walkBrowserGuide(
		page,
		new Set(['search', 'keywords', 'nav-buttons', 'address-bar', 'bookmark', 'history', 'find'])
	);
	await expect(
		page.getByRole('heading', { name: `Ξέρατε 5 από τα ${module5Guide.steps.length}` })
	).toBeVisible({
		timeout: 15_000
	});
	await page.getByRole('button', { name: 'Συνέχεια' }).click();

	// lesson1 is known, so the next unfinished exercise is lesson2.
	await page.getByRole('button', { name: /Επόμενο Μάθημα/ }).click();
	await expect(page).toHaveURL(/\/modules\/module5\/address-bar/);

	await page.goto('/modules/module5');
	await expect(page.getByText('Το ήξερες')).toHaveCount(5);
});
