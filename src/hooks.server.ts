import type { Handle } from '@sveltejs/kit';
import { deLocalizeUrl, extractLocaleFromUrl, localizeUrl } from '$lib/paraglide/runtime';
import { paraglideMiddleware } from '$lib/paraglide/server';
import { sequence } from '@sveltejs/kit/hooks';
import { verifySessionCookie, verifyAdminCookie } from '$lib/server/session';
import { getSessionSecret } from '$lib/server/sessionSecret';
import { IS_STATIC_SITE } from '$lib/runtimeConfig';

// Authentication handle
const handleAuth: Handle = async ({ event, resolve }) => {
	const sessionCookie = event.cookies.get('session');
	const adminCookie = event.cookies.get('admin_session');
	const secret = getSessionSecret();

	// admin_session is a separate password-gated cookie — verify its HMAC signature
	// instead of trusting a forgeable literal 'true'.
	let isAdminCookieValid = false;
	if (adminCookie) {
		isAdminCookieValid = verifyAdminCookie(adminCookie, secret);
		if (!isAdminCookieValid) {
			event.cookies.delete('admin_session', { path: '/' });
		}
	}

	if (isAdminCookieValid) {
		event.locals.admin = true;
	}

	if (sessionCookie) {
		// Signed HMAC cookie — verify before trusting. Forged/tampered/legacy
		// unsigned cookies fail verification and are cleared (treated as logged-out).
		const user = verifySessionCookie(sessionCookie, secret);
		if (user) {
			event.locals.user = user;
			// Admin access is gated exclusively on the password-verified admin_session
			// cookie — passwordless username login must never grant admin privileges.
		} else {
			event.cookies.delete('session', { path: '/' });
		}
	}

	// The rules below name Greek paths; `/en/library` is as public as `/library`.
	const { pathname } = deLocalizeUrl(event.url);

	// Redirect to login if not authenticated and not already on login page or API.
	// Only for navigational GET requests — never bounce actions/data/non-GET to an HTML
	// login page. Allow /admin/login without a user session.
	if (
		event.request.method === 'GET' &&
		!event.locals.user &&
		!event.locals.admin &&
		!pathname.startsWith('/login') &&
		!pathname.startsWith('/api') &&
		!pathname.startsWith('/admin/login') &&
		// Public theory library (serves only public manifest/content, no user data)
		!pathname.startsWith('/library') &&
		!pathname.startsWith('/content') &&
		// Public "Απάτη ή Όχι;" scam-spotter practice (seed-only, no user data)
		!pathname.startsWith('/apates') &&
		// Public trust, playground, and challenge pages
		!pathname.startsWith('/about') &&
		!pathname.startsWith('/privacy') &&
		!pathname.startsWith('/terms') &&
		!pathname.startsWith('/playground') &&
		!pathname.startsWith('/challenge') &&
		// Public offline fallback page so the service worker caches real offline HTML
		pathname !== '/offline'
	) {
		// Remember where the user was heading so login can send them back there.
		const target = (event.url.pathname + event.url.search).slice(0, 512);
		const loginUrl = localizeUrl(new URL('/login', event.url), {
			locale: extractLocaleFromUrl(event.url)
		});
		if (target && target !== '/') {
			loginUrl.searchParams.set('redirectTo', target);
		}
		return Response.redirect(loginUrl, 302);
	}

	return resolve(event);
};

// Paraglide handle - the URL decides the locale: Greek at the root, English under /en
const handleParaglide: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) => {
		event.request = request;

		return resolve(event, {
			transformPageChunk: ({ html }) => html.replace('%paraglide.lang%', locale)
		});
	});

// Combine handles. The static build has no accounts: every page is public and
// progress is local-first, so the auth handle must not redirect during prerender.
export const handle: Handle = IS_STATIC_SITE
	? handleParaglide
	: sequence(handleAuth, handleParaglide);
