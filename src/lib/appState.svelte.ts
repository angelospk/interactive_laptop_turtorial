// Svelte 5 runes store for user session + progress.
// Also owns the server-progress mutations that used to live in the legacy
// `gameStore.svelte.ts` compatibility wrapper (merged — issue C1).

import { invalidate } from '$app/navigation';
import type { UserSession, UserLessonProgress } from '$lib/types';
import { localProgress } from '$lib/localProgress.svelte';
import { IS_STATIC_SITE, apiUrl } from '$lib/runtimeConfig';

// Reactive state using Svelte 5 $state rune
class AppState {
	currentUser = $state<UserSession | null>(null);
	progressMap = $state<Map<string, UserLessonProgress>>(new Map());
	loading = $state(false);

	// Derived states using $derived
	get isAuthenticated() {
		return this.currentUser !== null;
	}

	get totalLessonsCompleted() {
		return Array.from(this.progressMap.values()).filter((p) => p.completed).length;
	}

	get totalStarsEarned() {
		return Array.from(this.progressMap.values()).reduce((sum, p) => sum + (p.stars || 0), 0);
	}

	// Methods
	setUser(user: UserSession | null) {
		this.currentUser = user;
	}

	setProgress(lessonId: string, progress: UserLessonProgress) {
		this.progressMap = new Map([...this.progressMap, [lessonId, progress]]);
	}

	clearProgress() {
		this.progressMap = new Map();
	}

	getProgressForLesson(lessonId: string): UserLessonProgress | undefined {
		return this.progressMap.get(lessonId);
	}

	/**
	 * Persist a lesson result to the server, then refresh loaded data so the UI
	 * reflects the new progress. (Formerly `gameState.updateProgress`.)
	 */
	async updateProgress(lessonId: string, score: number): Promise<boolean> {
		if (IS_STATIC_SITE) {
			localProgress.recordCompletion(lessonId, score);
			return true;
		}
		try {
			const response = await fetch(apiUrl('/api/lessons/complete'), {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ lessonId, score })
			});
			if (!response.ok) {
				console.error('Failed to save progress');
				return false;
			}
			await invalidate('app:progress');
			return true;
		} catch (error) {
			console.error('Error saving progress:', error);
			return false;
		}
	}

	/**
	 * Reset ALL of the user's progress on the server, then refresh.
	 * (Formerly `gameState.reset`.) Named `resetProgress` to stay distinct from
	 * `reset()` below, which only clears in-memory client state.
	 */
	async resetProgress(): Promise<boolean> {
		if (IS_STATIC_SITE) {
			localProgress.clear();
			return true;
		}
		try {
			const response = await fetch(apiUrl('/api/lessons/reset'), { method: 'POST' });
			if (!response.ok) {
				console.error('Failed to reset progress');
				return false;
			}
			await invalidate('app:progress');
			return true;
		} catch (error) {
			console.error('Error resetting progress:', error);
			return false;
		}
	}

	/** Clear in-memory client state (sign-out / teardown). */
	reset() {
		this.currentUser = null;
		this.progressMap = new Map();
		this.loading = false;
	}
}

// Export singleton instance
export const appState = new AppState();
