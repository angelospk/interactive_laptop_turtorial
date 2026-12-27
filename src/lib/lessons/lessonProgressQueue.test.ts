import { describe, expect, it } from 'vitest';
import { createLessonProgressQueue } from './lessonProgressQueue';

describe('lesson progress queue', () => {
	it('serializes writes for one lesson and keeps lessons independent', async () => {
		const queue = createLessonProgressQueue();
		const events: string[] = [];
		let release!: () => void;
		const first = queue.inOrder('a', async () => {
			events.push('a:start');
			await new Promise<void>((resolve) => (release = resolve));
			events.push('a:end');
			return 'first';
		});
		const second = queue.inOrder('a', () => {
			events.push('a:second');
			return 'second';
		});
		const other = queue.inOrder('b', () => {
			events.push('b');
			return 'other';
		});

		expect(await other).toBe('other');
		release();
		expect(await first).toBe('first');
		expect(await second).toBe('second');
		expect(events).toEqual(['a:start', 'b', 'a:end', 'a:second']);
	});

	it('increments attempts per lesson', () => {
		const queue = createLessonProgressQueue();
		expect(queue.nextAttempt('a')).toBe(1);
		expect(queue.nextAttempt('a')).toBe(2);
		expect(queue.isCurrentAttempt('a', 1)).toBe(false);
		expect(queue.isCurrentAttempt('a', 2)).toBe(true);
		expect(queue.nextAttempt('b')).toBe(1);
	});
});
