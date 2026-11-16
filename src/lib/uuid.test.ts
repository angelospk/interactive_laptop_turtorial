import { describe, it, expect, vi, afterEach } from 'vitest';
import { uuid } from './uuid';

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// QA 2026-11-15 F1: crypto.randomUUID exists only on https/localhost; on a plain-http school
// LAN the Windows lessons threw «crypto.randomUUID is not a function».
describe('uuid', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('works without crypto.randomUUID (insecure context)', () => {
		const real = globalThis.crypto;
		vi.stubGlobal('crypto', { getRandomValues: (a: Uint8Array) => real.getRandomValues(a) });
		const a = uuid();
		expect(a).toMatch(V4);
		expect(uuid()).not.toBe(a);
	});

	it('uses crypto.randomUUID when it exists', () => {
		expect(uuid()).toMatch(V4);
	});
});
