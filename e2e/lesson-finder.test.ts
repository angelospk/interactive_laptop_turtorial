import { expect, test } from '@playwright/test';

test.skip(process.env.E2E_STATIC !== '1', 'Uses the public site with local progress');

test('a new learner can find another device’s lessons without opening the catalogue', async ({
	page
}) => {
	await page.goto('/');
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('button', { name: /Κινητό Android/ }).click();
	await dialog.getByTestId('skill-level-new').click();
	const finder = page.getByTestId('lesson-finder');
	const input = finder.getByRole('textbox', { name: 'Τι θέλετε να κάνετε;' });
	await finder.getByRole('button', { name: 'Email' }).click();
	const first = finder.getByRole('link').first();
	await expect(first).toHaveAttribute('href', '/modules/android/mail-reply');
	await finder.getByText('Όλα τα αποτελέσματα', { exact: false }).click();
	await expect(finder.locator('a[href="/modules/iphone/mail-reply"]')).toBeVisible();
	await input.fill('άγνωστηλέξη');
	await expect(finder.getByRole('status')).toContainText('Δεν βρήκα μάθημα');
	await finder.getByRole('button', { name: 'Καθαρισμός αναζήτησης' }).click();
	await expect(input).toBeFocused();
	await input.fill('Chat GPT');
	await expect(first).toHaveAttribute('href', '/modules/module13/chatgpt-email');
	await first.click();
	await expect(page).toHaveURL(/\/modules\/module13\/chatgpt-email\/?$/);
});

test('large print fits on a narrow phone and prioritises the phone course', async ({ browser }) => {
	const page = await browser.newPage({
		viewport: { width: 320, height: 568 },
		hasTouch: true,
		isMobile: true,
		userAgent:
			'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'
	});
	try {
		await page.goto('/');
		await expect(page.getByTestId('phone-start')).toBeVisible();
		await page.addStyleTag({ content: 'html {font-size:20px!important}' });
		const finder = page.getByTestId('lesson-finder');
		await finder.getByRole('button', { name: 'Wi-Fi' }).tap();
		await expect(finder.getByRole('link').first()).toHaveAttribute(
			'href',
			'/modules/iphone/connect-wifi'
		);
		expect(
			await finder.evaluate(
				(el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth
			)
		).toBe(true);
	} finally {
		await page.close();
	}
});
