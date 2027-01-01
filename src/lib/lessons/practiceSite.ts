/** A padlock alone does not identify a service. Match the entire practice host. */
export function practiceHost(address: string): string | null {
	const text = address.trim();
	if (!text || /[\s\\]/u.test(text)) return null;
	try {
		const url = new URL(text.includes('://') ? text : 'https://' + text);
		if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
		return url.hostname.replace(/^www\./, '');
	} catch {
		return null;
	}
}

export function samePracticeSite(address: string, target: string): boolean {
	const expected = practiceHost(target);
	return !!expected && practiceHost(address) === expected;
}
