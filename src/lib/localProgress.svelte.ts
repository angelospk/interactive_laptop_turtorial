/**
 * Local-first learner profile for the static site (no mandatory login).
 *
 * Progress and the chosen learning device live in localStorage as versioned
 * JSON. Phase 2 can sync this same record with the existing API; the record
 * shape mirrors `user_progress` columns (lessonId keys, completed/score/stars/
 * attempts/source) so no lesson IDs change.
 */
import { browser } from '$app/environment';
import type { PreferredDevice } from '$lib/db/schema';

export type LocalProgressEntry = {
	completed: boolean;
	score?: number | null;
	stars?: number | null;
	attempts?: number;
	completedAt?: string | number | null;
	lastAttemptAt?: string | number | null;
	source?: 'guide' | null;
};

export type GuideAnswer = 'known' | 'unknown';

export const PROGRESS_STORAGE_KEY = 'ilp-progress-v1';
export const DEVICE_STORAGE_KEY = 'ilp-device-v1';

/** Pure reducer so the sync rules can be unit-tested without a browser. */
export function applyCompletion(
	map: Record<string, LocalProgressEntry>,
	lessonId: string,
	score: number,
	now: string
): Record<string, LocalProgressEntry> {
	const previous = map[lessonId];
	return {
		...map,
		[lessonId]: {
			completed: true,
			score,
			stars: score <= 33 ? 1 : score <= 66 ? 2 : 3,
			attempts: (previous?.attempts ?? 0) + 1,
			completedAt: now,
			lastAttemptAt: now,
			source: null
		}
	};
}

/**
 * Guide answers follow the server rule: «Το ξέρω» marks a not-yet-completed
 * exercise as completed with source 'guide'; «Δεν το ξέρω» takes back only
 * guide-marked rows. A lesson solved for real is never touched.
 */
export function applyGuideAnswerMap(
	map: Record<string, LocalProgressEntry>,
	answers: Record<string, GuideAnswer>,
	now: string
): Record<string, LocalProgressEntry> {
	const next = { ...map };
	for (const [lessonId, kind] of Object.entries(answers)) {
		const existing = next[lessonId];
		if (kind === 'known') {
			if (existing?.completed && existing.source !== 'guide') continue;
			next[lessonId] = {
				...existing,
				completed: true,
				completedAt: now,
				source: 'guide'
			};
		} else if (existing?.source === 'guide') {
			delete next[lessonId];
		}
	}
	return next;
}

export function parseStoredProgress(raw: string | null): Record<string, LocalProgressEntry> {
	if (!raw) return {};
	try {
		const parsed = JSON.parse(raw);
		return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
	} catch {
		return {};
	}
}

export function parseStoredDevice(raw: string | null): PreferredDevice | null {
	return raw === 'windows' || raw === 'mac' || raw === 'android' || raw === 'iphone' ? raw : null;
}

class LocalProgressStore {
	progress = $state<Record<string, LocalProgressEntry>>({});
	preferredDevice = $state<PreferredDevice | null>(null);
	hydrated = $state(false);

	init(): void {
		if (!browser || this.hydrated) return;
		try {
			this.progress = parseStoredProgress(localStorage.getItem(PROGRESS_STORAGE_KEY));
			this.preferredDevice = parseStoredDevice(localStorage.getItem(DEVICE_STORAGE_KEY));
		} catch {
			// Storage blocked: the session still works, just without persistence.
		}
		this.hydrated = true;
	}

	private persist(): void {
		if (!browser) return;
		try {
			localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(this.progress));
		} catch {
			// Quota/storage blocked: keep in-memory state.
		}
	}

	private persistDevice(): void {
		if (!browser) return;
		try {
			if (this.preferredDevice) localStorage.setItem(DEVICE_STORAGE_KEY, this.preferredDevice);
			else localStorage.removeItem(DEVICE_STORAGE_KEY);
		} catch {
			// ignore
		}
	}

	recordCompletion(lessonId: string, score: number): void {
		this.progress = applyCompletion(this.progress, lessonId, score, new Date().toISOString());
		this.persist();
	}

	removeProgress(lessonId: string): void {
		if (!(lessonId in this.progress)) return;
		const next = { ...this.progress };
		delete next[lessonId];
		this.progress = next;
		this.persist();
	}

	applyGuideAnswers(answers: Record<string, GuideAnswer>): void {
		this.progress = applyGuideAnswerMap(this.progress, answers, new Date().toISOString());
		this.persist();
	}

	clear(): void {
		this.progress = {};
		this.persist();
	}

	setDevice(device: PreferredDevice | null): void {
		this.preferredDevice = device;
		this.persistDevice();
	}
}

export const localProgress = new LocalProgressStore();
