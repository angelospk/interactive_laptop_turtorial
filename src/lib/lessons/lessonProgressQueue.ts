export type LessonProgressQueue = {
	nextAttempt(lessonId: string): number;
	isCurrentAttempt(lessonId: string, attempt: number): boolean;
	inOrder<T>(lessonId: string, request: () => Promise<T> | T): Promise<T>;
};

/** Serializes writes per lesson and gives each write a freshness number. */
export function createLessonProgressQueue(): LessonProgressQueue {
	const attempts = new Map<string, number>();
	const queues = new Map<string, Promise<unknown>>();

	return {
		nextAttempt(lessonId: string) {
			const attempt = (attempts.get(lessonId) ?? 0) + 1;
			attempts.set(lessonId, attempt);
			return attempt;
		},
		isCurrentAttempt(lessonId: string, attempt: number) {
			return attempts.get(lessonId) === attempt;
		},
		inOrder<T>(lessonId: string, request: () => Promise<T> | T): Promise<T> {
			const run = (queues.get(lessonId) ?? Promise.resolve()).then(request);
			queues.set(
				lessonId,
				run.catch(() => undefined)
			);
			return run;
		}
	};
}
