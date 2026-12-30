/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />

// SvelteKit service worker. Built only for production by default; `$service-worker`
// provides the current deployment's asset lists and a unique `version`.
//
// Strategy (narrow offline MVP — B5):
//  - Precache the app shell (hashed build output + static files + prerendered pages)
//    on install; serve those cache-first.
//  - Navigations: network-first, fall back to cache, then to the /offline page — so
//    already-visited pages keep working without a connection.
//  - Other same-origin GETs (e.g. lesson content under /content): network-first with
//    a cache fallback, populating a runtime cache so visited lessons stay readable.
//  - API/auth routes are never cached and never intercepted.
//  - Old caches keyed by a previous `version` are cleaned up on activate.

import { base, build, files, version } from '$service-worker';
import { IS_ENGLISH_EDITION } from '$lib/runtimeConfig';

const sw = self as unknown as ServiceWorkerGlobalScope;

const APP_CACHE = `app-shell-${version}`;
const RUNTIME_CACHE = `runtime-${version}`;

// Immutable, content-hashed build output — safe to serve cache-first forever.
const PRECACHE_BUILD = new Set(build);
// Static files that belong to the app shell (icons, manifest). Large standalone
// decks (/kapi) and lesson markdown (/content) stay runtime-cached on demand so
// first-time SW install never blocks slow connections with megabytes of content.
const PRECACHE_FILES = files.filter(
	(path) => !path.includes('/content/') && !path.includes('/kapi/')
);
// Full precache manifest: build chunks + shell static files only. Prerendered
// lesson/theory HTML stays runtime-cached on first visit, so installing the
// service worker never blocks on downloading the whole course (more so with
// the English catalogue).
const PRECACHE = [...build, ...PRECACHE_FILES];

// The offline fallback is precached at install time via a network fetch —
// tolerantly, so a failure here can never break the whole install.
const OFFLINE_URL = `${base}/offline`;
const OFFLINE_EN_URL = `${base}/en/offline`;
const OFFLINE_URLS = IS_ENGLISH_EDITION ? [OFFLINE_URL, OFFLINE_EN_URL] : [OFFLINE_URL];

async function precacheOffline(cache: Cache, url: string): Promise<void> {
	try {
		const response = await fetch(url);
		if (response.ok && !response.redirected && response.type === 'basic') {
			await cache.put(url, response);
		}
	} catch {
		// ignore — navigationHandler still degrades gracefully.
	}
}

function isApiOrAuth(url: URL): boolean {
	// Decode before matching so encoded paths (/%61dmin, /%61pi/…, /%5F%5Fdata.json)
	// cannot slip past the exclusions and enter the caches.
	let pathname: string;
	try {
		pathname = decodeURIComponent(url.pathname);
	} catch {
		// Malformed percent-encoding: never intercept or cache it.
		return true;
	}
	pathname = pathname.replace(/\/+$/, '') || '/';
	// Strip the deployment base path (e.g. /interactive_laptop_turtorial) before
	// matching app routes.
	const localizedPath =
		base && (pathname === base || pathname.startsWith(`${base}/`))
			? pathname.slice(base.length) || '/'
			: pathname;
	const routePath = IS_ENGLISH_EDITION
		? localizedPath.replace(/^\/en(?=\/|$)/, '') || '/'
		: localizedPath;
	const inRoute = (prefix: string) => routePath === prefix || routePath.startsWith(`${prefix}/`);
	return (
		inRoute('/api') || inRoute('/login') || inRoute('/admin') || routePath.endsWith('/__data.json')
	);
}

sw.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(APP_CACHE);
			await cache.addAll(PRECACHE);
			// Best-effort: don't let an offline-page fetch failure abort the install,
			// and never cache a redirect (e.g. to /login) under /offline.
			await Promise.all(OFFLINE_URLS.map((url) => precacheOffline(cache, url)));
			await sw.skipWaiting();
		})()
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			await Promise.all(
				keys
					.filter((key) => key !== APP_CACHE && key !== RUNTIME_CACHE)
					.map((key) => caches.delete(key))
			);
			await sw.clients.claim();
		})()
	);
});

sw.addEventListener('fetch', (event) => {
	const { request } = event;

	// Only ever touch GET requests over http(s); everything else goes to the network.
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

	// Never cache or intercept authenticated data / auth flows.
	if (url.origin === location.origin && isApiOrAuth(url)) return;

	// Cross-origin requests: leave to the network (avoid caching opaque responses).
	if (url.origin !== location.origin) return;

	// 1. Immutable build assets → cache-first.
	if (PRECACHE_BUILD.has(url.pathname)) {
		event.respondWith(cacheFirst(request));
		return;
	}

	// 2. Navigations → network-first, fall back to cache, then the offline page.
	if (request.mode === 'navigate') {
		event.respondWith(navigationHandler(request));
		return;
	}

	// 3. Other same-origin GETs (static files, lesson content) → network-first
	//    with a runtime cache fallback so visited resources survive offline.
	event.respondWith(networkFirst(request));
});

async function cacheFirst(request: Request): Promise<Response> {
	const cached = await caches.match(request);
	if (cached) return cached;
	const response = await fetch(request);
	if (response.ok) {
		const cache = await caches.open(APP_CACHE);
		cache.put(request, response.clone());
	}
	return response;
}

async function navigationHandler(request: Request): Promise<Response> {
	try {
		const response = await fetch(request);
		// Cache only successful, same-origin (basic), non-redirected documents — never
		// error pages, auth redirects or opaque responses, which would poison offline.
		if (response.ok && response.type === 'basic' && !response.redirected) {
			const cache = await caches.open(RUNTIME_CACHE);
			cache.put(request, response.clone());
		}
		return response;
	} catch {
		const cached = await caches.match(request);
		if (cached) return cached;
		// Pick the offline fallback in the visitor's edition.
		const url = new URL(request.url);
		const localized =
			base && (url.pathname === base || url.pathname.startsWith(`${base}/`))
				? url.pathname.slice(base.length) || '/'
				: url.pathname;
		const preferred =
			IS_ENGLISH_EDITION && (localized === '/en' || localized.startsWith('/en/'))
				? OFFLINE_EN_URL
				: OFFLINE_URL;
		const offline = (await caches.match(preferred)) ?? (await caches.match(OFFLINE_URL));
		if (offline) return offline;
		return new Response('You are offline / Είστε εκτός σύνδεσης.', {
			status: 503,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' }
		});
	}
}

async function networkFirst(request: Request): Promise<Response> {
	try {
		const response = await fetch(request);
		if (response.ok && response.type === 'basic') {
			const cache = await caches.open(RUNTIME_CACHE);
			cache.put(request, response.clone());
		}
		return response;
	} catch {
		const cached = await caches.match(request);
		if (cached) return cached;
		throw new Error('Network error and no cache for ' + request.url);
	}
}
