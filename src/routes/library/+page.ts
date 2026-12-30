import type { PageLoad } from './$types';
import type { Manifest } from '$lib/content/manifest';
import manifestJson from '../../../content/manifest.json';

const manifest = manifestJson as Manifest;

export const load: PageLoad = () => ({ manifest });
