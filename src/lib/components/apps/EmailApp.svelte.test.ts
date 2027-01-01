import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import EmailApp from './EmailApp.svelte';
import '../../../routes/layout.css';

const INBOX = [
	{
		id: 'zip',
		sender: 'Ειδοποίηση Δέματος <delivery@speedex-paradosi.net>',
		subject: 'Το δέμα σας έφτασε',
		body: 'Κατεβάστε το αρχείο.',
		date: '12:00',
		isRead: false,
		isPhishing: true,
		hasAttachment: true,
		attachment: { name: 'apodeiksi.exe', size: '1 MB', safe: false }
	},
	{
		id: 'giannis',
		sender: 'Γιάννης <giannis@gmail.com>',
		subject: 'Καφές αύριο;',
		body: 'Στις 11;',
		date: '10:00',
		isRead: true
	}
];

const mount = (width = 1000) => {
	const onAction = vi.fn();
	const screen = render(EmailApp, { emails: INBOX, onAction } as never);
	screen.container.style.cssText = `width: ${width}px; height: 620px;`;
	return { screen, onAction };
};
const sent = (onAction: ReturnType<typeof vi.fn>) =>
	onAction.mock.calls.filter(([name]) => name === 'send-email');

describe('EmailApp answers', () => {
	it('Reply counts only once the learner writes and sends it', async () => {
		const { screen, onAction } = mount();
		await screen.getByRole('button', { name: /Καφές αύριο/ }).click();
		await screen.getByRole('button', { name: 'Απάντηση' }).click();
		expect(onAction.mock.calls.some(([name]) => name === 'reply-email')).toBe(false);
		expect(sent(onAction)).toHaveLength(0);
		const form = screen.getByRole('form', { name: 'Απάντηση στο μήνυμα' });
		await expect.element(form.getByLabelText('Προς:')).toHaveValue('giannis@gmail.com');
		await form.getByRole('button', { name: 'Αποστολή' }).click();
		await expect.element(form.getByRole('alert')).toHaveTextContent('λίγα λόγια');
		expect(onAction.mock.calls.some(([name]) => name === 'reply-email')).toBe(false);
		await form.getByLabelText('Κείμενο μηνύματος').fill('Ναι, τα λέμε.');
		await form.getByRole('button', { name: 'Αποστολή' }).click();
		expect(onAction).toHaveBeenLastCalledWith('reply-email', {
			id: 'giannis',
			to: 'giannis@gmail.com'
		});
		expect(sent(onAction)).toHaveLength(0);
		await screen.getByRole('button', { name: 'Απεσταλμένα' }).click();
		await expect.element(screen.getByText('Προς: giannis@gmail.com')).toBeVisible();
	});

	it('Forward asks who it goes to', async () => {
		const { screen, onAction } = mount();
		await screen.getByRole('button', { name: /Καφές αύριο/ }).click();
		await screen.getByRole('button', { name: 'Προώθηση' }).click();
		expect(onAction.mock.calls.some(([name]) => name === 'forward-email')).toBe(false);
		await screen.getByRole('button', { name: 'Αποστολή' }).click();
		await expect.element(screen.getByRole('alert')).toHaveTextContent('σε ποιον');
		expect(sent(onAction)).toHaveLength(0);
	});
});

describe('EmailApp compose', () => {
	it('closing keeps the message in Drafts, and the learner can finish it', async () => {
		const { screen, onAction } = mount();
		await screen.getByRole('button', { name: 'Σύνταξη' }).click();
		await screen.getByPlaceholder('Προς').fill('eleni@example.gr');
		await screen.getByRole('button', { name: /Κλείσιμο και αποθήκευση/ }).click();
		await screen.getByRole('button', { name: 'Πρόχειρα', exact: true }).click();
		await screen.getByRole('button', { name: /eleni@example\.gr/ }).click();
		await screen.getByRole('button', { name: 'Συνέχεια σύνταξης' }).click();
		await screen.getByPlaceholder('Θέμα').fill('Καλημέρα');
		await screen.getByRole('button', { name: 'Αποστολή' }).click();
		expect(sent(onAction)).toHaveLength(0);
		await screen.getByLabelText('Κείμενο μηνύματος').fill('Γεια σου!');
		await screen.getByRole('button', { name: 'Αποστολή' }).click();
		expect(onAction).toHaveBeenLastCalledWith('send-email', {
			to: 'eleni@example.gr',
			subject: 'Καλημέρα'
		});
		await expect
			.element(screen.getByRole('button', { name: /eleni@example\.gr/ }))
			.not.toBeInTheDocument();
	});

	it('says which field is missing', async () => {
		const { screen, onAction } = mount();
		await screen.getByRole('button', { name: 'Σύνταξη' }).click();
		await screen.getByRole('button', { name: 'Αποστολή' }).click();
		await expect.element(screen.getByRole('alert')).toHaveTextContent('Προς');
		expect(sent(onAction)).toHaveLength(0);
	});
});

