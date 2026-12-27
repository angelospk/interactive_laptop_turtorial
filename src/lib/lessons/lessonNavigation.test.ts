import { describe, expect, it } from 'vitest';
import {
	navigationPosition,
	navigableLessonCount,
	nextNavigableIndex,
	previousNavigableIndex
} from './lessonNavigation';

const lessons = [
	{ lessonType: 'reading' },
	{ lessonType: 'guide' },
	{ lessonType: 'click' },
	{ lessonType: 'guide' },
	{ lessonType: 'quiz' }
];

describe('lesson navigation', () => {
	it('keeps guides out of the exercise count', () => {
		expect(navigableLessonCount(lessons)).toBe(3);
		expect(navigationPosition(lessons, 0)).toBe(1);
		expect(navigationPosition(lessons, 2)).toBe(2);
	});

	it('skips guides in both directions', () => {
		expect(nextNavigableIndex(lessons, 0)).toBe(2);
		expect(nextNavigableIndex(lessons, 2)).toBe(4);
		expect(previousNavigableIndex(lessons, 4)).toBe(2);
		expect(previousNavigableIndex(lessons, 2)).toBe(0);
	});
});
