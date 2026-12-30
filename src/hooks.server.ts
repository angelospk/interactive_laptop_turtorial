import type { Handle } from '@sveltejs/kit';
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

	// Redirect to login if not authenticated and not already on login page or API.
	// Only for navigational GET requests — never bounce actions/data/non-GET to an HTML
	// login page. Allow /admin/login without a user session.
	if (
		event.request.method === 'GET' &&
		!event.locals.user &&
		!event.locals.admin &&
		!event.url.pathname.startsWith('/login') &&
		!event.url.pathname.startsWith('/api') &&
		!event.url.pathname.startsWith('/admin/login') &&
		// Public theory library (serves only public manifest/content, no user data)
		!event.url.pathname.startsWith('/library') &&
		!event.url.pathname.startsWith('/content') &&
		// Public "Απάτη ή Όχι;" scam-spotter practice (seed-only, no user data)
		!event.url.pathname.startsWith('/apates') &&
		// Public offline fallback page so the service worker caches real offline HTML
		event.url.pathname !== '/offline'
	) {
		// Remember where the user was heading so login can send them back there.
		const target = (event.url.pathname + event.url.search).slice(0, 512);
		const loginUrl = new URL('/login', event.url);
		if (target && target !== '/') {
			loginUrl.searchParams.set('redirectTo', target);
		}
		return Response.redirect(loginUrl, 302);
	}

	return resolve(event);
};

// Paraglide handle - Force Greek locale
const handleParaglide: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request }) => {
		event.request = request;

		// Force Greek locale regardless of browser settings
		const forcedLocale = 'el';

		return resolve(event, {
			transformPageChunk: ({ html }) => html.replace('%paraglide.lang%', forcedLocale)
		});
	});

// Combine handles. The static build has no accounts: every page is public and
// progress is local-first, so the auth handle must not redirect during prerender.
export const handle: Handle = IS_STATIC_SITE ? handleParaglide : sequence(handleAuth, handleParaglide);
