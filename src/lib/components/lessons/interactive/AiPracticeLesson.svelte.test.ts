import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { module13Lessons } from '$lib/db/seeds/module13-lessons';
import { dialogues, type AssistantName } from '$lib/lessons/aiPractice';
import type { Lesson } from '$lib/db/schema';
import AiPracticeLesson from './AiPracticeLesson.svelte';

function setup(name: AssistantName) {
	const onComplete = vi.fn();
	const lesson = module13Lessons.find((l) => l.id.startsWith('module13-' + name)) as Lesson;
	const screen = render(AiPracticeLesson, { lesson, onComplete, onBack: vi.fn() });
	const coach = () => {
		const els = screen.container.querySelectorAll<HTMLButtonElement>('[data-coach]');
		expect(els).toHaveLength(1);
		expect(els[0].disabled).toBe(false);
		return els[0];
	};
	const click = (label: string | RegExp) => screen.getByRole('button', { name: label }).click();
	return { screen, coach, click, onComplete };
}

describe('local assistant simulations', () => {
	it.each(['chatgpt', 'gemini'] as const)(
		'previews dictation in %s without recording or sending the text',
		async (name) => {
			const { screen, onComplete, coach, click } = setup(name);
			const scene = dialogues[name];
			const mic = screen.getByRole('button', { name: 'Δοκιμή υπαγόρευσης χωρίς μικρόφωνο' });
			await mic.click();
			expect(coach().textContent).toContain(scene.correct);
			await click(/Κρατώ/);
			await expect.element(screen.getByText(/Η υπαγόρευση άλλαξε/)).toBeVisible();
			await click(/Επιστροφή χωρίς αλλαγή/);
			await expect.element(screen.getByRole('textbox')).toHaveValue('');
			await expect.element(mic).toHaveFocus();
			await click(/Δοκιμάστε υπαγόρευση/);
			await click(/Διορθώνω σε/);
			await expect.element(screen.getByRole('textbox')).toHaveValue(scene.example);
			expect(coach().getAttribute('type')).toBe('submit');
			expect(screen.container.textContent).not.toContain(scene.reply);
			expect(onComplete).not.toHaveBeenCalled();
		}
	);
	it.each(['chatgpt', 'gemini'] as const)(
		'compares the %s reply with the source, then asks for a correction',
		async (name) => {
			const scene = dialogues[name];
			const { screen, onComplete, coach, click } = setup(name);
			screen.container.style.width = '310px';
			screen.container.style.height = '520px';
			const body = screen.container.querySelector('.lesson-content')!;
			expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth + 1);
			expect(coach().textContent).toContain(scene.example);
			await click(/Χρήση παραδείγματος/);
			expect(coach().getAttribute('type')).toEqual('submit');
			await click('Αποστολή στην άσκηση');
			expect(coach().textContent).toContain(scene.correct);
			await click(scene.choices.find((t) => t !== scene.correct)!);
			await expect.element(screen.getByText(scene.retry)).toBeVisible();
			expect(onComplete).not.toHaveBeenCalled();
			await click(scene.correct);
			expect(coach().textContent).toContain(scene.refinement);
			await click(/Χρήση παραδείγματος/);
			await click('Αποστολή στην άσκηση');
			expect(onComplete).not.toHaveBeenCalled();
			expect(screen.container.textContent).toContain(scene.revised);
			await click(scene.accept);
			expect(onComplete).toHaveBeenCalledExactlyOnceWith(100);
		}
	);
	it('keeps sensitive or unrelated text out of the conversation and can start over', async () => {
		const { screen, onComplete, click } = setup('chatgpt');
		const input = screen.getByRole('textbox');
		await input.fill('email hello@example.test');
		await click('Αποστολή στην άσκηση');
		await expect.element(screen.getByText(/Χρησιμοποιήστε το παράδειγμα/)).toBeVisible();
		await input.fill('Πώς συνδέομαι;');
		await click('Αποστολή στην άσκηση');
		await expect.element(screen.getByText(/Η άσκηση έχει έτοιμες/)).toBeVisible();
		await input.fill('Γράψε μου μια απάντηση για καφέ στις 17:00');
		await click('Αποστολή στην άσκηση');
		await click('Νέα συνομιλία από την αρχή');
		await expect.element(screen.getByRole('textbox')).toHaveValue('');
		expect(screen.container.textContent).not.toContain('Γράψε μου μια απάντηση');
		expect(onComplete).not.toHaveBeenCalled();
	});
});
