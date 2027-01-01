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
	/** Active practice time over all attempts. Missing on rows saved before phase 2. */
	durationMs?: number;
	/** The learner answered «Δεν το ξέρω» / «Παράλειψη» in a guide and has not solved it since. */
	guideUnknown?: true;
	/** Started this exercise. Never stores email, answers, or any other input. */
	inProgress?: true;
	/** The learner explicitly asked for a demonstration on this unfinished exercise. */
	requestedHelp?: true;
};

export type SkillLevel = 'new' | 'beginner' | 'familiar';

/** Value of `ilp-skill-v1`. The two counters drive the level-up offer; no clock is involved. */
export type StoredSkill = {
	level: SkillLevel;
	/** Clean lessons at the moment the level was chosen. */
	cleanAtSet: number;
	/** Clean lessons when «Όχι τώρα» was last pressed. */
	snoozedAtClean: number | null;
};

export type GuideAnswer = 'known' | 'unknown';

export const PROGRESS_STORAGE_KEY = 'ilp-progress-v1';
export const DEVICE_STORAGE_KEY = 'ilp-device-v1';
export const SKILL_STORAGE_KEY = 'ilp-skill-v1';

export const CLEAN_SCORE = 80;
export const LEVEL_UP_AFTER = { new: 5, beginner: 12 } as const;

/** Readings and guide tours always report 100, so they say nothing about skill. */
export function isPracticeLesson(lessonId: string): boolean {
	return !lessonId.startsWith('read-') && !lessonId.endsWith('-guide');
}

export function countCleanLessons(map: Record<string, LocalProgressEntry>): number {
	return Object.entries(map).filter(
		([id, e]) =>
			isPracticeLesson(id) && e.completed && e.source !== 'guide' && (e.score ?? 0) >= CLEAN_SCORE
	).length;
}

/** What the UI adapts to. Learners from before phase 2 keep the full home page. */
export function effectiveSkillLevel(
	skill: StoredSkill | null,
	map: Record<string, LocalProgressEntry>
): SkillLevel {
	if (skill) return skill.level;
	return Object.values(map).some((e) => e.completed) ? 'familiar' : 'beginner';
}

/** The level to offer now, or null. Never offers when no level was chosen. */
export function levelUpOffer(skill: StoredSkill | null, clean: number): SkillLevel | null {
	if (!skill || skill.level === 'familiar') return null;
	const since = clean - Math.max(skill.cleanAtSet, skill.snoozedAtClean ?? 0);
	if (since < LEVEL_UP_AFTER[skill.level]) return null;
	return skill.level === 'new' ? 'beginner' : 'familiar';
}

/** Record a return point, not a score or an attempt. A replay never erases earned credit. */
export function applyPracticeStart(
	map: Record<string, LocalProgressEntry>,
	lessonId: string,
	now: string,
	withHelp = false
): Record<string, LocalProgressEntry> {
	const row = map[lessonId];
	if (row?.completed || !isPracticeLesson(lessonId)) return map;
	return {
		...map,
		[lessonId]: {
			...row,
			completed: false,
			inProgress: true,
			lastAttemptAt: now,
			...(withHelp && { requestedHelp: true })
		}
	};
}

/** Pure reducer so the sync rules can be unit-tested without a browser. */
export function applyCompletion(
	map: Record<string, LocalProgressEntry>,
	lessonId: string,
	score: number,
	now: string,
	durationMs = 0
): Record<string, LocalProgressEntry> {
	const previous = map[lessonId];
	const total = (previous?.durationMs ?? 0) + Math.max(0, Math.round(durationMs));
	return {
		...map,
		[lessonId]: {
			completed: true,
			score,
			stars: score <= 33 ? 1 : score <= 66 ? 2 : 3,
			attempts: (previous?.attempts ?? 0) + 1,
			completedAt: now,
			lastAttemptAt: now,
			source: null,
			...(total > 0 && { durationMs: total })
		}
	};
}

/**
 * «Δοκίμασε ξανά»: the lesson is open again, but what it took so far stays.
 * Deleting the row, as before, hid every struggling learner from the helper page.
 */
export function applyRestart(
	map: Record<string, LocalProgressEntry>,
	lessonId: string
): Record<string, LocalProgressEntry> {
	const previous = map[lessonId];
	if (!previous) return map;
	return {
		...map,
		[lessonId]: {
			...previous,
			completed: false,
			score: null,
			stars: null,
			completedAt: null,
			source: null
		}
	};
}

