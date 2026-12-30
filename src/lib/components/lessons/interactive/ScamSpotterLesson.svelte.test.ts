import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ScamSpotterLesson from './ScamSpotterLesson.svelte';

const lesson = {
	id: 'scam-1',
	lessonType: 'scam-spotter',
	config: {
		cards: [
			{
				channel: 'sms',
				from: 'ELTA',
				body: 'Πληρώστε 1,20€ για το δέμα σας',
				isScam: true,
				redFlags: ['Άγνωστος σύνδεσμος'],
				explanation: 'Τα ΕΛΤΑ δεν ζητούν πληρωμή με SMS.'
			}
		]
	}
} as never;

// The score used to be reported 1.4s after the result appeared, so any way of
// leaving in that window — Back here, or the lesson runner's Next/Previous —
// lost it. It is reported the moment the drill is finished.
test('the score is reported the moment the drill is finished, once', async () => {
	const onComplete = vi.fn();
	const onBack = vi.fn();
	const screen = render(ScamSpotterLesson, { lesson, onComplete, onBack });
	await screen.getByRole('button', { name: /Απάτη$/ }).click();
	await screen.getByRole('button', { name: 'Ολοκλήρωση' }).click();
	expect(onComplete).toHaveBeenCalledExactlyOnceWith(100);
	await screen.getByRole('button', { name: 'Επιστροφή στις ασκήσεις' }).click();

	expect(onComplete).toHaveBeenCalledExactlyOnceWith(100);
	expect(onBack).toHaveBeenCalledOnce();
	await new Promise((resolve) => setTimeout(resolve, 1600));
	expect(onComplete).toHaveBeenCalledOnce();
});

// «Δείξτε μου πώς» looks at the message first, then at the answers, and stays on
// screen without covering either.
test('the helper shows the message, then the answers', async () => {
	const screen = render(ScamSpotterLesson, { lesson, onComplete: vi.fn(), onBack: vi.fn() });
	await screen.getByRole('button', { name: 'Δείξτε μου πώς' }).click();
	const spotlight = screen.getByTestId('guide-spotlight');
	await expect.element(spotlight).toHaveAttribute('data-target', 'scam-message');

	await screen.getByRole('button', { name: 'Το είδα' }).click();
	await expect.element(spotlight).toHaveAttribute('data-target', 'scam-verdict');

	// Closed half-way and opened again, it starts from the message.
	await screen.getByTestId('wizard-close').click();
	await screen.getByRole('button', { name: 'Δείξτε μου πώς' }).click();
	await screen.getByRole('button', { name: 'Το είδα' }).click();

	await screen.getByRole('button', { name: /Απάτη$/ }).click();
	await expect.element(screen.getByText('Σημάδια που το προδίδουν:')).toBeVisible();
});

test('a link inside the text is shown once, in place', async () => {
	const link = 'elta-gr.info/telos';
	const withLink = {
		id: 'scam-2',
		config: {
			cards: [
				{
					channel: 'sms',
					from: '+30 698 0000000 (άγνωστος)',
					body: `Πληρώστε εδώ: ${link} σήμερα`,
					link,
					isScam: true,
					redFlags: ['Άγνωστος σύνδεσμος'],
					explanation: 'Απάτη.'
				}
			]
		}
	} as never;
	const screen = render(ScamSpotterLesson, {
		lesson: withLink,
		onComplete: vi.fn(),
		onBack: vi.fn()
	});
	const text = screen.getByTestId('device-sms').element().textContent ?? '';
	expect(text.split(link)).toHaveLength(2);
	expect(text).toContain(`Πληρώστε εδώ: ${link} σήμερα`);
	expect(text).toContain('άγνωστος');
});
