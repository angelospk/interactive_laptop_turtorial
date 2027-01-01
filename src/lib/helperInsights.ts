import { isPracticeLesson, type LocalProgressEntry } from './localProgress.svelte';

export type InsightLesson = {
	id: string;
	moduleId: string;
	lessonKey: string;
	titleKey: string;
	lessonType: string;
};
export type StuckReason = 'requested-help' | 'unfinished' | 'low-score' | 'guide-unknown';
export type StuckLesson = { lesson: InsightLesson; reason: StuckReason; attempts: number };
export type HelperInsights = {
	completed: number;
	total: number;
	/** Mean score of solved practice lessons; null when there is none. */
	averageScore: number | null;
	/** Null until at least one timed lesson exists. */
	practiceMs: number | null;
	lastActiveAt: Date | null;
	/** Most useful first, at most three. */
	stuck: StuckLesson[];
};

export const LOW_SCORE = 70;
const RANK: Record<StuckReason, number> = {
	'requested-help': 0,
	unfinished: 0,
	'low-score': 1,
	'guide-unknown': 2
};

function stuckReason(e: LocalProgressEntry): StuckReason | null {
	const attempts = e.attempts ?? 0;
	if (!e.completed && e.inProgress && e.requestedHelp) return 'requested-help';
	if (!e.completed && attempts >= 1) return 'unfinished';
	if (e.completed && e.source !== 'guide' && typeof e.score === 'number') {
		// Under 50 the lesson itself says "not completed successfully": once is enough.
		if (e.score < 50 || (attempts >= 2 && e.score < LOW_SCORE)) return 'low-score';
	}
	return !e.completed && e.guideUnknown ? 'guide-unknown' : null;
}

/** `lessons`: enabled lessons in curriculum order. `skipId`: already offered in the hero. */
export function computeHelperInsights(
	lessons: readonly InsightLesson[],
	progress: Readonly<Record<string, LocalProgressEntry>>,
	skipId: string | null = null
): HelperInsights {
	const scores: number[] = [];
	const stuck: StuckLesson[] = [];
	let completed = 0;
	let practiceMs = 0;
	let last = 0;
	for (const lesson of lessons) {
		const e = progress[lesson.id];
		if (!e) continue;
		if (e.completed) completed++;
		if (e.completed && e.source !== 'guide' && isPracticeLesson(lesson.id) && e.score != null)
			scores.push(e.score);
		practiceMs += e.durationMs ?? 0;
		for (const at of [e.completedAt, e.lastAttemptAt]) {
			const t = at == null ? NaN : new Date(at).getTime();
			if (t > last) last = t;
		}
		const reason = stuckReason(e);
		if (reason && lesson.id !== skipId) stuck.push({ lesson, reason, attempts: e.attempts ?? 0 });
	}
	// Array.sort is stable, so equal rows stay in curriculum order.
	stuck.sort((a, b) => RANK[a.reason] - RANK[b.reason] || b.attempts - a.attempts);
	return {
		completed,
		total: lessons.length,
		averageScore: scores.length
			? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
			: null,
		practiceMs: practiceMs > 0 ? practiceMs : null,
		lastActiveAt: last ? new Date(last) : null,
		stuck: stuck.slice(0, 3)
	};
}
