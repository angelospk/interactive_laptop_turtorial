import { parseScript, type Clip } from './script';

// Lazy (non-eager) glob so opening one guide only fetches common.script.md
// plus that guide's own narration script instead of bundling all 21 files.
const loaders = import.meta.glob('/docs/guides/*.script.md', {
	query: '?raw',
	import: 'default'
}) as Record<string, () => Promise<string>>;

const cache = new Map<string, Map<string, Clip>>();
const inflight = new Map<string, Promise<Map<string, Clip>>>();
const fileCache = new Map<string, Promise<Map<string, Clip>>>();

function loadFile(path: string): Promise<Map<string, Clip>> {
	let pending = fileCache.get(path);
	if (pending) return pending;
	const loader = loaders[path];
	if (!loader) return Promise.reject(new Error(`Guide script not found: ${path}`));
	pending = loader().then((markdown) => parseScript(markdown, path));
	// A failed load must not stay cached, so a retry can read the file again.
	pending.catch(() => {
		if (fileCache.get(path) === pending) fileCache.delete(path);
	});
	fileCache.set(path, pending);
	return pending;
}

/** Loads the shared common clips plus the narration script for `guideId`. */
export function loadGuideClips(guideId: string): Promise<Map<string, Clip>> {
	const cached = cache.get(guideId);
	if (cached) return Promise.resolve(cached);

	const pending = inflight.get(guideId);
	if (pending) return pending;

	const promise = (async () => {
		const clips = new Map<string, Clip>();
		const paths = ['/docs/guides/common.script.md'];
		if (guideId && guideId !== 'common') paths.push(`/docs/guides/${guideId}.script.md`);
		for (const file of await Promise.all(paths.map(loadFile))) {
			for (const [id, clip] of file) clips.set(id, clip);
		}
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
