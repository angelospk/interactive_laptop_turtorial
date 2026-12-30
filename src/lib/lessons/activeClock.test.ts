import { describe, expect, it } from 'vitest';
import { ActiveClock, MAX_GAP_MS } from './activeClock';

function clockAt() {
	let now = 0;
	const clock = new ActiveClock(() => now);
	return {
		clock,
		advance(ms: number) {
			now += ms;
		}
	};
}

describe('ActiveClock', () => {
	it('adds the time between touches and ignores the first touch itself', () => {
		const { clock, advance } = clockAt();
		clock.touch();
		advance(1200);
		clock.touch();
		advance(800);
		expect(clock.take()).toBe(2000);
	});

	it('counts a long pause as at most one minute', () => {
		const { clock, advance } = clockAt();
		clock.touch();
		advance(10 * MAX_GAP_MS);
		clock.touch();
		expect(clock.take()).toBe(MAX_GAP_MS);
	});

	it('does not count time while the tab is hidden', () => {
		const { clock, advance } = clockAt();
		clock.touch();
		advance(500);
		clock.pause();
		advance(30_000);
		clock.touch();
		advance(300);
		expect(clock.take()).toBe(800);
	});

	it('starts from zero after take and after reset', () => {
		const { clock, advance } = clockAt();
		clock.touch();
		advance(900);
		expect(clock.take()).toBe(900);
		expect(clock.take()).toBe(0);
		clock.touch();
		advance(400);
		clock.reset();
		expect(clock.take()).toBe(0);
	});

	it('rounds the total to whole milliseconds', () => {
		const { clock, advance } = clockAt();
		clock.touch();
		advance(10.6);
		expect(clock.take()).toBe(11);
	});
});
