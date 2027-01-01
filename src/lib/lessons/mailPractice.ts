import { localize } from '$lib/i18n/ui';

export interface MailPracticeConfig {
	variant: 'android' | 'ios';
	prompt: string;
}

export function practiceInbox() {
	return [
		{
			sender: localize('Πέτρος Νικολάου', 'Petros Nikolaou'),
			address: 'petros@example.test',
			subject: localize('Καφές την Κυριακή;', 'Coffee on Sunday?'),
			body: localize('Θα βρεθούμε για καφέ το πρωί;', 'Shall we meet for coffee in the morning?'),
			time: '11:30'
		},
		{
			sender: localize('Ελένη Παπαδοπούλου', 'Eleni Papadopoulou'),
			address: 'eleni@example.test',
			subject: localize('Φωτογραφίες από την εκδρομή', 'Photos from our trip'),
			body: localize(
				'Πώς σου φάνηκαν οι φωτογραφίες που είδαμε χθες;',
				'Did you like the photos we looked at yesterday?'
			),
			time: '10:15'
		},
		{
			sender: localize('Δημοτική Βιβλιοθήκη', 'Town Library'),
			address: 'library@example.test',
			subject: localize('Νέα βιβλία', 'New books'),
			body: localize(
				'Αυτή την εβδομάδα ήρθαν νέα βιβλία για δανεισμό.',
				'New books are available to borrow this week.'
			),
			time: '09:05'
		}
	];
}
