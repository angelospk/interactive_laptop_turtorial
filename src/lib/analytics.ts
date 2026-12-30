/**
 * Cookieless, privacy-first aggregate analytics.
 *
 * Two optional build-time providers are supported through Vite env vars:
 *
 * - `VITE_CF_ANALYTICS_TOKEN`: Cloudflare Web Analytics beacon. Injected in the
 *   browser only when the token is set and the visitor is not on localhost and
 *   has not enabled Do-Not-Track.
 * - `VITE_GOATCOUNTER_URL`: GoatCounter count endpoint, e.g.
 *   `https://example.goatcounter.com/count`. Used for cookieless pageviews and
 *   custom events only when configured.
 *
 * Nothing here stores cookies, uses localStorage or sends anything when the
 * corresponding env var is empty. Every public function is safe to call during
 * SSR and in tests.
 */
export type AnalyticsEventName =
	| 'lesson_start'
	| 'lesson_complete'
	| 'apates_complete'
	| 'playground_open'
	| 'share_challenge'
	| 'level_selected'
	| 'level_up';

export type AnalyticsMeta = Record<string, string | number | boolean>;

const CF_BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';
const GOATCOUNTER_SRC = 'https://gc.zgo.at/count.js';

type MetaEnv = Record<string, string | boolean | undefined>;

interface AnalyticsConfig {
	cfToken: string;
	goatCounterUrl: string;
}

function readConfig(): AnalyticsConfig {
	// Literal `import.meta.env` access so Vite replaces it at build time and
	// Vitest's env stubs stay live in tests.
	const env = import.meta.env as unknown as MetaEnv | undefined;
	const token = env?.VITE_CF_ANALYTICS_TOKEN;
	const endpoint = env?.VITE_GOATCOUNTER_URL;
	return {
		cfToken: typeof token === 'string' ? token.trim() : '',
		goatCounterUrl: typeof endpoint === 'string' ? endpoint.trim() : ''
	};
}

function isLocalhostHostname(hostname: string | undefined): boolean {
	if (!hostname) return false;
	const host = hostname.toLowerCase();
	return (
		host === 'localhost' ||
		host.endsWith('.localhost') ||
		host === '127.0.0.1' ||
		host === '[::1]' ||
		host === '::1'
	);
}

function isBlockedEnvironment(): boolean {
	if (typeof navigator !== 'undefined') {
		const nav = navigator as Navigator & {
			msDoNotTrack?: string;
			globalPrivacyControl?: boolean;
		};
		if (nav.doNotTrack === '1' || nav.msDoNotTrack === '1' || nav.globalPrivacyControl === true) {
			return true;
		}
	}
	const win =
		typeof window !== 'undefined' ? (window as Window & { doNotTrack?: string }) : undefined;
	if (win?.doNotTrack === '1') return true;
	if (isLocalhostHostname(win?.location?.hostname)) return true;
	return false;
}

/**
 * True when at least one provider is configured and the current environment
 * allows analytics (not Do-Not-Track, not localhost, not Global Privacy Control).
 */
export function isAnalyticsEnabled(): boolean {
	const { cfToken, goatCounterUrl } = readConfig();
	if (!cfToken && !goatCounterUrl) return false;
	if (isBlockedEnvironment()) return false;
	return true;
}

function hasScript(doc: Document, selector: string): boolean {
	try {
		return typeof doc.querySelector === 'function' && doc.querySelector(selector) !== null;
	} catch {
		return false;
	}
}

function appendScript(
	doc: Document,
	src: string,
	options: { async?: boolean; defer?: boolean; attributes?: Record<string, string> }
): void {
	const script = doc.createElement('script');
	script.src = src;
	if (options.async) script.async = true;
	if (options.defer) script.defer = true;
	for (const [name, value] of Object.entries(options.attributes ?? {})) {
		script.setAttribute(name, value);
	}
	const parent = doc.head ?? doc.body ?? doc.documentElement;
	if (parent && typeof parent.appendChild === 'function') {
		parent.appendChild(script);
	}
}

let initializedDocument: Document | null = null;

/**
 * Injects the configured analytics scripts once. No-op in SSR/tests, when
 * unconfigured, or when privacy settings block analytics.
 */
export function initAnalytics(): void {
	if (typeof window === 'undefined' || typeof document === 'undefined') return;
	if (initializedDocument === document) return;
	if (!isAnalyticsEnabled()) return;

	const { cfToken, goatCounterUrl } = readConfig();
	const doc = document;
	try {
		if (cfToken && !hasScript(doc, 'script[data-cf-beacon]')) {
			appendScript(doc, CF_BEACON_SRC, {
				defer: true,
				attributes: {
					'data-cf-beacon': JSON.stringify({ token: cfToken })
				}
			});
		}
		if (goatCounterUrl && !hasScript(doc, 'script[data-goatcounter]')) {
			appendScript(doc, GOATCOUNTER_SRC, {
				async: true,
				attributes: {
					'data-goatcounter': goatCounterUrl
				}
			});
		}
	} catch {
		// Analytics is best-effort and must never break the page.
	}
	initializedDocument = doc;
}

/**
 * Builds a GoatCounter count URL for a page path and optional title.
 * Pure and deterministic so it can be unit tested without a browser.
 */
export function buildGoatCounterUrl(endpoint: string, path: string, title = ''): string {
	const base = endpoint.trim().replace(/\/+$/, '');
	if (!base) return '';
	let url: URL;
	try {
		url = new URL(base);
	} catch {
		return '';
	}
	url.searchParams.set('p', path || '/');
	if (title.trim()) url.searchParams.set('t', title.trim());
	return url.toString();
}

function formatEventTitle(name: string, meta: AnalyticsMeta | undefined): string {
	if (!meta) return name;
	const parts: string[] = [];
	for (const [key, value] of Object.entries(meta)) {
		if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
			parts.push(`${key}=${value}`);
		}
	}
	return parts.length ? `${name} (${parts.join(', ')})` : name;
}

function sendBeacon(url: string): void {
	try {
		if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
			if (navigator.sendBeacon(url)) return;
		}
	} catch {
		// Fall through to fetch.
	}
	try {
		if (typeof fetch === 'function') {
			void fetch(url, { method: 'GET', keepalive: true, mode: 'no-cors' }).catch(() => {});
		}
	} catch {
		// Analytics is best-effort and must never break the app.
	}
}

/**
 * Sends a cookieless event to GoatCounter when configured. Never throws and
 * never sends anything when disabled, unconfigured or outside the browser.
 */
export function trackEvent(name: AnalyticsEventName, meta?: AnalyticsMeta): void {
	if (typeof window === 'undefined') return;
	if (!isAnalyticsEnabled()) return;
	const { goatCounterUrl } = readConfig();
	if (!goatCounterUrl) return;

	const url = buildGoatCounterUrl(
		goatCounterUrl,
		`/events/${encodeURIComponent(name)}`,
		formatEventTitle(name, meta)
	);
	if (!url) return;

	let eventUrl: string;
	try {
		const parsed = new URL(url);
		parsed.searchParams.set('e', 'true');
		eventUrl = parsed.toString();
	} catch {
		return;
	}
	sendBeacon(eventUrl);
}