/**
 * Guide answers follow the server rule: «Το ξέρω» marks a not-yet-completed
 * exercise as completed with source 'guide'; «Δεν το ξέρω» takes back only
 * guide-marked rows and leaves a `guideUnknown` note for the helper page.
 * A lesson solved for real is never touched.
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
			const row = { ...existing, completed: true, completedAt: now, source: 'guide' as const };
			delete row.inProgress;
			delete row.requestedHelp;
			delete row.guideUnknown;
			next[lessonId] = row;
		} else if (!existing?.completed || existing.source === 'guide') {
			next[lessonId] = {
				completed: false,
				guideUnknown: true,
				...(existing?.inProgress && { inProgress: true }),
				...(existing?.requestedHelp && { requestedHelp: true }),
				...(existing?.attempts && { attempts: existing.attempts }),
				...(existing?.lastAttemptAt && { lastAttemptAt: existing.lastAttemptAt }),
				...(existing?.durationMs && { durationMs: existing.durationMs })
			};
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

export function parseStoredSkill(raw: string | null): StoredSkill | null {
	if (!raw) return null;
	try {
		const p = JSON.parse(raw);
		if (p?.level !== 'new' && p?.level !== 'beginner' && p?.level !== 'familiar') return null;
		const count = (v: unknown) => (typeof v === 'number' && v >= 0 ? v : null);
		return {
			level: p.level,
			cleanAtSet: count(p.cleanAtSet) ?? 0,
			snoozedAtClean: count(p.snoozedAtClean)
		};
	} catch {
		return null;
	}
}

class LocalProgressStore {
	progress = $state<Record<string, LocalProgressEntry>>({});
	preferredDevice = $state<PreferredDevice | null>(null);
	skill = $state<StoredSkill | null>(null);
	hydrated = $state(false);
	storageUnavailable = $state(false);

	/** Practice lessons solved with a good score. */
	get cleanLessons(): number {
		return countCleanLessons(this.progress);
	}
	get skillLevel(): SkillLevel {
		return effectiveSkillLevel(this.skill, this.progress);
	}
	get levelUpOffer(): SkillLevel | null {
		return levelUpOffer(this.skill, this.cleanLessons);
	}

	init(): void {
		if (!browser || this.hydrated) return;
		try {
			this.progress = parseStoredProgress(localStorage.getItem(PROGRESS_STORAGE_KEY));
			this.preferredDevice = parseStoredDevice(localStorage.getItem(DEVICE_STORAGE_KEY));
			this.skill = parseStoredSkill(localStorage.getItem(SKILL_STORAGE_KEY));
		} catch {
			this.storageUnavailable = true;
		}
		this.hydrated = true;
	}

	private persist(): void {
		if (!browser) return;
		try {
			localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(this.progress));
			this.storageUnavailable = false;
		} catch {
			this.storageUnavailable = true;
		}
	}

	private persistDevice(): void {
		if (!browser) return;
		try {
			if (this.preferredDevice) localStorage.setItem(DEVICE_STORAGE_KEY, this.preferredDevice);
			else localStorage.removeItem(DEVICE_STORAGE_KEY);
		} catch {
			this.storageUnavailable = true;
		}
	}

	private saveSkill(skill: StoredSkill): void {
		this.skill = skill;
		if (!browser) return;
		try {
			localStorage.setItem(SKILL_STORAGE_KEY, JSON.stringify(skill));
		} catch {
			this.storageUnavailable = true;
		}
	}

	setSkillLevel(level: SkillLevel): void {
		this.saveSkill({ level, cleanAtSet: this.cleanLessons, snoozedAtClean: null });
	}

	/** «Όχι τώρα»: ask again only after the same number of further clean lessons. */
	snoozeLevelUp(): void {
		if (this.skill) this.saveSkill({ ...this.skill, snoozedAtClean: this.cleanLessons });
	}

	startPractice(lessonId: string, withHelp = false): void {
		const next = applyPracticeStart(this.progress, lessonId, new Date().toISOString(), withHelp);
		if (next === this.progress) return;
		this.progress = next;
		this.persist();
	}

	recordCompletion(lessonId: string, score: number, durationMs = 0): void {
		this.progress = applyCompletion(
			this.progress,
			lessonId,
			score,
			new Date().toISOString(),
			durationMs
		);
		this.persist();
	}

	restart(lessonId: string): void {
		this.progress = applyRestart(this.progress, lessonId);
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
		// The level stays; its counters start again with the progress they count.
		if (this.skill) this.saveSkill({ ...this.skill, cleanAtSet: 0, snoozedAtClean: null });
	}

	setDevice(device: PreferredDevice | null): void {
		this.preferredDevice = device;
		this.persistDevice();
	}
}

export const localProgress = new LocalProgressStore();
