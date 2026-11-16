import { db, users, type User } from '$lib/db/client';
import { eq } from 'drizzle-orm';
import type { PreferredDevice } from '$lib/db/schema';
import type { UserSession } from '$lib/types';

/**
 * Simple username-based authentication
 * Users are auto-created on first login
 */

export async function createUser(username: string, displayName?: string): Promise<User> {
	const [user] = await db
		.insert(users)
		.values({
			username,
			displayName: displayName || username,
			lastLogin: new Date()
		})
		.returning();

	return user;
}

export async function getUserByUsername(username: string): Promise<User | undefined> {
	const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
	return user;
}

/**
 * Stamps the login time and returns the REFRESHED row. Callers sign the session
 * cookie from this value, so returning the pre-update row would advertise the
 * previous login time (bd-hem).
 */
export async function updateLastLogin(userId: string): Promise<User | undefined> {
	const [user] = await db
		.update(users)
		.set({ lastLogin: new Date() })
		.where(eq(users.id, userId))
		.returning();
	return user;
}

/** A username the user must change (the login endpoint answers 400 with this message). */
export class InvalidUsernameError extends Error {}

/** New accounts only: a longer name made a row, then a cookie too large to set (QA 2026-11-15 F4). */
export const MAX_NEW_USERNAME = 64;

export async function loginOrCreateUser(username: string): Promise<UserSession> {
	// Validate username
	const sanitized = username.trim().toLowerCase();
	if (!sanitized || sanitized.length < 2) {
		throw new InvalidUsernameError('Το όνομα χρήστη πρέπει να έχει τουλάχιστον 2 χαρακτήρες');
	}

	// Find or create user
	let user = await getUserByUsername(sanitized);

	if (!user) {
		if (sanitized.length > MAX_NEW_USERNAME) {
			throw new InvalidUsernameError(
				`Το όνομα χρήστη μπορεί να έχει έως ${MAX_NEW_USERNAME} χαρακτήρες`
			);
		}
		user = await createUser(sanitized, sanitized);
	} else {
		// Use the refreshed row: the cookie is signed from what we return here.
		user = (await updateLastLogin(user.id)) ?? user;
	}

	return toUserSession(user);
}

/** Maps a DB user row to the public session shape (used for login + preference updates). */
export function toUserSession(user: User): UserSession {
	return {
		id: user.id,
		username: user.username,
		displayName: user.displayName || undefined,
		lastLogin: user.lastLogin || undefined,
		isAdmin: user.isAdmin || false,
		preferredDevice: user.preferredDevice ?? null
	};
}

export async function getUserById(userId: string): Promise<User | undefined> {
	const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
	return user;
}

/**
 * Persists the user's preferred learning device and returns the refreshed
 * session (so the caller can re-sign the cookie). Returns null if the user row
 * is gone.
 */
export async function updatePreferredDevice(
	userId: string,
	device: PreferredDevice
): Promise<UserSession | null> {
	const [user] = await db
		.update(users)
		.set({ preferredDevice: device })
		.where(eq(users.id, userId))
		.returning();
	return user ? toUserSession(user) : null;
}
