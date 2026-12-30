/**
 * Gentle, realistic European phone ringtone synthesised with Web Audio API.
 * Used on incoming-call cards in «Απάτη ή Όχι;» when the learner taps
 * «Ακούστε το κουδούνισμα» — zero external assets, works 100% offline,
 * never autoplays, and stops cleanly on demand or component destroy.
 */

export interface RingtoneHandle {
	stop: () => void;
}

export function playPhoneRingtone(onEnded?: () => void): RingtoneHandle {
	if (typeof window === 'undefined') {
		onEnded?.();
		return { stop: () => {} };
	}

	const AudioCtx =
		window.AudioContext ||
		(window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

	if (!AudioCtx) {
		onEnded?.();
		return { stop: () => {} };
	}

	let stopped = false;
	let ctx: AudioContext | null = null;
	let endTimer: ReturnType<typeof setTimeout> | null = null;

	const stop = () => {
		if (stopped) return;
		stopped = true;
		if (endTimer !== null) {
			clearTimeout(endTimer);
			endTimer = null;
		}
		if (ctx) {
			const closing = ctx;
			ctx = null;
			closing.close().catch(() => {});
		}
	};

	try {
		ctx = new AudioCtx();
		const now = ctx.currentTime;

		// Two classic soft European ring bursts (425 Hz + 440 Hz gentle beat)
		const bursts: Array<[number, number]> = [
			[0.05, 0.95],
			[1.65, 2.55]
		];

		for (const [start, end] of bursts) {
			const gain = ctx.createGain();
			gain.gain.setValueAtTime(0.0001, now + start);
			gain.gain.exponentialRampToValueAtTime(0.11, now + start + 0.04);
			gain.gain.setValueAtTime(0.11, now + end - 0.06);
			gain.gain.exponentialRampToValueAtTime(0.0001, now + end);
			gain.connect(ctx.destination);

			const osc1 = ctx.createOscillator();
			osc1.type = 'sine';
			osc1.frequency.setValueAtTime(425, now + start);
			osc1.connect(gain);

			const osc2 = ctx.createOscillator();
			osc2.type = 'sine';
			osc2.frequency.setValueAtTime(445, now + start);
			osc2.connect(gain);

			osc1.start(now + start);
			osc2.start(now + start);
			osc1.stop(now + end + 0.02);
			osc2.stop(now + end + 0.02);
		}

		endTimer = setTimeout(() => {
			stop();
			onEnded?.();
		}, 2700);
	} catch {
		stop();
		onEnded?.();
	}

	return { stop };
}
