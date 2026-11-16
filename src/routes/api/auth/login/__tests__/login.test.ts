import { describe, it, expect, vi } from 'vitest';
import { createTestDb, type TestDb } from '$lib/db/__tests__/testDb';

let currentDb: TestDb;
vi.mock('$lib/db/client', async () => {
	const schema = await import('$lib/db/schema');
	return {
		get db() {
			return currentDb;
		},
		...schema
	};
});
vi.mock('$lib/server/sessionSecret', () => ({ getSessionSecret: () => 'test-secret-at-least-16' }));

const { POST } = await import('../+server');

function call(body: unknown) {
	const cookies = { set: vi.fn(), get: vi.fn(), delete: vi.fn() };
	const request = new Request('http://localhost/api/auth/login', {
		method: 'POST',
		body: JSON.stringify(body)
	});
	return { res: POST({ request, cookies } as never) as Promise<Response>, cookies };
}

// QA 2026-11-15 F4: {"username":"Z"} answered 500; a 2000-character name made a row, then 500.
describe('POST /api/auth/login', () => {
	it('answers 400 with a Greek message for a one-letter name', async () => {
		currentDb = await createTestDb();
		const { res, cookies } = call({ username: 'Z' });
		const r = await res;
		expect(r.status).toBe(400);
		expect((await r.json()).error).toMatch(/τουλάχιστον 2/);
		expect(cookies.set).not.toHaveBeenCalled();
	});

	it('answers 400 for a 2000-character name and sets no cookie', async () => {
		currentDb = await createTestDb();
		const { res, cookies } = call({ username: 'a'.repeat(2000) });
		const r = await res;
		expect(r.status).toBe(400);
		expect(cookies.set).not.toHaveBeenCalled();
	});

	it('answers 400, not 500, for an old account whose name makes a cookie too large (Codex)', async () => {
		currentDb = await createTestDb();
		const { createUser } = await import('$lib/server/auth');
		await createUser('b'.repeat(2000));
		const { res, cookies } = call({ username: 'b'.repeat(2000) });
		const r = await res;
		expect(r.status).toBe(400);
		expect(cookies.set).not.toHaveBeenCalled();
	});

	it('logs in a normal name', async () => {
		currentDb = await createTestDb();
		const { res, cookies } = call({ username: 'giagia' });
		expect((await res).status).toBe(200);
		expect(cookies.set).toHaveBeenCalledOnce();
	});
});
