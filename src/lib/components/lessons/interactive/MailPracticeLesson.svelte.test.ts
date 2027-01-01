import { userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MailPracticeLesson from './MailPracticeLesson.svelte';

function setup(variant: 'android' | 'ios') {
	const lesson = {
		id: 'mail-' + variant,
		moduleId: variant,
		lessonType: 'mail-practice',
		titleKey: 'mail_practice',
		difficulty: 'beginner',
		config: {
			variant,
			prompt: 'Βρείτε το μήνυμα της Ελένης για τις φωτογραφίες και απαντήστε της.'
		}
	} as never;
	const onComplete = vi.fn();
	const screen = render(MailPracticeLesson, { lesson, onComplete, onBack: vi.fn() });
	function coach() {
		const scroller = screen.container.querySelector<HTMLElement>('.lesson-content')!;
		expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth + 1);
		const targets = screen.container.querySelectorAll<HTMLElement>('[data-coach]:not([disabled])');
		expect(targets.length).toBe(1);
		expect(targets[0].dataset.coach).toBeTruthy();
		return targets[0];
	}
	const click = (name: RegExp) => screen.getByRole('button', { name }).click();
	return { screen, onComplete, coach, click };
}

describe('MailPracticeLesson', () => {
	it.each(['android', 'ios'] as const)(
		'guides every step in %s, including recovery',
		async (variant) => {
			const { screen, onComplete, coach, click } = setup(variant);
			screen.container.style.width = variant === 'ios' ? '240px' : '360px';
			screen.container.style.zoom = variant === 'ios' ? '1.5' : '1';
			expect(coach().textContent).toContain('Ελένη');
			await click(/Πέτρος/);
			expect(coach().textContent).toContain('Εισερχόμενα');
			await click(/Εισερχόμενα/);
			coach().focus();
			await userEvent.keyboard('{Enter}');
			expect(coach().textContent).toContain('Στοιχεία');
			await click(/Στοιχεία/);
			await expect.element(screen.getByText(/Από.*eleni@example.test/)).toBeVisible();
			await expect.element(screen.getByText(/Προς.*alex@example.test/)).toBeVisible();
			if (variant === 'ios') {
				expect(coach().textContent).toContain('Επιλογές');
				await click(/Επιλογές/);
			}
			await click(/Προώθηση/);
			await expect.element(screen.getByText(/Η «Προώθηση»/)).toBeVisible();
			expect(coach().textContent).toContain('Απάντηση');
			await click(/^Απάντηση$/);
			await click(/Έλεγχος/);
			expect(coach().dataset.coachAction).toBe('type');
			await click(/Βάλτε το παράδειγμα/);
			expect(coach().textContent).toContain('Έλεγχος');
			await click(/Έλεγχος/);
			expect(coach().textContent).toContain('Αποστολή');
			await click(/Αλλαγή/);
			const field = screen.getByRole('textbox');
			await expect.element(field).toHaveValue('Μου άρεσαν πολύ, ευχαριστώ!');
			await field.fill('Ευχαριστώ!');
			await click(/Έλεγχος/);
			await expect.element(screen.getByText('Ευχαριστώ!', { exact: true })).toBeVisible();
			await click(/Αποστολή/);
			await expect
				.element(screen.getByRole('heading', { name: /Το μήνυμα στάλθηκε/ }))
				.toBeVisible();
			expect(onComplete).not.toHaveBeenCalled();
			expect(coach().textContent).toContain('Ολοκλήρωση');
			await click(/Ολοκλήρωση/);
			expect(onComplete).toHaveBeenCalledExactlyOnceWith(100);
		}
	);
});
