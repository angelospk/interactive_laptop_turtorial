export type NavigableLesson = { lessonType?: string | null };

/** Guides are available from the module grid, but they are not counted as exercise steps. */
export function isNavigableLesson(lesson: NavigableLesson): boolean {
	return lesson.lessonType !== 'guide';
}

export function nextNavigableIndex(
	lessons: readonly NavigableLesson[],
	from: number
): number | null {
	for (let index = from + 1; index < lessons.length; index++) {
		if (isNavigableLesson(lessons[index])) return index;
	}
	return null;
}

export function previousNavigableIndex(
	lessons: readonly NavigableLesson[],
	from: number
): number | null {
	for (let index = from - 1; index >= 0; index--) {
		if (isNavigableLesson(lessons[index])) return index;
	}
	return null;
}

export function navigationPosition(
	lessons: readonly NavigableLesson[],
	currentIndex: number
): number {
	return lessons.slice(0, currentIndex + 1).filter(isNavigableLesson).length;
}

export function navigableLessonCount(lessons: readonly NavigableLesson[]): number {
	return lessons.filter(isNavigableLesson).length;
}
