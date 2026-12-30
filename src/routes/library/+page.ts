import type { PageLoad } from './$types';
import { manifestFor } from '$lib/content/theory';
import { getLocale } from '$lib/paraglide/runtime';

export const load: PageLoad = () => ({ manifest: manifestFor(getLocale()) });
