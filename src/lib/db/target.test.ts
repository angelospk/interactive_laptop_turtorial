import { describe, expect, it } from 'vitest';
import { resolveDatabaseTarget } from './target';

describe('resolveDatabaseTarget', () => {
	it('uses Turso when both credentials are valid', () => {
		expect(
			resolveDatabaseTarget({
				TURSO_DATABASE_URL: 'libsql://example.turso.io',
				TURSO_AUTH_TOKEN: 'token'
			})
		).toEqual({ kind: 'turso', url: 'libsql://example.turso.io', authToken: 'token' });
	});

	it('uses local.db only when credentials are both absent outside Vercel', () => {
		expect(resolveDatabaseTarget({})).toEqual({ kind: 'local', path: 'local.db' });
	});

	it('rejects partial, malformed, or deployed local configuration', () => {
		expect(() =>
			resolveDatabaseTarget({ TURSO_DATABASE_URL: 'libsql://example.turso.io' })
		).toThrow('TURSO_DATABASE_URL and TURSO_AUTH_TOKEN');
		expect(() =>
			resolveDatabaseTarget({ TURSO_DATABASE_URL: 'sqlite:local.db', TURSO_AUTH_TOKEN: 'token' })
		).toThrow('TURSO_DATABASE_URL and TURSO_AUTH_TOKEN');
		expect(() => resolveDatabaseTarget({ VERCEL: '1' })).toThrow(
			'Turso credentials are required on Vercel'
		);
	});
});
