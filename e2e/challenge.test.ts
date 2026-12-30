import { expect, test } from '@playwright/test';

test.skip(process.env.E2E_STATIC !== '1', 'static-only');

test('a valid challenge link invites the visitor without onboarding and opens the lesson', async ({
	page
}) => {
	await page.goto('/challenge?challenge=1.module1-lesson2.90.45.zpzOsc-Bzq_OsQ', {
		waitUntil: 'networkidle'
	});

	// A friend's link must open the invitation, not a first-run question.
	await expect(page.getByRole('dialog').filter({ hasText: 'Τι θέλεις να μάθεις' })).toHaveCount(0);
	await expect(
		page.getByRole('heading', {
			name: 'Κάποιος σε προσκάλεσε να δοκιμάσεις αυτό το μάθημα!'
		})
	).toBeVisible();
	await expect(page.getByText('«Βασικό Κλικ»')).toBeVisible();
	await expect(page.getByText('Πρόσκληση από: Μαρία')).toBeVisible();
	await expect(page).not.toHaveURL(/[?&]challenge=/);

	await page.getByRole('link', { name: 'Ας το δοκιμάσω' }).click();
	await expect(page).toHaveURL(/\/modules\/module1\/click-mole$/);
});

test('a damaged challenge link shows the friendly message', async ({ page }) => {
	await page.goto('/challenge?challenge=1.module1-lesson2.101.45', { waitUntil: 'networkidle' });

	await expect(page.getByText('Ο σύνδεσμος δεν άνοιξε σωστά.')).toBeVisible();
	await expect(page.getByText('Δεν πειράζει, μπορείς να ξεκινήσεις από εδώ.')).toBeVisible();
	await page.getByRole('link', { name: 'Δες τα μαθήματα' }).click();
	await expect(page).toHaveURL('/');
});

test('a lesson keeps its active practice time across retry, and the share panel stays in the dialog', async ({
	page
}) => {
	await page.addInitScript(() => localStorage.setItem('ilp-device-v1', 'windows'));
	await page.goto('/modules/module1/click-mole', { waitUntil: 'networkidle' });

	const readProgress = () =>
		page.evaluate(() => JSON.parse(localStorage.getItem('ilp-progress-v1') ?? '{}'));
	const finishLesson = async () => {
		for (let i = 0; i < 10; i++) {
			await page.locator('button.target').click({ force: true });
		}
		await expect(page.getByRole('button', { name: 'Δοκίμασε ξανά' })).toBeVisible({
			timeout: 10_000
		});
	};

	await finishLesson();
	const first = (await readProgress())['module1-lesson2'];
	expect(first.attempts).toBe(1);
	expect(first.durationMs).toBeGreaterThan(0);

	await page.getByRole('button', { name: 'Δοκίμασε ξανά' }).click();
	await expect.poll(async () => (await readProgress())['module1-lesson2']?.completed).toBe(false);

	await finishLesson();
	const second = (await readProgress())['module1-lesson2'];
	expect(second.attempts).toBe(2);
	expect(second.durationMs).toBeGreaterThan(first.durationMs);

	const dialog = page.getByRole('dialog');
	await page.getByRole('button', { name: "Στείλ' το σε κάποιον" }).click();
	const nameInput = dialog.getByRole('textbox', { name: /Το όνομά σου/ });
	await expect(nameInput).toBeVisible();
	await nameInput.focus();
	for (let i = 0; i < 10; i++) {
		await page.keyboard.press(i % 2 ? 'Shift+Tab' : 'Tab');
		expect(
			await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null)
		).toBe(true);
	}
});
