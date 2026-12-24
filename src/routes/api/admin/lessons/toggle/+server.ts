import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db, lessons } from '$lib/db/client';
import { eq } from 'drizzle-orm';
import { requireAdmin } from '$lib/server/guards';

/**
 * POST /api/admin/lessons/toggle
 *
 * Toggles the enabled status of a lesson.
 * Requires admin authentication.
 */

export const POST: RequestHandler = async ({ request, locals }) => {
	// Admin authentication check
	requireAdmin(locals);

	try {
		// Parse request body
		const body = await request.json().catch(() => null);
		const lessonId = body?.lessonId;
		const enabled = body?.enabled;

		if (typeof lessonId !== 'string' || !lessonId.trim()) {
			throw error(400, 'Invalid lessonId.');
		}

		// Validate enabled is boolean
		if (typeof enabled !== 'boolean') {
			throw error(400, 'Invalid enabled value. Must be a boolean.');
		}

		// Single atomic UPDATE ... RETURNING (also handles 404 without a pre-SELECT).
		const updatedLesson = await db
			.update(lessons)
			.set({ enabled })
			.where(eq(lessons.id, lessonId))
			.returning()
			.get();

		if (!updatedLesson) {
			throw error(404, 'Lesson not found');
		}

		return json({
			success: true,
			lesson: updatedLesson
		});
	} catch (err) {
		// Re-throw SvelteKit errors
		if (err && typeof err === 'object' && 'status' in err) {
			throw err;
		}

		// Log unexpected errors
		console.error('Error toggling lesson:', err);
		throw error(500, 'Failed to toggle lesson');
	}
};
