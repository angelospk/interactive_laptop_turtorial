// Vite expands Object.keys(glob) to filenames only. Static recordings stay
// in the public directory and an absent directory yields an empty list.
const files = new Set(Object.keys(import.meta.glob('/static/audio/guides/*.mp3')));

export function hasGuideAudio(id: string): boolean {
	return files.has(`/static/audio/guides/${id}.mp3`);
}