describe('EmailApp in a narrow window', () => {
	it('shows the whole address and a way back to the list', async () => {
		const { screen, onAction } = mount(340);
		await screen.getByRole('button', { name: /Το δέμα σας/ }).click();
		const address = screen.getByText('delivery@speedex-paradosi.net', { exact: true });
		await expect.element(address).toBeVisible();
		const edge = screen.container.getBoundingClientRect().right;
		for (const el of screen.container.querySelectorAll('[data-guide]')) {
			expect(el.getBoundingClientRect().right).toBeLessThanOrEqual(edge);
		}
		await screen.getByRole('button', { name: /apodeiksi\.exe/ }).click();
		expect(onAction).toHaveBeenLastCalledWith('download-attachment', { id: 'zip', safe: false });
		await screen.getByRole('button', { name: 'Πίσω στα μηνύματα' }).click();
		await expect.element(screen.getByRole('button', { name: /Καφές αύριο/ })).toBeVisible();
	});
});

it('keeps a forward open until the learner checks the address and sends the note', async () => {
	const onAction = vi.fn();
	const screen = render(EmailApp, {
		emails: [INBOX[1]],
		onAction,
		config: { goal: 'forward-email', targetRecipient: 'logistis@example.gr' }
	});
	await screen.getByRole('button', { name: /Καφές αύριο/ }).click();
	await screen.getByRole('button', { name: 'Προώθηση' }).click();
	const form = screen.getByRole('form', { name: 'Προώθηση του μηνύματος' });
	await form.getByLabelText('Προς:').fill('someone@example.gr');
	await form.getByLabelText('Κείμενο μηνύματος').fill('Για ενημέρωση.');
	await form.getByRole('button', { name: 'Αποστολή' }).click();
	await expect.element(form.getByRole('alert')).toHaveTextContent('logistis@example.gr');
	expect(onAction.mock.calls.some(([name]) => name === 'forward-email')).toBe(false);
	await form.getByLabelText('Προς:').fill('logistis@example.gr');
	await form.getByRole('button', { name: 'Αποστολή' }).click();
	expect(onAction).toHaveBeenLastCalledWith('forward-email', {
		id: 'giannis',
		to: 'logistis@example.gr'
	});
});

it('opens a practice file picker, and a wrong sample can be removed', async () => {
	const onAction = vi.fn();
	const screen = render(EmailApp, { onAction, config: { goal: 'attach-file' } });
	await screen.getByRole('button', { name: 'Σύνταξη' }).click();
	const attach = screen.getByRole('button', { name: 'Επισύναψη αρχείου' });
	await attach.click();
	await screen.getByRole('button', { name: /Θάλασσα.jpg/ }).click();
	expect(onAction).not.toHaveBeenCalled();
	await screen.getByRole('button', { name: 'Αφαίρεση: Θάλασσα.jpg' }).click();
	await attach.click();
	await screen.getByRole('button', { name: /Εκδρομή.pdf/ }).click();
	expect(onAction).toHaveBeenCalledWith('attach-file', { fileName: 'Εκδρομή.pdf' });
});

it('keeps the wrong message in the inbox and points back to the advertisement', async () => {
	const onAction = vi.fn();
	const screen = render(EmailApp, {
		emails: INBOX,
		onAction,
		config: { goal: 'delete-email', targetEmailId: INBOX[0].id }
	});
	await screen.getByRole('button', { name: /Καφές αύριο/ }).click();
	await screen.getByRole('button', { name: /Διαγραφή/ }).click();
	expect(onAction.mock.calls.some(([name]) => name === 'delete-email')).toBe(false);
	await screen.getByRole('button', { name: 'Πίσω στα μηνύματα' }).click();
	await expect.element(screen.getByRole('button', { name: /Καφές αύριο/ })).toBeInTheDocument();
});

it('leaves the forward recipient to the embedded guide', async () => {
	const screen = render(EmailApp, {
		emails: INBOX,
		active: false,
		config: { guideTarget: 'email-forward', goal: 'forward-email' },
		onAction: vi.fn()
	});
	await screen.getByRole('button', { name: 'Προώθηση' }).click();
	await expect.element(screen.getByRole('form')).toBeInTheDocument();
	expect(screen.container.querySelector('[data-coach]')).toBeNull();
});

it('brings back an early report at the bank exercise, without awarding any action', async () => {
	const onAction = vi.fn();
	const screen = render(EmailApp, { onAction, config: { guideTarget: 'email-list' } } as never);
	screen.container.style.cssText = 'width: 1000px;height:620px';
	await screen
		.getByText(/ΕΠΕΙΓΟΝ:/)
		.first()
		.click();
	await screen.getByRole('button', { name: /Αναφορά απάτης/ }).click();
	await expect.element(screen.getByText(/ΕΠΕΙΓΟΝ:/)).not.toBeInTheDocument();
	onAction.mockClear();
	await screen.rerender({ config: { guideTarget: 'email-report', targetEmailId: '1' } } as never);
	const report = screen.getByRole('button', { name: /Αναφορά απάτης/ });
	await expect.element(report).toBeVisible();
	expect(onAction).not.toHaveBeenCalled();
	await report.click();
	expect(onAction).toHaveBeenCalledWith('report-phishing', { id: '1', correct: true });
});
