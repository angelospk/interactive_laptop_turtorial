import { expect, test, type Page } from '@playwright/test';

test.skip(process.env.E2E_STATIC !== '1', 'Guides on the account-free site');

async function guide(page: Page, id: string) {
	await page.addInitScript(() => {
		localStorage.setItem('ilp-device-v1', 'windows');
		localStorage.setItem(
			'ilp-skill-v1',
			JSON.stringify({ level: 'beginner', cleanAtSet: 0, snoozedAtClean: null })
		);
		localStorage.setItem('guide-muted', '1');
	});
	await page.goto('/modules/' + id + '/guide');
	await expect(page.locator('.lesson-runner')).toHaveAttribute('data-ready', 'true');
	await page.getByRole('button', { name: 'Ξεκινάμε' }).click();
	await page.getByRole('button', { name: 'Πάμε!' }).click();
}
async function step(page: Page, index: number, total: number, target: string) {
	await expect(page.getByText('Βήμα ' + index + ' από ' + total, { exact: false })).toBeVisible({
		timeout: 12_000
	});
	await expect(page.getByTestId('guide-spotlight')).toHaveAttribute('data-target', target);
	return page.locator('[data-guide="' + target + '"]:visible').first();
}

test('the mail guide accepts completed replies and a demo attachment', async ({ page }) => {
	test.setTimeout(75_000);
	await guide(page, 'module6');
	await (await step(page, 1, 7, 'taskbar-email')).click();
	const list = await step(page, 2, 7, 'email-list');
	await list.getByText('Εκδρομή το Σάββατο', { exact: true }).click();
	for (const [index, target, recipient] of [
		[3, 'email-reply', 'eleni@example.gr'],
		[4, 'email-forward', 'giannis@example.gr']
	] as const) {
		const action = await step(page, index, 7, target);
		await action.click();
		const form = page.locator('form[data-guide="' + target + '"]');
		if (index === 3) await expect(form.locator('input')).toHaveValue(recipient);
		else await form.locator('input').fill(recipient);
		await form.locator('textarea').fill(index === 3 ? 'Θα έρθω' : 'Δες την πρόσκληση.');
		await form.getByRole('button', { name: 'Αποστολή', exact: true }).click();
	}
	await (await step(page, 5, 7, 'email-delete')).click();
	await (await step(page, 6, 7, 'email-compose')).click();
	await page.locator('[data-guide="email-attach"]').click();
	await page.getByRole('button', { name: /Εκδρομή.pdf/ }).click();
	const compose = await step(page, 7, 7, 'email-compose');
	await compose.getByRole('textbox', { name: 'Προς', exact: true }).fill('eleni@example.gr');
	await compose.getByRole('textbox', { name: 'Θέμα' }).fill('Εκδρομή');
	await compose
		.getByRole('textbox', { name: 'Κείμενο μηνύματος' })
		.fill('Σου στέλνω το πρόγραμμα.');
	await compose.locator('[data-guide="email-send"]').click();
	await expect(page.getByRole('heading', { name: 'Ξέρατε 7 από τα 7' })).toBeVisible({
		timeout: 12_000
	});
});

test('skipping the inbox opens the example without awarding the skipped answers', async ({
	page
}) => {
	test.setTimeout(60_000);
	await guide(page, 'module6');
	for (const [i, key] of [
		'taskbar-email',
		'email-list',
		'email-reply',
		'email-forward',
		'email-delete',
		'email-compose',
		'email-compose'
	].entries()) {
		const target = await step(page, i + 1, 7, key);
		await expect(target).toBeVisible();
		if (i === 2) {
			await page.getByRole('button', { name: 'Βοήθεια', exact: true }).click();
			await page.getByRole('button', { name: 'Πίσω στην οδηγία', exact: true }).click();
			await expect(target).toBeVisible();
		}
		await page.getByRole('button', { name: 'Παράλειψη', exact: true }).click();
	}
	await expect(page.getByRole('heading', { name: 'Ξέρατε 0 από τα 7' })).toBeVisible({
		timeout: 12_000
	});
});

for (const platform of ['android', 'iphone']) {
	test(`${platform} guide separates an SMS, private Viber chat and family photo`, async ({
		page
	}) => {
		test.setTimeout(75_000);
		await guide(page, platform);
		const button = (name: string | RegExp) =>
			page.getByRole('button', { name, exact: typeof name === 'string' });
		const send = async (text: string) => {
			await page.getByRole('textbox', { name: 'Γράψε μήνυμα' }).fill(text);
			await button('Αποστολή').click();
			await expect(page.getByText(text)).toBeVisible();
		};
		for (const [i, key] of ['phone-screen', 'app-phone', 'phone-screen', 'phone-home'].entries()) {
			await step(page, i + 1, 17, key);
			await button(i === 0 ? 'Δεν το ξέρω' : 'Παράλειψη').click();
		}
		await (await step(page, 5, 17, 'app-messages')).click();
		await button(/Συνομιλία με Ελένη/).click();
		await send('Τα λέμε στις δέκα.');
		await step(page, 6, 17, 'phone-screen');
		await send('Δεύτερο SMS.');
		await expect(button('Παράλειψη')).toBeEnabled();
		await page.locator('[data-guide="phone-home"]:visible').first().click();
		await page.locator('[data-guide="app-viber"]:visible').first().click();
		await button(/Συνομιλία με Γιώργο/).click();
		await send('Γεια σου Γιώργο!');
		await step(page, 6, 17, 'phone-screen');
		await button('Πίσω στις συνομιλίες').click();
		await button(/Συνομιλία με Ελένη/).click();
		await send('Τα λέμε στο Viber.');
		await step(page, 7, 17, 'phone-screen');
		await button('Πίσω στις συνομιλίες').click();
		await button(/Συνομιλία με Οικογένεια/).click();
		await send('Απλό μήνυμα στην ομάδα.');
		await step(page, 7, 17, 'phone-screen');
		await button('Φωτογραφίες').click();
		await button('Θάλασσα με ιστιοφόρο').click();
		await expect(page.getByText(/Προς.*Οικογένεια/)).toBeVisible();
		await button(/Αποστολή φωτογραφίας/).click();
		await step(page, 8, 17, 'phone-home');
	});
}
