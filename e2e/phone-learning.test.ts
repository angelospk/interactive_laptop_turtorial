import { expect, test, type Page } from '@playwright/test';

test.skip(process.env.E2E_STATIC !== '1', 'Public site with device-local progress');

async function chooseWindows(page: Page) {
	await page.addInitScript(() => {
		localStorage.setItem('ilp-device-v1', 'windows');
		localStorage.setItem(
			'ilp-skill-v1',
			JSON.stringify({ level: 'new', cleanAtSet: 0, snoozedAtClean: null })
		);
	});
}

test.describe('first visit on a phone', () => {
	test.use({
		hasTouch: true,
		isMobile: true,
		viewport: { width: 320, height: 568 },
		userAgent:
			'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'
	});
	test('starts with touch examples and leaves the suggested device for the learner to confirm', async ({
		page
	}) => {
		await page.goto('/');
		const start = page.getByTestId('phone-start');
		await expect(start.getByRole('link', { name: /Πρώτη δοκιμή/ })).toBeInViewport();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		expect(await page.evaluate(() => localStorage.getItem('ilp-device-v1'))).toBeNull();
		await expect(start.getByRole('link', { name: /Στέλνω μήνυμα/ })).toHaveAttribute(
			'href',
			'/modules/iphone/send-viber'
		);
		await page.getByRole('button', { name: /Μαθήματα για iPhone/ }).tap();
		await page
			.getByRole('dialog')
			.getByRole('button', { name: /Κινητό Android/ })
			.tap();
		await expect(start.getByRole('link', { name: /Στέλνω μήνυμα/ })).toHaveAttribute(
			'href',
			'/modules/android/send-viber'
		);
		await start.getByRole('link', { name: /Μεγαλώνω τα γράμματα/ }).tap();
		await expect(page.locator('[data-coach-current]')).toBeInViewport();
		await page.locator('[data-coach-current]').tap();
		await expect(page.locator('[data-coach-current]')).toContainText('Μέγεθος');
		await page.goto('/');
		await expect(start.getByRole('link', { name: /Συνέχεια/ })).toHaveAttribute(
			'href',
			'/modules/android/font-size'
		);
	});
	test('a large-print choice is fully visible above the phone navigation bar', async ({ page }) => {
		await page.goto('/modules/iphone/assistant-alarm');
		await page.addStyleTag({ content: 'html {font-size:20px!important}' });
		const target = page.locator('[data-coach-current]');
		await target.tap();
		await expect(target).toContainText('ξυπνητήρι');
		await expect
			.poll(() =>
				target.evaluate((el) => {
					const b = el.getBoundingClientRect();
					const nav = document.querySelector('[data-guide="phone-home"]')?.getBoundingClientRect();
					const middle = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
					return !!nav && b.bottom <= nav.top && !!middle && el.contains(middle);
				})
			)
			.toBe(true);
	});
});

