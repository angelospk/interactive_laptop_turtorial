import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createGuideAudio, hasGuideAudio, readingMs } from './audio';

vi.mock('$app/paths', () => ({ base: '/tutorial' }));

class FakeAudio {
	static last: FakeAudio;
	onended: (() => void) | null = null;
	onerror: (() => void) | null = null;
	paused = true;
	constructor(public src: string) {
		FakeAudio.last = this;
	}
	play = vi.fn(() => {
		this.paused = false;
		return Promise.resolve();
	});
	pause = vi.fn(() => {
		this.paused = true;
	});
}

const make = (muted = false) =>
	createGuideAudio({
		base: '/a/',
		muted,
		createAudio: (src) => new FakeAudio(src) as unknown as HTMLAudioElement
	});

describe('guide audio', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it('never requests missing files, even for preload', () => {
		const create = vi.fn();
		vi.stubGlobal('Audio', create);
		try {
			const audio = createGuideAudio({ muted: false });
			const end = vi.fn();
			expect(hasGuideAudio('no.such.recording')).toBe(false);
			audio.preload('no.such.recording');
			audio.play('no.such.recording', 'hello', end);
			expect(create).not.toHaveBeenCalled();
			vi.advanceTimersByTime(2500);
			expect(end).toHaveBeenCalledOnce();
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it('preloads only one clip, uses the deployment base and reuses the element', () => {
		const createAudio = vi.fn((src: string) => new FakeAudio(src) as unknown as HTMLAudioElement);
		const audio = createGuideAudio({ muted: false, createAudio });
		audio.preload('a');
		const first = FakeAudio.last;
		audio.preload('b');
		audio.preload('b');
		expect(first.pause).toHaveBeenCalled();
		expect(FakeAudio.last.play).not.toHaveBeenCalled();
		audio.play('b', 'caption', vi.fn());
		expect(createAudio).toHaveBeenCalledTimes(2);
		expect(FakeAudio.last.src).toBe('/tutorial/audio/guides/b.mp3');
		expect(FakeAudio.last.play).toHaveBeenCalledOnce();
	});

	it('a pending play promise cannot extend the caption time', () => {
		const audio = createGuideAudio({
			muted: false,
			createAudio: (src) => {
				const el = new FakeAudio(src);
				el.play = vi.fn(() => new Promise<void>(() => {}));
				return el as unknown as HTMLAudioElement;
			}
		});
		const end = vi.fn();
		audio.play('a', 'caption', end);
		vi.advanceTimersByTime(2500);
		expect(end).toHaveBeenCalledOnce();
		expect(FakeAudio.last.pause).toHaveBeenCalledOnce();
	});

	it('a late error or mute keeps the original reading deadline', () => {
		for (const mute of [false, true]) {
			const audio = make();
			const end = vi.fn();
			audio.play('a', 'caption', end);
			vi.advanceTimersByTime(2000);
			if (mute) audio.setMuted(true);
			else FakeAudio.last.onerror?.();
			vi.advanceTimersByTime(500);
			expect(end).toHaveBeenCalledOnce();
		}
	});

	it('disposes of both elements and ignores late events and future calls', () => {
		const audio = make();
		const end = vi.fn();
		audio.play('a', 'caption', end);
		const first = FakeAudio.last;
		const ended = first.onended;
		audio.preload('b');
		const second = FakeAudio.last;
		audio.dispose();
		ended?.();
		audio.play('c', 'caption', end);
		audio.preload('d');
		vi.runAllTimers();
		expect(first.pause).toHaveBeenCalled();
		expect(second.pause).toHaveBeenCalled();
		expect(FakeAudio.last).toBe(second);
		expect(end).not.toHaveBeenCalled();
	});

	it('gives a caption at least 2.5s, longer captions more', () => {
		expect(readingMs('σύντομο')).toBe(2500);
		expect(readingMs('x'.repeat(100))).toBe(5500);
	});

	it('plays the clip file and reports its end once', () => {
		const onEnd = vi.fn();
		make().play('common.known.1', 'Ωραία!', onEnd);
		expect(FakeAudio.last.src).toBe('/a/common.known.1.mp3');
		FakeAudio.last.onended?.();
		FakeAudio.last.onended?.();
		expect(onEnd).toHaveBeenCalledTimes(1);
	});

	it('muted: no audio, the end comes after the reading time', () => {
		const onEnd = vi.fn();
		make(true).play('x', 'Ωραία!', onEnd);
		vi.advanceTimersByTime(2499);
		expect(onEnd).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(onEnd).toHaveBeenCalledTimes(1);
	});

	it('a missing file falls back to the reading time, silently', () => {
		const onEnd = vi.fn();
		make().play('x', 'Ωραία!', onEnd);
		FakeAudio.last.onerror?.();
		vi.advanceTimersByTime(2500);
		expect(onEnd).toHaveBeenCalledTimes(1);
	});

	it('a blocked play() falls back too', async () => {
		const onEnd = vi.fn();
		const audio = createGuideAudio({
			base: '/a/',
			muted: false,
			createAudio: (src) => {
				const a = new FakeAudio(src);
				a.play = vi.fn(() => Promise.reject(new Error('NotAllowedError')));
				return a as unknown as HTMLAudioElement;
			}
		});
		audio.play('x', 'Ωραία!', onEnd);
		await vi.advanceTimersByTimeAsync(2500);
		expect(onEnd).toHaveBeenCalledTimes(1);
	});

	it('a newer clip or stop() silences the old one and drops its end', () => {
		const onEnd = vi.fn();
		const audio = make();
		audio.play('a', 'x', onEnd);
		const first = FakeAudio.last;
		audio.play('b', 'y', vi.fn());
		expect(first.pause).toHaveBeenCalled();
		first.onended?.();
		audio.stop();
		expect(FakeAudio.last.pause).toHaveBeenCalled();
		expect(onEnd).not.toHaveBeenCalled();
	});

	it('an audio element that cannot be created falls back to the reading time', () => {
		const onEnd = vi.fn();
		const audio = createGuideAudio({
			base: '/a/',
			muted: false,
			createAudio: () => {
				throw new Error('no audio');
			}
		});
		audio.play('x', 'Ωραία!', onEnd);
		vi.advanceTimersByTime(2500);
		expect(onEnd).toHaveBeenCalledTimes(1);
	});

	it('a play() that throws synchronously falls back too', () => {
		const onEnd = vi.fn();
		const audio = createGuideAudio({
			base: '/a/',
			muted: false,
			createAudio: (src) => {
				const a = new FakeAudio(src);
				a.play = vi.fn(() => {
					throw new Error('sync failure');
				});
				return a as unknown as HTMLAudioElement;
			}
		});
		audio.play('x', 'Ωραία!', onEnd);
		vi.advanceTimersByTime(2500);
		expect(onEnd).toHaveBeenCalledTimes(1);
	});

	it('muting mid-clip stops the sound but still ends the clip', () => {
		const onEnd = vi.fn();
		const audio = make();
		audio.play('a', 'Ωραία!', onEnd);
		audio.setMuted(true);
		expect(FakeAudio.last.pause).toHaveBeenCalled();
		vi.advanceTimersByTime(2500);
		expect(onEnd).toHaveBeenCalledTimes(1);
	});
});

describe('guide audio that never finishes', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it('a clip that neither ends nor fails still ends, after its playback watchdog', async () => {
		const onEnd = vi.fn();
		make().play('x', 'Ωραία!', onEnd);
		await vi.advanceTimersByTimeAsync(2 * 2500 + 4999);
		expect(onEnd).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(onEnd).toHaveBeenCalledTimes(1);
		FakeAudio.last.onended?.();
		expect(onEnd).toHaveBeenCalledTimes(1);
	});
});
