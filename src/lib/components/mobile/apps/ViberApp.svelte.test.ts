import { it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MessagingApp from './MessagingApp.svelte';
import type { MobileSimConversation } from '$lib/lessons/mobileSim';

const conversations: MobileSimConversation[] = [
	{ id: 'eleni', name: 'Ελένη (κόρη)', messages: [{ from: 'them', text: 'Καλημέρα! Τι κάνεις;' }] },
	{
		id: 'family',
		name: 'Οικογένεια 👨‍👩‍👧 (ομάδα)',
		messages: [
			{ from: 'them', text: 'Ελένη: Κυριακή στις 2 στο σπίτι μας!' },
			{ from: 'them', text: 'Γιώργος: Εγώ φέρνω το κρασί 🍷' }
		]
	}
];

for (const variant of ['android', 'ios'] as const) {
	it(`Viber ${variant}: searches Greek names, keeps drafts separate and sends to the group`, async () => {
		const onEvent = vi.fn();
		const screen = render(MessagingApp, {
			variant,
			onEvent,
			channel: 'viber',
			conversations,
			coach: {
				goal: 'mobile-send-chat',
				variant,
				prompt: '',
				apps: [],
				targetConversationId: 'family'
			}
		});
		const button = (name: string) => screen.getByRole('button', { name, exact: true });
		const input = screen.getByRole('textbox', { name: 'Γράψε μήνυμα' });
		const root = screen.container.querySelector<HTMLElement>('[data-channel="viber"]')!;
		root.style.cssText = 'width:324px;height:340px;--sat:36px;--sab:40px';
		if (variant === 'android') await button('Αναζήτηση συνομιλιών').click();
		const search = screen.getByRole('searchbox');
		await search.fill('ελενη');
		expect(root.querySelector('[data-coach]')).toBe(search.element());
		await button('Συνομιλία με Ελένη (κόρη)').click();
		await input.fill('Για την Ελένη');
		await button('Πίσω στις συνομιλίες').click();
		await button('Συνομιλία με Οικογένεια 👨‍👩‍👧 (ομάδα)').click();
		await expect.element(input).toHaveValue('');
		expect(root.querySelector('[data-coach]')).toBe(input.element());
		await input.fill('Θα φέρω το γλυκό');
		expect(root.querySelector('[data-coach]')).toBe(button('Αποστολή').element());
		expect(button('Αποστολή').element().getBoundingClientRect().bottom).toBeLessThanOrEqual(
			root.getBoundingClientRect().bottom - 40
		);
		await button('Αποστολή').click();
		expect(onEvent).toHaveBeenCalledExactlyOnceWith('mobile-message-sent', {
			channel: 'viber',
			conversationId: 'family',
			text: 'Θα φέρω το γλυκό'
		});
		await button('Πίσω στις συνομιλίες').click();
		expect(root.querySelector('.chat')?.textContent).toContain('Θα φέρω το γλυκό');
		await button('Συνομιλία με Ελένη (κόρη)').click();
		await expect.element(input).toHaveValue('Για την Ελένη');
	});
}
it('Viber: voice, video and hang-up return to their starting views', async () => {
	const onEvent = vi.fn();
	const screen = render(MessagingApp, { channel: 'viber', conversations, onEvent });
	const button = (name: string) => screen.getByRole('button', { name, exact: true });
	await button('Κλήσεις').click();
	await button('Φωνητική κλήση με Ελένη (κόρη)').click();
	await button('Τερματισμός κλήσης').click();
	expect(onEvent).not.toHaveBeenCalled();
	await button('Συνομιλίες').click();
	await button('Συνομιλία με Ελένη (κόρη)').click();
	await button('Βιντεοκλήση με Ελένη (κόρη)').click();
	expect(onEvent).toHaveBeenCalledExactlyOnceWith('mobile-videocall-started', {
		conversationId: 'eleni'
	});
	await button('Σίγαση μικροφώνου').click();
	await expect.element(button('Σίγαση μικροφώνου')).toHaveAttribute('aria-pressed', 'true');
	await button('Τερματισμός βιντεοκλήσης').click();
	await expect.element(screen.getByRole('textbox')).toBeVisible();
});

it('Viber: extra recent conversations open from the groups menu and share the same history', async () => {
	const onEvent = vi.fn();
	const screen = render(MessagingApp, {
		channel: 'viber',
		conversations: [conversations[0], { id: 'giorgos', name: 'Γιώργος (γιος)', messages: [] }],
		onEvent
	});
	const button = (name: string) => screen.getByRole('button', { name, exact: true });
	await button('Άλλα').click();
	await button('Ομάδες').click();
	await button('Συνομιλία με Περίπατοι (ομάδα)').click();
	await button('Εικονίδια').click();
	await button('👍').click();
	await button('Αποστολή').click();
	await button('Πίσω στις συνομιλίες').click();
	expect(screen.container.querySelector('.chat')?.textContent).toContain('👍');
	expect(onEvent).toHaveBeenCalledExactlyOnceWith('mobile-message-sent', {
		channel: 'viber',
		conversationId: 'viber-walk',
		text: '👍'
	});
});

for (const variant of ['android', 'ios'] as const) {
	it(`Viber ${variant}: checks the photo and group before sending, with no file chooser`, async () => {
		const onEvent = vi.fn();
		const screen = render(MessagingApp, {
			variant,
			onEvent,
			channel: 'viber',
			conversations,
			coach: {
				goal: 'mobile-send-chat',
				variant,
				prompt: '',
				apps: [],
				targetConversationId: 'family',
				targetPhotoId: 'sea'
			}
		});
		const button = (name: RegExp) => screen.getByRole('button', { name });
		await button(/Συνομιλία με Οικογένεια/).click();
		const album = button(/^Φωτογραφίες$/);
		await expect.element(album).toHaveAttribute('data-coach');
		await album.click();
		expect(screen.container.querySelector('input[type="file"]')).toBeNull();
		await button(/^Βουνό$/).click();
		await expect.element(button(/Αποστολή φωτογραφίας/)).toBeDisabled();
		await button(/Άλλη φωτογραφία/).click();
		await expect.element(button(/^Βουνό$/)).toHaveFocus();
		await button(/^Θάλασσα με ιστιοφόρο$/).click();
		await expect.element(screen.getByText(/Προς.*Οικογένεια/)).toBeVisible();
		await button(/^Ακύρωση$/).click();
		expect(onEvent).not.toHaveBeenCalled();
		await album.click();
		await button(/^Θάλασσα με ιστιοφόρο$/).click();
		await button(/Αποστολή φωτογραφίας/).click();
		expect(onEvent).toHaveBeenCalledExactlyOnceWith('mobile-photo-sent', {
			channel: 'viber',
			conversationId: 'family',
			photoId: 'sea'
		});
		await expect.element(screen.getByRole('img', { name: 'Θάλασσα με ιστιοφόρο' })).toBeVisible();
	});
}
