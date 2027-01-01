import { page } from 'vitest/browser';
import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import VideoCallApp from './VideoCallApp.svelte';

describe('VideoCallApp meeting code', () => {
	it('joins a scheduled meeting with the code from the invitation', async () => {
		const onAction = vi.fn();
		const screen = render(VideoCallApp, {
			config: { meetingCode: '845 220 193' },
			onAction
		} as never);
		await screen.getByLabelText('Κωδικός σύσκεψης').fill('845220193');
		await screen.getByRole('button', { name: 'Συμμετοχή' }).click();
		expect(onAction).toHaveBeenCalledWith('join-meeting', { code: '845220193' });
		await expect.element(screen.getByText('Είστε στη σύσκεψη')).toBeInTheDocument();
	});

	it('reports a wrong code without entering the meeting', async () => {
		const onAction = vi.fn();
		const screen = render(VideoCallApp, {
			config: { meetingCode: '845 220 193' },
			onAction
		} as never);
		await screen.getByLabelText('Κωδικός σύσκεψης').fill('111');
		await screen.getByRole('button', { name: 'Συμμετοχή' }).click();
		expect(onAction).toHaveBeenCalledWith('join-meeting', { code: '111' });
		await expect.element(screen.getByText('Ο κωδικός δεν είναι σωστός')).toBeInTheDocument();
	});

	it('searches and switches Viber contacts, keeping each draft and message in its chat', async () => {
		await page.viewport(1040, 720);
		const onAction = vi.fn();
		const screen = render(VideoCallApp, { config: { goal: 'start-videocall' }, onAction } as never);
		const message = screen.getByRole('textbox', { name: 'Μήνυμα' });
		const search = screen.getByLabelText('Αναζήτηση συνομιλιών');
		await message.fill('Να σε καλέσω;');
		await search.fill('γιωργοσ');
		await screen.getByRole('button', { name: /^Γιώργος/ }).click();
		await expect.element(message).toHaveValue('');
		await message.fill('Καλησπέρα!');
		await screen.getByRole('button', { name: 'Αποστολή' }).click();
		await expect.element(screen.getByRole('log')).toHaveTextContent('Καλησπέρα!');
		await screen.getByRole('button', { name: /^Ελένη/ }).click();
		await expect.element(message).toHaveValue('Να σε καλέσω;');
		await expect.element(screen.getByRole('log')).not.toHaveTextContent('Καλησπέρα!');
		expect(onAction).not.toHaveBeenCalled();
		const camera = screen.getByRole('button', { name: 'Βιντεοκλήση με Ελένη' });
		await expect.element(camera).toHaveAttribute('data-coach');
		await camera.click();
		expect(onAction).toHaveBeenCalledWith('start-videocall', { contact: 'Ελένη', intended: true });
		await screen.getByRole('button', { name: 'Τερματισμός κλήσης' }).click();
		await expect.element(message).toHaveValue('Να σε καλέσω;');
	});

	it('keeps a voice call separate from a video call and guides the learner to the camera', async () => {
		const onAction = vi.fn();
		const screen = render(VideoCallApp, { config: { goal: 'start-videocall' }, onAction } as never);
		await screen.getByRole('button', { name: 'Φωνητική κλήση με Ελένη' }).click();
		expect(onAction).not.toHaveBeenCalled();
		const camera = screen.getByRole('button', { name: 'Άνοιγμα κάμερας' });
		await expect.element(camera).toHaveAttribute('data-coach');
		await camera.click();
		expect(onAction).toHaveBeenCalledWith('start-videocall', { contact: 'Ελένη', intended: true });
	});

	it('moves the hint from the code to the join button, and only while the app is in front', async () => {
		const props = {
			config: { goal: 'join-meeting', meetingCode: '845 220 193' },
			onAction: vi.fn()
		};
		const screen = render(VideoCallApp, props as never);
		const code = screen.getByLabelText('Κωδικός σύσκεψης');
		const join = screen.getByRole('button', { name: 'Συμμετοχή' });
		await expect.element(code).toHaveAttribute('data-coach');
		await code.fill('845220193');
		await expect.element(code).not.toHaveAttribute('data-coach');
		await expect.element(join).toHaveAttribute('data-coach');
		await screen.rerender({ active: false } as never);
		await expect.element(join).not.toHaveAttribute('data-coach');
	});

	it('turns the camera off without telling the lesson', async () => {
		const onAction = vi.fn();
		const screen = render(VideoCallApp, {
			config: { meetingCode: '1' },
			onAction
		} as never);
		await screen.getByLabelText('Κωδικός σύσκεψης').fill('1');
		await screen.getByRole('button', { name: 'Συμμετοχή' }).click();
		onAction.mockClear();
		await screen.getByRole('button', { name: 'Κλείσιμο κάμερας' }).click();
		await expect.element(screen.getByRole('button', { name: 'Άνοιγμα κάμερας' })).toBeVisible();
		expect(onAction).not.toHaveBeenCalled();
	});
});

it('returns the cue to Eleni after a wrong chat and never starts a call to another contact in the exercise', async () => {
	await page.viewport(1040, 720);
	const onAction = vi.fn();
	const screen = render(VideoCallApp, { config: { goal: 'start-videocall' }, onAction } as never);
	const eleni = screen.getByRole('button', { name: /^Ελένη/ });
	await screen.getByRole('button', { name: /^Γιώργος/ }).click();
	const camera = screen.getByRole('button', { name: 'Βιντεοκλήση με Γιώργος' });
	await expect.element(camera).not.toHaveAttribute('data-coach');
	await camera.click();
	expect(onAction).not.toHaveBeenCalled();
	await expect.element(eleni).toHaveAttribute('data-coach');
	await eleni.click();
	await screen.getByRole('button', { name: 'Βιντεοκλήση με Ελένη' }).click();
	expect(onAction).toHaveBeenCalledWith('start-videocall', { contact: 'Ελένη', intended: true });
});
