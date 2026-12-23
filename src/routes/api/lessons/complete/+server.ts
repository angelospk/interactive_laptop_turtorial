import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/db/client';
import { lessons, userProgress } from '$lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { requireUser } from '$lib/server/guards';

/**
 * POST /api/lessons/complete
 *
 * Saves lesson completion progress for the authenticated user.
 * Validates lesson existence to prevent foreign key violations.
 * Calculates stars based on score: 0-33: 1★, 34-66: 2★, 67-100: 3★
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	// Authentication check
	const user = requireUser(locals);

	try {
		// Parse request body
		const body = await request.json().catch(() => null);
		const lessonId = body?.lessonId;
		const score = body?.score;

		if (typeof lessonId !== 'string' || !lessonId.trim()) {
			throw error(400, 'Invalid lessonId.');
		}

		// Validate score is a finite number in range (rejects NaN / Infinity)
		if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 100) {
			throw error(400, 'Invalid score. Score must be between 0 and 100.');
		}

		// CRITICAL: Validate lesson exists (prevents foreign key violations)
		const lesson = await db
			.select({ id: lessons.id })
			.from(lessons)
			.where(eq(lessons.id, lessonId))
			.get();

		if (!lesson) {
			throw error(404, 'Lesson not found');
		}

		// Calculate stars from score
		const stars = score <= 33 ? 1 : score <= 66 ? 2 : 3;
		const now = new Date();

		// Atomic upsert avoids check-then-insert race conditions and saves a round-trip.
		const savedProgress = await db
			.insert(userProgress)
			.values({
				id: crypto.randomUUID(),
				userId: user.id,
				lessonId,
				completed: true,
				completedAt: now,
				score,
				stars,
				attempts: 1,
				lastAttemptAt: now
			})
			.onConflictDoUpdate({
				target: [userProgress.userId, userProgress.lessonId],
				set: {
					completed: true,
					completedAt: now,
					score,
					stars,
					attempts: sql`${userProgress.attempts} + 1`,
					lastAttemptAt: now,
					// Solved for real now, so no longer just «Το ξέρω» from a guide.
					source: null
				}
			})
			.returning()
			.get();

		return json({
			success: true,
			progress: savedProgress
		});
	} catch (err) {
		// Re-throw SvelteKit errors
		if (err && typeof err === 'object' && 'status' in err) {
			throw err;
		}

		// Log unexpected errors
		console.error('Error saving lesson progress:', err);
		throw error(500, 'Failed to save lesson progress');
	}
};
