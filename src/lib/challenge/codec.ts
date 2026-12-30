/** One shared result. Everything here came from a URL once decoded: trust nothing else. */
export interface ChallengePayload {
	lessonId: string;
	/** 0-100 */
	score: number;
	/** 0 = not known */
	durationSec: number;
	/** First name the sender typed, or null. */
	from: string | null;
}

export const CHALLENGE_PARAM = 'challenge';
const MAX_SEC = 3600;

/** Letters, spaces, hyphen, apostrophe: no digits, dots or slashes, so never a link or a phone number. */
export function cleanName(raw: string): string | null {
	const name = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
	return /^\p{L}[\p{L}\p{M} '’-]{0,19}$/u.test(name) ? name : null;
}

const toB64 = (s: string) =>
	btoa(String.fromCharCode(...new TextEncoder().encode(s)))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');
const fromB64 = (s: string) =>
	new TextDecoder('utf-8', { fatal: true }).decode(
		Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
	);

/** `1.<lessonId>.<score>.<sec>[.<name as base64url>]`, about 25-70 characters. */
export function encodeChallenge(p: ChallengePayload): string {
	const score = Math.min(100, Math.max(0, Math.round(p.score)));
	const sec = Math.min(MAX_SEC, Math.max(0, Math.round(p.durationSec)));
	const name = p.from ? cleanName(p.from) : null;
	return ['1', p.lessonId, score, sec, ...(name ? [toB64(name)] : [])].join('.');
}

/** Null for anything malformed. The caller must still look `lessonId` up in the catalogue. */
export function decodeChallenge(raw: string | null): ChallengePayload | null {
	if (!raw || raw.length > 250) return null;
	const m = /^1\.([A-Za-z0-9_-]{1,64})\.(\d{1,3})\.(\d{1,4})(?:\.([A-Za-z0-9_-]*))?$/.exec(raw);
	if (!m) return null;
	const score = Number(m[2]);
	const durationSec = Number(m[3]);
	if (score > 100 || durationSec > MAX_SEC) return null;
	let from: string | null = null;
	try {
		from = m[4] ? cleanName(fromB64(m[4])) : null;
	} catch {
		// A damaged name does not spoil the invitation.
	}
	return { lessonId: m[1], score, durationSec, from };
}
