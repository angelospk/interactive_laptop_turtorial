export type DatabaseEnvironment = Record<string, string | undefined>;

export type DatabaseTarget =
	| { kind: 'turso'; url: string; authToken: string }
	| { kind: 'local'; path: string };

export function isValidTursoUrl(url: string): boolean {
	try {
		const protocol = new URL(url).protocol;
		return protocol === 'libsql:' || protocol === 'https:';
	} catch {
		return false;
	}
}

/** Resolve the database once, with no silent fallback from a broken remote setup. */
export function resolveDatabaseTarget(environment: DatabaseEnvironment): DatabaseTarget {
	const url = environment.TURSO_DATABASE_URL?.trim() ?? '';
	const token = environment.TURSO_AUTH_TOKEN?.trim() ?? '';

	if (url || token) {
		if (!url || !token || !isValidTursoUrl(url)) {
			throw new Error(
				'TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must both be set, and the URL must use libsql: or https:.'
			);
		}
		return { kind: 'turso', url, authToken: token };
	}

	if (environment.VERCEL) {
		throw new Error(
			'Turso credentials are required on Vercel. Refusing to use local.db in a deployed environment.'
		);
	}

	return { kind: 'local', path: 'local.db' };
}
