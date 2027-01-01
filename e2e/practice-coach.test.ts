import { expect, test, type Page } from '@playwright/test';

test.skip(process.env.E2E_STATIC !== '1', 'local progress on the public site');

async function choose(page: Page, level: 'new' | 'beginner' | 'familiar', device = 'windows') {
	await page.addInitScript(
		({ level, device }) => {
			if (window !== window.top) return;
			localStorage.setItem('ilp-device-v1', device);
			localStorage.setItem(
				'ilp-skill-v1',
				JSON.stringify({ level, cleanAtSet: 0, snoozedAtClean: null })
			);
			localStorage.setItem('guide-muted', '1');
		},
		{ level, device }
	);
}
async function practice(page: Page, key: string) {
	await page.goto('/modules/' + key);
	await expect(page.locator('.lesson-runner')).toHaveAttribute('data-ready', 'true');
}
const record = (page: Page) =>
	page.evaluate(() => JSON.parse(localStorage.getItem('ilp-progress-v1') ?? '{}'));

test('a new learner sees one instruction and can reopen unfinished practice without saving a message', async ({
	page
}) => {
	await page.setViewportSize({ width: 360, height: 740 });
	await choose(page, 'new');
	await practice(page, 'module6/reply-email');
	const coach = page.getByTestId('simulation-coach');
	await expect(coach).toContainText('Γιάννης');
	await expect(page.locator('.lesson-bar')).not.toBeVisible();
	expect(await record(page)).toEqual({});
	const target = page.locator('[data-coach-current]');
	await target.click();
	await expect(coach).toContainText('Απάντηση');
	await target.click();
	await expect(coach).toContainText('Γράψτε');
	await target.fill('PRIVATE-PRACTICE-EXAMPLE');
	const progress = await record(page);
	expect(progress['module6-lesson3']).toMatchObject({ inProgress: true, completed: false });
	expect(progress['module6-lesson3']).not.toHaveProperty('requestedHelp');
	expect(progress['module6-lesson3']).not.toHaveProperty('score');
	expect(JSON.stringify(progress)).not.toContain('PRIVATE');
	await page.goto('/');
	const resume = page.getByTestId('starter-continue');
	await expect(resume).toHaveAttribute('href', /module6\/reply-email/);
	await resume.click();
	await expect(coach).toContainText('Γιάννης');
	await expect(page.getByText('PRIVATE-PRACTICE-EXAMPLE')).toHaveCount(0);
});

test('manual help is recorded once, completion clears that flag and needs a real action', async ({
	page
}) => {
	await choose(page, 'beginner');
	await practice(page, 'module3/open-application');
	const coach = page.getByTestId('simulation-coach');
	await expect(coach).toHaveCount(0);
	await page.locator('[data-show-steps]:visible').click();
	await expect(coach).toContainText('Εξερεύνηση');
	expect((await record(page))['module3-lesson1']).toMatchObject({
		requestedHelp: true,
		inProgress: true,
		completed: false
	});
	await page.keyboard.press('Escape');
	await expect(coach).toHaveCount(0);
	await expect(page.locator('[data-show-steps]:visible')).toBeFocused();
	await page.locator('[data-show-steps]:visible').click();
	await page.locator('[data-coach-current]').click();
	await expect(page.locator('#lesson-result-title')).toBeVisible();
	const row = (await record(page))['module3-lesson1'];
	expect(row).toMatchObject({ completed: true, attempts: 1, score: 100 });
	expect(row).not.toHaveProperty('inProgress');
	expect(row).not.toHaveProperty('requestedHelp');
});

test('two separate wrong answers offer help without stealing focus or changing the score', async ({
	page
}) => {
	await choose(page, 'familiar');
	await practice(page, 'module13/chatgpt-email');
	const chat = page.getByTestId('ai-chat');
	await chat.getByRole('button', { name: /Χρήση παραδείγματος/ }).click();
	await chat.getByRole('button', { name: /Αποστολή/ }).click();
	const wrong = chat.getByRole('button', { name: '18:00' });
	const offer = page.getByTestId('help-offer');
	await wrong.click();
	await expect(offer).toHaveCount(0);
	await page.waitForTimeout(500);
	await wrong.click();
	await expect(offer).toBeVisible();
	await expect(wrong).toBeFocused();
	await offer.getByRole('button', { name: 'Όχι τώρα' }).click();
	await wrong.click();
	await expect(offer).toHaveCount(0);
	expect((await record(page))['module13-chatgpt-email']).not.toHaveProperty('score');
});

test('private mode still allows practice and warns when persistence is not available', async ({
	page
}) => {
	const errors: string[] = [];
	page.on('pageerror', (err) => errors.push(err.message));
	await page.addInitScript(() => {
		for (const key of ['localStorage', 'sessionStorage'])
			Object.defineProperty(window, key, {
				get() {
					throw new DOMException('Denied', 'SecurityError');
				}
			});
	});
	await practice(page, 'module3/open-application');
	await page.locator('[data-show-steps]:visible').click();
	await page.locator('[data-coach-current]').click();
	await expect(page.locator('#lesson-result-title')).toBeVisible();
	await expect(page.getByText(/δεν μπόρεσε να αποθηκεύσει/)).toBeVisible();
	expect(errors).toEqual([]);
});

test('the offline Mac choice determines the keyboard shortcuts', async ({ page }) => {
	await choose(page, 'beginner', 'mac');
	await practice(page, 'module5/zoom-page');
	await expect(page.locator('.desktop-instruction')).toContainText('⌘');
	await page.keyboard.press('Meta+Equal');
	await expect(page.locator('#lesson-result-title')).toBeVisible();
});
