import { expect, test } from '@playwright/test';

test.skip(process.env.E2E_STATIC !== '1', 'static-only');

test('in the Playground, «Δείξτε μου πώς» walks through the mouse steps and progress stays empty', async ({
	page
}) => {
	test.setTimeout(90_000);
	await page.addInitScript(() => {
		try {
			localStorage.setItem('ilp-device-v1', 'windows');
			localStorage.removeItem('ilp-progress-v1');
			localStorage.setItem('guide-muted', '1');
		} catch {
			// Storage blocked: the wizard still works from its captions.
		}
	});
	await page.goto('/playground');
	await expect(page.getByTestId('station-click')).toBeVisible();

	await page.getByRole('button', { name: 'Δείξτε μου πώς' }).click();
	const bubble = page.getByTestId('wizard-bubble');
	const spotlight = page.getByTestId('guide-spotlight');
	await expect(bubble).toBeVisible();
	await expect(spotlight).toHaveAttribute('data-target', 'pg-click');

	await page.getByTestId('simple-click-1').click();
	await expect(bubble).toContainText(/Το βήμα ολοκληρώθηκε|Ακριβώς έτσι|Έγινε/, {
		timeout: 20_000
	});
	await expect(spotlight).toHaveAttribute('data-target', 'pg-double-click', { timeout: 20_000 });

	await page.getByTestId('folder-button').dblclick();
	await expect(spotlight).toHaveAttribute('data-target', 'pg-right-click', { timeout: 20_000 });

	await page.getByTestId('right-click-card').click({ button: 'right' });
	await expect(bubble).toContainText('Συνεχίστε με τον ίδιο τρόπο.', { timeout: 20_000 });

	const raw = await page.evaluate(() => localStorage.getItem('ilp-progress-v1'));
	expect(raw === null || raw === '{}').toBe(true);
});
