import { expect, test, type Page } from '@playwright/test';

test.skip(process.env.E2E_STATIC !== '1', 'static-only');

const DAY = 86_400_000;
const recent = new Date(Date.now() - 2 * DAY - 3_600_000).toISOString();

const seededProgress = {
	'module1-lesson2': {
		completed: true,
		score: 60,
		attempts: 2,
		completedAt: recent,
		lastAttemptAt: recent,
		durationMs: 50 * 60_000,
		source: null
	},
	'module1-lesson3': {
		completed: false,
		attempts: 1,
		lastAttemptAt: recent,
		durationMs: 15 * 60_000,
		source: null
	},
	'module1-lesson4': {
		completed: true,
		score: 100,
		attempts: 1,
		completedAt: recent,
		lastAttemptAt: recent,
		durationMs: 15 * 60_000,
		source: null
	}
};

async function seedStorage(page: Page, progress: Record<string, unknown> | null) {
	await page.addInitScript((data) => {
		try {
			// A chosen device keeps the first-run dialog out of the way.
			localStorage.setItem('ilp-device-v1', 'windows');
			if (data === null) localStorage.removeItem('ilp-progress-v1');
			else localStorage.setItem('ilp-progress-v1', JSON.stringify(data));
		} catch {
			// Storage blocked: the page still has to render its empty state.
		}
	}, progress);
}

test.describe('helper insights on /synergos', () => {
	test('seeded progress shows stats and stuck cards under the hero, and opens the right lesson', async ({
		page
	}) => {
		await seedStorage(page, seededProgress);
		await page.goto('/synergos');

		const hero = page.getByRole('heading', { name: 'Τι να κάνετε μαζί τώρα' });
		const insightsHeading = page.getByRole('heading', { name: 'Πώς τα πάει' });
		await expect(hero).toBeVisible();
		await expect(insightsHeading).toBeVisible();
		const heroBox = await hero.boundingBox();
		const insightsBox = await insightsHeading.boundingBox();
		expect(heroBox!.y).toBeLessThan(insightsBox!.y);

		await expect(page.getByTestId('insight-lessons')).toHaveText(/^2 από \d+$/);
		await expect(page.getByTestId('insight-average')).toHaveText('80%');
		await expect(page.getByTestId('insight-practice')).toHaveText('1 ώρα και 20 λεπτά');
		await expect(page.getByTestId('insight-last')).toHaveText('πριν από 2 μέρες');
		await expect(page.getByTestId('helper-device-note')).toContainText('σε αυτή τη συσκευή');

		// Real struggle first: lesson3 is unfinished, lesson2 has a low score on 2 attempts.
		const cards = page.getByTestId('stuck-card');
		await expect(cards).toHaveCount(2);
		await expect(cards.nth(0)).toHaveAttribute('data-lesson-id', 'module1-lesson3');
		await expect(cards.nth(1)).toHaveAttribute('data-lesson-id', 'module1-lesson2');
		await expect(cards.nth(0).getByTestId('stuck-reason')).toHaveText(
			'Το ξεκίνησε ξανά, αλλά δεν το ολοκλήρωσε.'
		);
		await expect(cards.nth(1).getByTestId('stuck-reason')).toHaveText(
			'Το έχει δοκιμάσει 2 φορές και ακόμα δυσκολεύεται.'
		);
		await expect(cards.nth(0).getByTestId('stuck-advice')).toHaveText(
			'Αφήστε το χέρι να ξεκουραστεί στο τραπέζι. Πρώτα αργά, μετά πιο γρήγορα.'
		);
		// The lesson already offered by the hero above is not repeated.
		await expect(page.getByTestId('stuck-open-module1-lesson1')).toHaveCount(0);

		await page.getByTestId('stuck-open-module1-lesson3').click();
		await expect(page).toHaveURL('/modules/module1/double-click-chests');
	});

	test('fresh storage shows only the no-progress message explaining the device', async ({
		page
	}) => {
		await seedStorage(page, null);
		await page.goto('/synergos');

		await expect(page.getByTestId('helper-empty')).toHaveText(
			'Δεν υπάρχει ακόμα πρόοδος σε αυτή τη συσκευή. Ανοίξτε τη σελίδα στη συσκευή όπου γίνονται τα μαθήματα.'
		);
		await expect(page.getByTestId('insight-lessons')).toHaveCount(0);
		await expect(page.getByTestId('stuck-card')).toHaveCount(0);
		await expect(page.getByRole('heading', { name: 'Πού χρειάζεται βοήθεια' })).toHaveCount(0);
	});

	test('progress with no struggle shows the reassuring no-difficulty message', async ({ page }) => {
		await seedStorage(page, {
			'module1-lesson4': {
				completed: true,
				score: 100,
				attempts: 1,
				completedAt: recent,
				lastAttemptAt: recent,
				durationMs: 30_000,
				source: null
			}
		});
		await page.goto('/synergos');

		await expect(page.getByTestId('helper-no-stuck')).toHaveText(
			'Δεν βλέπουμε κάπου δυσκολία. Συνεχίστε με το μάθημα που προτείνουμε πιο πάνω.'
		);
		await expect(page.getByTestId('insight-practice')).toHaveText('λιγότερο από 1 λεπτό');
		await expect(page.getByTestId('stuck-card')).toHaveCount(0);
	});

	test('printing still gives the full report', async ({ page }) => {
		await seedStorage(page, seededProgress);
		await page.goto('/synergos');
		await expect(page.getByRole('heading', { name: 'Πώς τα πάει' })).toBeVisible();

		await page.emulateMedia({ media: 'print' });
		await expect(page.getByRole('heading', { name: 'Τα πρώτα βήματα' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Πού χρειάζεται βοήθεια' })).toBeVisible();
	});
});
