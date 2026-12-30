import type { PageLoad } from './$types';
import { error } from '@sveltejs/kit';
import type { Manifest } from '$lib/content/manifest';
import manifestJson from '../../../../../content/manifest.json';
import { subsectionContext } from '$lib/content/subsection';
import { localize } from '$lib/i18n/ui';

const manifest = manifestJson as Manifest;

export const entries = () =>
	manifest.courses.flatMap((course) =>
		course.chapters.flatMap((chapter) =>
			chapter.subsections.map((sub) => ({ course: course.id, sub: sub.id }))
		)
	);

export const load: PageLoad = ({ params }) => {
	const data = subsectionContext(manifest, params.course, params.sub);
	if (!data) throw error(404, localize('Δεν βρέθηκε η υποενότητα', 'Subsection not found'));
	return data;
};
