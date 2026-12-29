import { describe, it, expect } from 'vitest';
import { loadGuideClips } from './clipLoader';

describe('guide clip loader', () => {
	it('loads the shared clips and the guide script, caching one map per guide', async () => {
		const first = await loadGuideClips('module5');
		expect(first.get('module5.intro')?.text).toContain('browser');
		expect(first.has('common.intro.how')).toBe(true);
		await expect(loadGuideClips('module5')).resolves.toBe(first);
	});

	it('concurrent loads of the same guide share one result', async () => {
		const [a, b] = await Promise.all([loadGuideClips('module1'), loadGuideClips('module1')]);
		expect(a).toBe(b);
	});

	it('parses a script file once across guides instead of per guide', async () => {
		const module1 = await loadGuideClips('module1');
		const module5 = await loadGuideClips('module5');
		expect(module1.get('common.intro.how')).toBe(module5.get('common.intro.how'));
		expect(module1.get('module1.intro')).not.toBe(module5.get('module5.intro'));
	});
});
