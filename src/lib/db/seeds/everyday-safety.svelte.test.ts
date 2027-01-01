import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import QuizLesson from '$lib/components/lessons/interactive/QuizLesson.svelte';
import ScamPage from '../../../routes/apates/+page.svelte';
import { govLessons } from './gov-lessons';
import { bankLessons } from './bank-lessons';
import { module10Lessons } from './module10-lessons';

test('recovery is available before practice and the family call can be checked with help', async () => {
	const lesson = module10Lessons.find((l) => l.id === 'module10-lesson14');
	const screen = render(ScamPage, { data: { exercises: [lesson] } } as never);
	await screen.getByText(/Πληρώσατε ήδη/).click();
	await expect.element(screen.getByText(/καλέστε αμέσως την τράπεζα/)).toBeVisible();
	await expect.element(screen.getByText(/αλλάξτε τον από την επίσημη εφαρμογή/)).toBeVisible();
	await expect.element(screen.getByText(/στην Αστυνομία/)).toBeVisible();
	await expect.element(screen.getByText(/Μοιάζει με τη φωνή/)).toBeVisible();
	await screen.getByRole('button', { name: 'Ξεκινήστε' }).click();
	await screen.getByRole('button', { name: 'Δείξτε μου πώς' }).click();
	await screen.getByRole('button', { name: 'Το είδα' }).click();
	await screen.getByRole('button', { name: /Απάτη$/ }).click();
	await expect.element(screen.getByText(/τεχνητή νοημοσύνη/)).toBeVisible();
	await expect.element(screen.getByText(/Καλέστε τον εγγονό σας/)).toBeVisible();
	await screen.getByRole('button', { name: 'Επόμενο' }).click();
	await screen.getByRole('button', { name: /Νόμιμο$/ }).click();
	await screen.getByRole('button', { name: 'Ολοκλήρωση' }).click();
	await screen.getByRole('button', { name: 'Επιστροφή στις ασκήσεις' }).click();
	await expect.element(screen.getByRole('status')).toHaveTextContent('100%');
});

test.each([
	{
		id: 'bank-iris-recipient',
		answers: [/Σταματώ και ελέγχω/, /Το όνομα και όλο το IBAN/, /Κλείνω χωρίς/]
	},
	{
		id: 'gov-wallet-id',
		answers: [/Τον τετράγωνο κωδικό/, /Εγκρίνω στην εφαρμογή/, /Δεν εγκρίνω/]
	},
	{
		id: 'gov-efka-registration',
		answers: [/Βεβαίωση απογραφής \(e-ΕΦΚΑ\)/, /Τους δικούς μου κωδικούς TaxisNet/]
	}
])('$id offers help and accepts each safe choice', async ({ id, answers }) => {
	const lesson = [...bankLessons, ...govLessons].find((l) => l.id === id);
	const onComplete = vi.fn();
	const screen = render(QuizLesson, { lesson, onComplete, onBack: vi.fn() } as never);
	await screen.getByRole('button', { name: 'Δείξτε μου πώς' }).click();
	await expect
		.element(screen.getByTestId('guide-spotlight'))
		.toHaveAttribute('data-target', 'quiz-option');
	for (const [i, name] of answers.entries()) {
		await screen.getByRole('radio', { name }).click();
		await screen.getByRole('button', { name: 'Υποβολή' }).click();
		await screen
			.getByRole('button', { name: i === answers.length - 1 ? 'Τέλος' : 'Επόμενη ερώτηση' })
			.click();
	}
	await vi.waitFor(() => expect(onComplete).toHaveBeenCalledExactlyOnceWith(100), {
		timeout: 3000
	});
});
