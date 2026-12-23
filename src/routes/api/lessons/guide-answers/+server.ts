import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db, runAtomic, type AtomicOp } from '$lib/db/client';
import { lessons, userProgress } from '$lib/db/schema';
import { and, eq, inArray } from 'drizzle-orm';
import { guides } from '$lib/guides';
import { requireUser } from '$lib/server/guards';

type Answer = 'known' | 'unknown';

/**
 * POST /api/lessons/guide-answers
 * Body: { guideLessonId, answers: { [lessonId]: 'known' | 'unknown' } }
 *
 * «Το ξέρω» in a guide marks the step's exercises done with source 'guide' and
 * no score. «Δεν το ξέρω» takes back only what a guide marked. An exercise the
 * learner solved for real is never touched either way.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	const user = requireUser(locals);
	const body = await request.json().catch(() => null);
	const answers = parseAnswers(body?.answers);
	const guideLessonId = typeof body?.guideLessonId === 'string' ? body.guideLessonId.trim() : '';
	if (!guideLessonId || !answers || Object.keys(answers).length === 0) {
		throw error(400, 'Expected { guideLessonId, answers: { [lessonId]: "known" | "unknown" } }');
	}

	const guide = await db
		.select({ lessonType: lessons.lessonType, config: lessons.config })
		.from(lessons)
		.where(eq(lessons.id, guideLessonId))
		.get();
	if (!guide || guide.lessonType !== 'guide') throw error(400, 'Not a guide lesson');

	// Only the exercises this guide's steps stand for: not its theory, not the
	// guide itself. All or nothing, so a bad request writes nothing.
	const guideId = (guide.config as { guideId?: string } | null)?.guideId ?? '';
	const allowed = new Set(guides[guideId]?.steps.flatMap((s) => s.lessonIds) ?? []);
	const lessonIds = Object.keys(answers);
	if (lessonIds.some((id) => !allowed.has(id))) {
		throw error(400, "Every lesson must be one of the guide's exercises");
	}

	// One atomic transaction for the whole step's writes: deletes and one
	// conditional upsert. The upsert replaces insert + follow-up update and
	// still leaves a row that was already completed (solved for real) untouched.
	const now = new Date();
	const unknownIds = lessonIds.filter((id) => answers[id] === 'unknown');
	const knownIds = lessonIds.filter((id) => answers[id] === 'known');
	await runAtomic((tx) => {
		const ops: AtomicOp[] = [];
		if (unknownIds.length > 0) {
			ops.push(
				tx
					.delete(userProgress)
					.where(
						and(
							eq(userProgress.userId, user.id),
							inArray(userProgress.lessonId, unknownIds),
							eq(userProgress.source, 'guide')
						)
					)
			);
		}
		if (knownIds.length > 0) {
			ops.push(
				tx
					.insert(userProgress)
					.values(
						knownIds.map((lessonId) => ({
							userId: user.id,
							lessonId,
							completed: true,
							completedAt: now,
							source: 'guide' as const
						}))
					)
					.onConflictDoUpdate({
						target: [userProgress.userId, userProgress.lessonId],
						set: { completed: true, completedAt: now, source: 'guide' },
						setWhere: eq(userProgress.completed, false)
					})
			);
		}
		return ops;
	});
	return json({ success: true });
};

function parseAnswers(raw: unknown): Record<string, Answer> | null {
	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
	const entries = Object.entries(raw);
	if (entries.some(([, v]) => v !== 'known' && v !== 'unknown')) return null;
	return Object.fromEntries(entries) as Record<string, Answer>;
}
