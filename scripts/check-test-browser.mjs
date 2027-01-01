// Check the browser that both Playwright and Vitest use before the full build.
import { chromium } from 'playwright';

try {
	const browser = await chromium.launch();
	await browser.close();
} catch (error) {
	console.error('Chromium could not start. Run "bunx playwright install chromium" and retry.');
	console.error(error.message);
	process.exitCode = 1;
}
