import { parseScript, type Clip } from './script';

// Lazy (non-eager) glob so opening one guide only fetches common.script.md
// plus that guide's own narration script instead of bundling all 21 files.
const loaders = import.meta.glob('/docs/guides/*.script.md', {
	query: '?raw',
	import: 'default'
}) as Record<string, () => Promise<string>>;

const cache = new Map<string, Map<string, Clip>>();
const inflight = new Map<string, Promise<Map<string, Clip>>>();

async function loadFile(path: string, target: Map<string, Clip>): Promise<void> {
	const loader = loaders[path];
	if (!loader) throw new Error(`Guide script not found: ${path}`);
	const markdown = await loader();
	for (const [id, clip] of parseScript(markdown, path)) {
		target.set(id, clip);
	}
}

/** Loads the shared common clips plus the narration script for `guideId`. */
export function loadGuideClips(guideId: string): Promise<Map<string, Clip>> {
	const cached = cache.get(guideId);
	if (cached) return Promise.resolve(cached);

	const pending = inflight.get(guideId);
	if (pending) return pending;

	const promise = (async () => {
		const clips = new Map<string, Clip>();
		await Promise.all([
			loadFile('/docs/guides/common.script.md', clips),
			guideId && guideId !== 'common'
				? loadFile(`/docs/guides/${guideId}.script.md`, clips)
				: Promise.resolve()
		]);
		cache.set(guideId, clips);
		inflight.delete(guideId);
		return clips;
	})().catch((err) => {
		inflight.delete(guideId);
		throw err;
	});

	inflight.set(guideId, promise);
	return promise;
}
