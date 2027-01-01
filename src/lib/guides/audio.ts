import { base as appBase } from '$app/paths';
import { hasGuideAudio } from './audioManifest';

/**
 * Narration for a guide: one clip at a time from `static/audio/guides/<id>.mp3`.
 * Muted, missing or blocked audio is not an error: the clip "ends" after the
 * time it takes to read its caption, so the guide moves on the same way.
 */
export interface GuideAudio {
	/** Plays `id`; `onEnd` runs once, unless another clip or stop() comes first. */
	play(id: string, caption: string, onEnd: () => void): void;
	/** Warms one existing clip without starting playback. */
	preload(id: string): void;
	stop(): void;
	setMuted(muted: boolean): void;
	dispose(): void;
}

/** Time to read a caption: 55ms a character, never under 2.5s. */
export function readingMs(caption: string): number {
	return Math.max(2500, caption.length * 55);
}

export function createGuideAudio(opts: {
	base?: string;
	muted: boolean;
	onUnavailable?: () => void;
	createAudio?: (src: string) => HTMLAudioElement;
}): GuideAudio {
	const base = opts.base ?? `${appBase || ''}/audio/guides/`;
	const source = (id: string) => `${base.replace(/\/$/, '')}/${id}.mp3`;
	const createAudio = opts.createAudio ?? ((src: string) => new Audio(src));
	const injectedAudio = Boolean(opts.createAudio);
	let muted = opts.muted;
	let el: HTMLAudioElement | null = null;
	let preloaded: { id: string; el: HTMLAudioElement } | null = null;
	let timer: ReturnType<typeof setTimeout> | null = null;
	let current: { deadline: number; done: () => void } | null = null;
	let disposed = false;

	const silence = () => {
		if (el) {
			el.onended = el.onerror = null;
			el.pause();
			el = null;
		}
		if (timer) clearTimeout(timer);
		timer = null;
	};

	const clearPreload = () => {
		if (!preloaded) return;
		preloaded.el.pause();
		preloaded.el.removeAttribute?.('src');
		preloaded.el.load?.();
		preloaded = null;
	};

	const fallback = () => {
		const clip = current;
		if (!clip) return;
		silence();
		timer = setTimeout(clip.done, Math.max(0, clip.deadline - Date.now()));
	};

	return {
		play(id, caption, onEnd) {
			if (disposed) return;
			silence();
			const clip = {
				deadline: Date.now() + readingMs(caption),
				done: () => {
					if (current !== clip) return;
					current = null;
					silence();
					onEnd();
				}
			};
			current = clip;
			if (preloaded && preloaded.id !== id) clearPreload();
			if (muted) return fallback();
			if (!injectedAudio && !hasGuideAudio(id)) return fallback();
			const unavailable = () => {
				if (current !== clip || muted) return;
				fallback();
				opts.onUnavailable?.();
			};
			try {
				const audio = preloaded?.el ?? createAudio(source(id));
				preloaded = null;
				el = audio;
				audio.onended = clip.done;
				audio.onerror = unavailable;
				// Don't wait longer than a silent caption for permission or a stalled download.
				timer = setTimeout(clip.done, readingMs(caption));
				audio.play().then(
					() => {
						if (current !== clip || el !== audio) return;
						if (timer) clearTimeout(timer);
						// Playback started, but a broken stream may never signal its end.
						timer = setTimeout(clip.done, readingMs(caption) * 2 + 5000);
					},
					() => {
						if (el === audio) unavailable();
					}
				);
			} catch {
				unavailable();
			}
		},
		preload(id) {
			if (disposed || muted || (!injectedAudio && !hasGuideAudio(id))) return;
			if (preloaded?.id === id) return;
			clearPreload();
			try {
				const audio = createAudio(source(id));
				audio.preload = 'auto';
				preloaded = { id, el: audio };
			} catch {
				// Optional narration must never make the guide fail.
			}
		},
		stop() {
			current = null;
			silence();
			clearPreload();
		},
		setMuted(next) {
			muted = next;
			if (muted && el) fallback();
			if (muted) clearPreload();
		},
		dispose() {
			disposed = true;
			current = null;
			silence();
			clearPreload();
		}
	};
}

export { hasGuideAudio };
