import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	buildGoatCounterUrl,
	initAnalytics,
	isAnalyticsEnabled,
	trackEvent,
	type AnalyticsEventName
} from './analytics';

function clearAnalyticsEnv(): void {
	vi.stubEnv('VITE_CF_ANALYTICS_TOKEN', '');
	vi.stubEnv('VITE_GOATCOUNTER_URL', '');
}

afterEach(() => {
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('isAnalyticsEnabled', () => {
	it('is false when no provider is configured', () => {
		clearAnalyticsEnv();
		expect(isAnalyticsEnabled()).toBe(false);
	});

	it('is true when configured in a normal browser environment', () => {
		clearAnalyticsEnv();
		vi.stubEnv('VITE_GOATCOUNTER_URL', 'https://example.goatcounter.com/count');
		vi.stubGlobal('window', { location: { hostname: 'example.com' } });
		expect(isAnalyticsEnabled()).toBe(true);
	});

	it('is false on Do-Not-Track and localhost', () => {
		clearAnalyticsEnv();
		vi.stubEnv('VITE_CF_ANALYTICS_TOKEN', 'cf-token');
		vi.stubGlobal('window', {
			location: { hostname: 'example.com' },
			doNotTrack: '1'
		});
		expect(isAnalyticsEnabled()).toBe(false);

		vi.stubGlobal('window', {
			location: { hostname: 'localhost' },
			doNotTrack: '0'
		});
		expect(isAnalyticsEnabled()).toBe(false);
	});
});

interface FakeScript {
	tagName: string;
	src: string;
	async: boolean;
	defer: boolean;
	attrs: Record<string, string>;
	setAttribute(name: string, value: string): void;
}

function makeFakeScript(tag: string): FakeScript {
	return {
		tagName: tag.toUpperCase(),
		src: '',
		async: false,
		defer: false,
		attrs: {},
		setAttribute(name: string, value: string) {
			this.attrs[name] = value;
		}
	};
}

describe('initAnalytics', () => {
	it('is a safe no-op when unconfigured', () => {
		clearAnalyticsEnv();
		const fetchSpy = vi.fn();
		vi.stubGlobal('fetch', fetchSpy);
		expect(() => initAnalytics()).not.toThrow();
		expect(() => initAnalytics()).not.toThrow();
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	it('injects configured scripts once', async () => {
		vi.resetModules();
		clearAnalyticsEnv();
		vi.stubEnv('VITE_CF_ANALYTICS_TOKEN', 'cf-token');
		vi.stubEnv('VITE_GOATCOUNTER_URL', 'https://example.goatcounter.com/count');

		const created: FakeScript[] = [];
		const fakeDocument = {
			head: {
				appendChild(node: FakeScript) {
					created.push(node);
					return node;
				}
			},
			createElement: makeFakeScript,
			querySelector(selector: string) {
				const match = /^script\[(.+)\]$/.exec(selector);
				if (!match) return null;
				return created.find((script) => match[1] in script.attrs) ?? null;
			}
		};
		vi.stubGlobal('window', { location: { hostname: 'example.com' } });
		vi.stubGlobal('document', fakeDocument);

		const analytics = await import('./analytics');
		expect(() => analytics.initAnalytics()).not.toThrow();
		expect(() => analytics.initAnalytics()).not.toThrow();
		expect(created).toHaveLength(2);

		const cf = created.find((script) => 'data-cf-beacon' in script.attrs);
		const goat = created.find((script) => 'data-goatcounter' in script.attrs);
		expect(cf?.src).toBe('https://static.cloudflareinsights.com/beacon.min.js');
		expect(JSON.parse(cf?.attrs['data-cf-beacon'] ?? '{}')).toEqual({ token: 'cf-token' });
		expect(goat?.src).toBe('https://gc.zgo.at/count.js');
		expect(goat?.attrs['data-goatcounter']).toBe('https://example.goatcounter.com/count');
	});
});

describe('trackEvent', () => {
	const events: AnalyticsEventName[] = [
		'lesson_start',
		'lesson_complete',
		'apates_complete',
		'playground_open',
		'share_challenge',
		'level_selected',
		'level_up'
	];

	it('never throws and makes no network call when unconfigured', () => {
		clearAnalyticsEnv();
		const fetchSpy = vi.fn();
		vi.stubGlobal('fetch', fetchSpy);
		for (const event of events) {
			expect(() => trackEvent(event, { module: 'module1', step: 1, done: true })).not.toThrow();
		}
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	it('sends a cookieless event beacon when GoatCounter is configured', () => {
		clearAnalyticsEnv();
		vi.stubEnv('VITE_GOATCOUNTER_URL', 'https://example.goatcounter.com/count');
		vi.stubGlobal('window', { location: { hostname: 'example.com' } });
		vi.stubGlobal('navigator', {});
		const fetchSpy = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
		vi.stubGlobal('fetch', fetchSpy);

		trackEvent('level_up', { level: 3, module: 'module1' });

		expect(fetchSpy).toHaveBeenCalledTimes(1);
		const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
		const parsed = new URL(url);
		expect(parsed.origin + parsed.pathname).toBe('https://example.goatcounter.com/count');
		expect(parsed.searchParams.get('p')).toBe('/events/level_up');
		expect(parsed.searchParams.get('t')).toBe('level_up (level=3, module=module1)');
		expect(parsed.searchParams.get('e')).toBe('true');
		expect(init).toMatchObject({ method: 'GET', keepalive: true, mode: 'no-cors' });
	});
});

describe('buildGoatCounterUrl', () => {
	it('builds an encoded count URL with path and title', () => {
		const url = buildGoatCounterUrl(
			'https://example.goatcounter.com/count',
			'/lessons/module1',
			'Μάθημα 1'
		);
		expect(url).toBe(
			'https://example.goatcounter.com/count?p=%2Flessons%2Fmodule1&t=%CE%9C%CE%AC%CE%B8%CE%B7%CE%BC%CE%B1+1'
		);
	});

	it('omits an empty title and normalises a trailing slash', () => {
		expect(buildGoatCounterUrl('https://example.goatcounter.com/count/', '/', '')).toBe(
			'https://example.goatcounter.com/count?p=%2F'
		);
	});

	it('returns an empty string for an empty or invalid endpoint', () => {
		expect(buildGoatCounterUrl('', '/', 'title')).toBe('');
		expect(buildGoatCounterUrl('not a url', '/', 'title')).toBe('');
	});
});
