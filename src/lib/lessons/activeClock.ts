/**
 * How long somebody really practised. No timer runs and nothing is shown: every
 * input adds the time since the previous one, and a long pause (a phone call,
 * a coffee) counts as at most `MAX_GAP_MS`.
 */
export const MAX_GAP_MS = 60_000;

export class ActiveClock {
	private total = 0;
	private last: number | null = null;
	constructor(private now: () => number = () => performance.now()) {}

	/** First call starts the clock; later calls add the time since the last one. */
	touch(): void {
		const t = this.now();
		if (this.last !== null) this.total += Math.min(t - this.last, MAX_GAP_MS);
		this.last = t;
	}
	/** Tab hidden: the time until the next touch does not count. */
	pause(): void {
		if (this.last === null) return;
		this.touch();
		this.last = null;
	}
	/** Reads the total and starts from zero. */
	take(): number {
		if (this.last !== null) this.touch();
		const ms = Math.round(this.total);
		this.reset();
		return ms;
	}
	reset(): void {
		this.total = 0;
		this.last = null;
	}
}
