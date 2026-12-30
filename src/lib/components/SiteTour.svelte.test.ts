import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import SiteTour, { type SiteTourStep } from './SiteTour.svelte';

function makeHost(visible: string[], hidden: string[] = []) {
	const host = document.createElement('div');
	host.style.cssText = 'position:relative;width:800px;height:600px;';
	host.innerHTML = [
		...visible.map(
			(id, index) =>
				`<button type="button" data-wizard-target="${id}" style="position:absolute;left:100px;top:${
					80 + index * 100
				}px;width:180px;height:48px">${id}</button>`
		),
		...hidden.map(
			(id) =>
				`<div data-wizard-target="${id}" style="display:none;width:180px;height:48px">${id}</div>`
		)
	].join('');
	document.body.appendChild(host);
	return host;
}

const STEPS: SiteTourStep[] = [
	{ id: 'one', target: 'one', title: 'Πρώτο σημείο', text: 'Το πρώτο σημείο της σελίδας.' },
	{ id: 'missing', target: 'missing', title: 'Λείπει', text: 'Αυτό δεν υπάρχει στη σελίδα.' },
	{ id: 'hidden', target: 'hidden', title: 'Κρυφό', text: 'Αυτό είναι κρυμμένο.' },
	{ id: 'two', target: 'two', title: 'Δεύτερο σημείο', text: 'Το δεύτερο σημείο της σελίδας.' },
	{ id: 'three', target: 'three', title: 'Τρίτο σημείο', text: 'Το τρίτο σημείο της σελίδας.' }
];

function mountTour(host: HTMLElement, steps: readonly SiteTourStep[], open: boolean) {
	return render(SiteTour, {
		target: host,
		props: { container: host, steps, open }
	});
}

describe('SiteTour', () => {
	it('stays closed until opened, then steps through only visible targets', async () => {
		const host = makeHost(['one', 'two', 'three'], ['hidden']);
		const screen = mountTour(host, STEPS, false);

		expect(host.querySelector('[data-testid="site-tour"]')).toBeNull();

		await screen.rerender({ open: true });

		await expect.element(screen.getByTestId('site-tour')).toBeVisible();
		await expect.element(screen.getByTestId('site-tour-title')).toHaveTextContent('Πρώτο σημείο');
		await expect.element(screen.getByTestId('site-tour-counter')).toHaveTextContent('Βήμα 1 από 3');
		await expect
			.element(screen.getByTestId('guide-spotlight'))
			.toHaveAttribute('data-target', 'one');
		await expect.element(screen.getByTestId('site-tour-prev')).not.toBeInTheDocument();

		await screen.getByTestId('site-tour-next').click();

		await expect.element(screen.getByTestId('site-tour-title')).toHaveTextContent('Δεύτερο σημείο');
		await expect.element(screen.getByTestId('site-tour-counter')).toHaveTextContent('Βήμα 2 από 3');
		await expect
			.element(screen.getByTestId('guide-spotlight'))
			.toHaveAttribute('data-target', 'two');
		await expect.element(screen.getByTestId('site-tour-prev')).toBeVisible();

		await screen.getByTestId('site-tour-prev').click();

		await expect.element(screen.getByTestId('site-tour-title')).toHaveTextContent('Πρώτο σημείο');
		await expect.element(screen.getByTestId('site-tour-counter')).toHaveTextContent('Βήμα 1 από 3');
		await expect.element(screen.getByTestId('site-tour-prev')).not.toBeInTheDocument();

		await screen.getByTestId('site-tour-next').click();
		await screen.getByTestId('site-tour-next').click();

		await expect.element(screen.getByTestId('site-tour-title')).toHaveTextContent('Τρίτο σημείο');
		await expect.element(screen.getByTestId('site-tour-counter')).toHaveTextContent('Βήμα 3 από 3');
		await expect.element(screen.getByTestId('site-tour-next')).toHaveTextContent('Τέλος');
	});

	it('drops a step when its target becomes hidden while the tour is open', async () => {
		const host = makeHost(['one', 'two']);
		const steps = STEPS.filter((step) => step.id === 'one' || step.id === 'two');
		const screen = mountTour(host, steps, true);

		await expect.element(screen.getByTestId('site-tour-counter')).toHaveTextContent('Βήμα 1 από 2');

		const second = host.querySelector<HTMLElement>('[data-wizard-target="two"]');
		expect(second).not.toBeNull();
		second!.style.display = 'none';

		await expect.element(screen.getByTestId('site-tour-counter')).toHaveTextContent('Βήμα 1 από 1');
		await expect.element(screen.getByTestId('site-tour-next')).toHaveTextContent('Τέλος');
	});

	it('closes with Κλείσιμο', async () => {
		const host = makeHost(['one']);
		const steps = STEPS.filter((step) => step.id === 'one');
		const screen = mountTour(host, steps, true);

		await expect.element(screen.getByTestId('site-tour')).toBeVisible();
		await screen.getByRole('button', { name: 'Κλείσιμο' }).click();
		await expect.element(screen.getByTestId('site-tour')).not.toBeInTheDocument();
	});

	it('closes with Escape', async () => {
		const host = makeHost(['one']);
		const steps = STEPS.filter((step) => step.id === 'one');
		const screen = mountTour(host, steps, true);

		await expect.element(screen.getByTestId('site-tour')).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(screen.getByTestId('site-tour')).not.toBeInTheDocument();
	});
});
