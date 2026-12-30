import type { PageLoad } from './$types';
import { error } from '@sveltejs/kit';
import { subsectionContext } from '$lib/content/subsection';
import { greekManifest, manifestFor } from '$lib/content/theory';
import { localizePracticeLinks } from '$lib/content/practiceLinks';
import { localize } from '$lib/i18n/ui';
import { getLocale } from '$lib/paraglide/runtime';

export const entries = () =>
	greekManifest.courses.flatMap((course) =>
		course.chapters.flatMap((chapter) =>
			chapter.subsections.map((sub) => ({ course: course.id, sub: sub.id }))
		)
	);

export const load: PageLoad = ({ params }) => {
	const locale = getLocale();
	const data = subsectionContext(manifestFor(locale), params.course, params.sub);
	if (data) return { ...data, sub: localizePracticeLinks(data.sub, locale), untranslated: false };

	// Known in Greek only: the layout shows the "not translated" notice instead.
	const greek = subsectionContext(greekManifest, params.course, params.sub);
	if (!greek) throw error(404, localize('Δεν βρέθηκε η υποενότητα', 'Subsection not found'));
	return { ...greek, untranslated: true };
};
