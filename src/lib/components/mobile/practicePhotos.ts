import { base } from '$app/paths';
import { localize as t } from '$lib/i18n/ui';

// Fictional, bundled examples. Never read the learner's own albums.
export function practicePhotos() {
	return [
		{ id: 'sea', name: t('Θάλασσα με ιστιοφόρο', 'Sea with a sailboat') },
		{ id: 'mountain', name: t('Βουνό', 'Mountain') },
		{ id: 'olives', name: t('Ελαιώνας', 'Olive grove') },
		{ id: 'night', name: t('Νυχτερινός ουρανός', 'Night sky') },
		{ id: 'poppies', name: t('Χωράφι με παπαρούνες', 'Poppy field') },
		{ id: 'island', name: t('Νησί', 'Island') },
		{ id: 'snow', name: t('Χιόνι', 'Snow') },
		{ id: 'beach', name: t('Αμμουδιά', 'Sandy beach') },
		{ id: 'autumn', name: t('Φθινόπωρο', 'Autumn') }
	].map(({ id, name }) => ({ id, name, src: base + '/practice/' + id + '.webp' }));
}
export type PracticePhoto = ReturnType<typeof practicePhotos>[number];
export function contactPicture(id: string) {
	const sample = {
		eleni: 'poppies',
		giorgos: 'mountain',
		'viber-neighbour': 'olives',
		'viber-walk': 'autumn'
	} as Record<string, string>;
	return sample[id] ? base + '/practice/' + sample[id] + '.webp' : undefined;
}