test.describe('on a phone', () => {
	test.use({
		hasTouch: true,
		isMobile: true,
		viewport: { width: 375, height: 720 },
		userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36'
	});
	test.beforeEach(async ({ page }) => chooseWindows(page));
	test('free practice on a phone teaches touch and leaves recorded progress alone', async ({
		page
	}) => {
		await page.goto('/');
		await page.getByRole('link', { name: 'Πρώτη δοκιμή με το δάχτυλο' }).tap();
		const practice = page.getByTestId('touch-practice');
		await expect(practice).toBeVisible();
		await expect(page.getByTestId('tab-keyboard')).toHaveCount(0);
		await practice.getByRole('button', { name: 'Δευτέρα' }).tap();
		await expect(practice.getByRole('status')).toContainText('Πατήσατε «Δευτέρα»');
		await practice.getByRole('button', { name: 'Σάββατο' }).tap();
		const invitation = page.getByTestId('sample-event');
		const size = () => invitation.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
		const before = await size();
		await practice.getByRole('button', { name: 'Μεγάλωμα κειμένου' }).tap();
		expect(await size()).toBeGreaterThan(before);
		await practice.getByRole('button', { name: 'Ξανά από την αρχή' }).tap();
		await expect(practice.getByRole('button', { name: 'Δευτέρα' })).toBeFocused();
		expect(
			await page.evaluate(() =>
				Object.keys(JSON.parse(localStorage.getItem('ilp-progress-v1') ?? '{}'))
			)
		).toHaveLength(0);
	});
	test('offers real touch actions first, even if the course selected was Windows', async ({
		page
	}) => {
		await page.goto('/');
		const start = page.getByTestId('phone-start');
		await expect(start).toBeVisible();
		await expect(start.getByRole('link', { name: /Απαντώ σε email/ })).toHaveAttribute(
			'href',
			'/modules/android/mail-reply'
		);
		await start.getByRole('link', { name: /Στέλνω μήνυμα στο Viber/ }).tap();
		await expect(page).toHaveURL(/\/android\/send-viber/);
		await expect(page.getByTestId('computer-preview')).toHaveCount(0);
		await expect(page.locator('[data-coach-current]')).toBeInViewport();
		await page.locator('[data-coach-current]').tap();
		await expect(page.getByText('Ελένη (κόρη)', { exact: true }).first()).toBeVisible();
		await page.locator('[data-coach-current]').tap();
		await page.getByRole('textbox', { name: 'Γράψε μήνυμα' }).fill('Καλημέρα!');
		const send = page.getByRole('button', { name: 'Αποστολή', exact: true });
		await expect(send).toHaveAttribute('data-coach-current', '');
		await send.tap();
		await expect(page.locator('#lesson-result-title')).toBeVisible();
	});

	test('sets expectations before entering a computer topic', async ({ page }) => {
		await page.goto('/modules/module2');
		await expect(page.getByTestId('computer-module')).toContainText('υπολογιστή');
		const language = page.locator('a[href$="/language-switch"]').first();
		await expect(language).toContainText('Παράδειγμα εδώ');
		await expect(language).not.toContainText('Alt');
		await language.tap();
		await expect(page.getByTestId('computer-preview')).toBeVisible();
		await expect(page.getByRole('link', { name: 'Στέλνω μήνυμα στο Viber' })).toHaveAttribute(
			'href',
			'/modules/android/send-viber'
		);
	});

	test('checks understanding without keyboard instructions or a false completion', async ({
		page
	}) => {
		await page.goto('/modules/module2/language-switch');
		const preview = page.getByTestId('computer-preview');
		await expect(preview).toBeVisible();
		await expect(page.locator('.lesson-runner')).toHaveCount(0);
		await expect(preview).not.toContainText('Alt');
		await preview.getByRole('button', { name: /EN ·/ }).tap();
		await expect(preview.getByRole('status')).toContainText('λατινικά');
		await preview.getByRole('button', { name: /ΕΛ ·/ }).tap();
		await expect(preview.getByRole('status')).toContainText('Σωστά');
		await page.getByTestId('computer-handoff').locator('summary').tap();
		await expect(page.getByTestId('lesson-number')).toHaveText('206');
		expect(
			await page.evaluate(
				() => localStorage.getItem('ilp-progress-v1')?.includes('module2-lesson6') ?? false
			)
		).toBe(false);
		await preview.getByRole('button', { name: /Άνοιγμα άσκησης/ }).tap();
		await expect(page.locator('.lesson-runner')).toHaveAttribute('data-ready', 'true');
		await expect(preview).toHaveCount(0);
	});

	test('lets a learner check and cancel a simulated dictation before sending, without a microphone', async ({
		page
	}) => {
		const requests: string[] = [];
		await page.exposeFunction('recordMicRequest', () => requests.push('mic'));
		await page.addInitScript(() => {
			if (navigator.mediaDevices) {
				navigator.mediaDevices.getUserMedia = async () => {
					await (
						window as Window & typeof globalThis & { recordMicRequest(): Promise<void> }
					).recordMicRequest();
					throw new DOMException('Denied', 'NotAllowedError');
				};
			}
		});
		await page.goto('/modules/module13/gemini-plan');
		const chat = page.getByTestId('ai-chat');
		const mic = chat.getByRole('button', { name: 'Δοκιμή υπαγόρευσης χωρίς μικρόφωνο' });
		await mic.tap();
		await expect(chat.getByText(/Το μικρόφωνο είναι κλειστό/)).toBeVisible();
		await chat.getByRole('button', { name: 'Επιστροφή χωρίς αλλαγή' }).tap();
		await expect(chat.getByRole('textbox')).toHaveValue('');
		await mic.tap();
		await chat.getByRole('button', { name: 'Κρατώ 19:00' }).tap();
		await expect(chat.getByText(/Η υπαγόρευση άλλαξε την ώρα/)).toBeVisible();
		await chat.getByRole('button', { name: 'Διορθώνω σε 09:00' }).tap();
		await expect(chat.getByRole('textbox')).toHaveValue(/09:00/);
		await expect(chat.getByText(/Βήμα 1 από 4/)).toBeVisible();
		await chat.getByRole('button', { name: 'Αποστολή στην άσκηση' }).tap();
		await expect(chat.getByText(/Βήμα 2 από 4/)).toBeVisible();
		expect(requests).toEqual([]);
	});

	test('does not redirect a touch-friendly AI or safety lesson to a computer', async ({ page }) => {
		for (const id of [
			'module13/gemini-plan',
			'module10/scam-spotter-sms',
			'health/read-sms-code'
		]) {
			await page.goto('/modules/' + id);
			await expect(page.locator('.lesson-runner')).toHaveAttribute('data-ready', 'true');
			await expect(page.getByTestId('computer-preview')).toHaveCount(0);
		}
	});
});

test('a narrow computer can look up the public lesson number and start normally', async ({
	page
}) => {
	await chooseWindows(page);
	await page.setViewportSize({ width: 430, height: 760 });
	await page.goto('/');
	await page.locator('#lesson-finder-input').fill('206');
	const result = page.getByTestId('lesson-finder').getByRole('link');
	await expect(result).toHaveCount(1);
	await result.click();
	await expect(page).toHaveURL(/\/module2\/language-switch/);
	await expect(page.locator('.lesson-runner')).toHaveAttribute('data-ready', 'true');
	await expect(page.getByTestId('computer-preview')).toHaveCount(0);
});
