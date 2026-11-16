import { json } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { InvalidUsernameError, loginOrCreateUser } from '$lib/server/auth';
import { signSessionCookie } from '$lib/server/session';
import { getSessionSecret } from '$lib/server/sessionSecret';
import type { RequestHandler } from './$types';

const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const MAX_COOKIE_CHARS = 3800; // under the 4096-byte cookie limit, with room for the attributes

export const POST: RequestHandler = async ({ request, cookies }) => {
	try {
		const { username } = await request.json();

		if (!username || typeof username !== 'string') {
			return json({ error: 'Username is required' }, { status: 400 });
		}

		// Login or create user
		const user = await loginOrCreateUser(username);

		// Set signed session cookie (HMAC — tamper-proof, cannot forge isAdmin)
		const session = signSessionCookie(user, getSessionSecret(), SESSION_MAX_AGE);
		// Browsers drop a cookie over ~4 KB: an old account with a very long name cannot hold a
		// session, so say so instead of failing with 500 (QA 2026-11-15 F4).
		if (session.length > MAX_COOKIE_CHARS) {
			return json({ error: 'Το όνομα χρήστη είναι πολύ μεγάλο' }, { status: 400 });
		}
		cookies.set('session', session, {
			path: '/',
			httpOnly: true,
			secure: !dev,
			sameSite: 'strict',
			maxAge: SESSION_MAX_AGE
		});

		return json({ success: true, user });
	} catch (error) {
		if (error instanceof InvalidUsernameError) {
			return json({ error: error.message }, { status: 400 });
		}
		console.error('Login error:', error);
		return json(
			{ error: error instanceof Error ? error.message : 'Login failed' },
			{ status: 500 }
		);
	}
};
