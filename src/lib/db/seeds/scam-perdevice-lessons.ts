import type { NewLesson } from '../schema';

/**
 * Per-device scam-spotter scenarios (issue B4).
 *
 * Fresh, realistic Greek phishing SMS (ΕΛΤΑ / ΔΕΗ / τράπεζα / gov.gr-impersonation)
 * reusing the existing `scam-spotter` lessonType and its goal — no new goal.
 *
 * The "per-device" idea: the SAME phishing SMS is shown twice, once as it appears
 * on Android and once on iPhone, via the optional `deviceVariant` field. That field
 * is additive; cards without it fall back to the renderer's default SMS bubble.
 * The DeviceSms.svelte sub-component renders the per-device chrome; ScamSpotterLesson
 * opts in through the small switch described in the INTEGRATION MANIFEST.
 *
 * Additive & immutable: ids are namespaced `scam-pd-*`, the lesson chains after the
 * existing module10 scam-spotter set without mutating any of it.
 */
export const scamPerDeviceLessons: NewLesson[] = [
	{
		id: 'module10-lesson13',
		moduleId: 'module10',
		lessonKey: 'scam-spotter-perdevice',
		titleKey: 'module10_lesson13_title',
		descriptionKey: 'module10_lesson13_desc',
		difficulty: 'intermediate',
		orderIndex: 13,
		lessonType: 'scam-spotter',
		config: {
			instructions:
				'Το ίδιο μήνυμα φαίνεται λίγο διαφορετικά σε Android και σε iPhone. Τα σημάδια της απάτης όμως είναι τα ίδια. Απάτη ή νόμιμο;',
			cards: [
				{
					id: 'scam-pd-elta-android',
					channel: 'sms',
					deviceVariant: 'android',
					from: 'ELTA',
					body: 'ELTA: Το δέμα σας δεν παραδόθηκε γιατί η διεύθυνση είναι ελλιπής. Ενημερώστε τα στοιχεία παράδοσης εδώ για να επαναπρογραμματιστεί: elta-parcel.info/update',
					link: 'elta-parcel.info/update',
					isScam: true,
					redFlags: [
						'Ο σύνδεσμος «elta-parcel.info» δεν είναι η επίσημη ιστοσελίδα elta.gr.',
						'Ζητά να «ενημερώσετε στοιχεία» σε εξωτερική σελίδα — συνήθως για να πάρει προσωπικά δεδομένα και στοιχεία κάρτας.',
						'Δεν αναφέρει αριθμό αποστολής· είναι γενικό μήνυμα που στέλνεται μαζικά.'
					],
					explanation:
						'Ψεύτικο μήνυμα που μιμείται τα ΕΛΤΑ. Έτσι εμφανίζεται σε κινητό Android (Μηνύματα Google): όνομα αποστολέα «ELTA» πάνω αριστερά. Ο σύνδεσμος όμως οδηγεί σε ψεύτικη σελίδα που ζητά στοιχεία.',
					takeaway:
						'Ελέγξτε την αποστολή σας μόνο στην επίσημη σελίδα elta.gr με τον πραγματικό αριθμό αποστολής. Μην πατάτε τον σύνδεσμο του SMS.'
				},
				{
					id: 'scam-pd-elta-ios',
					channel: 'sms',
					deviceVariant: 'ios',
					from: 'ELTA',
					body: 'ELTA: Το δέμα σας δεν παραδόθηκε γιατί η διεύθυνση είναι ελλιπής. Ενημερώστε τα στοιχεία παράδοσης εδώ για να επαναπρογραμματιστεί: elta-parcel.info/update',
					link: 'elta-parcel.info/update',
					isScam: true,
					redFlags: [
						'Το ίδιο μήνυμα, αυτή τη φορά σε iPhone — τα σημάδια της απάτης μένουν τα ίδια.',
						'Ο σύνδεσμος «elta-parcel.info» δεν είναι το επίσημο elta.gr.',
						'Πιέζει να «ενημερώσετε στοιχεία» για να μη χαθεί το δέμα.'
					],
					explanation:
						'Η ίδια απάτη όπως φαίνεται σε iPhone (Μηνύματα iOS): γκρι συννεφάκι αριστερά, όνομα αποστολέα στο κέντρο. Άλλη εμφάνιση, ίδιο κόλπο — μη σας ξεγελά η πιο «καθαρή» όψη.',
					takeaway:
						'Η εμφάνιση ενός μηνύματος δεν το κάνει αληθινό. Κοιτάζετε πάντα ποιος το στέλνει και πού οδηγεί ο σύνδεσμος.'
				},
				{
					id: 'scam-pd-deh-android',
					channel: 'sms',
					deviceVariant: 'android',
					from: 'DEI',
					body: 'ΔΕΗ: Εντοπίστηκε υπερχρέωση στον λογαριασμό σας. Δικαιούστε επιστροφή 34,80€. Καταχωρίστε τον IBAN σας για πίστωση: dei-refund.gr-online.com',
					link: 'dei-refund.gr-online.com',
					isScam: true,
					redFlags: [
						'Η ΔΕΗ δεν ζητά ποτέ IBAN μέσω SMS για επιστροφή χρημάτων.',
						'Η διεύθυνση «gr-online.com» δεν είναι το επίσημο dei.gr.',
						'Δελεαστικό ποσό επιστροφής για να δώσετε στοιχεία χωρίς δεύτερη σκέψη.'
					],
					explanation:
						'Γνωστή παραλλαγή της απάτης «επιστροφής χρημάτων». Όποια επιστροφή προκύπτει, γίνεται μέσα από τον επίσημο λογαριασμό ή την εφαρμογή σας, ποτέ με IBAN σε άγνωστο σύνδεσμο.',
					takeaway:
						'Κανένας οργανισμός δεν ζητά IBAN με SMS. Ελέγξτε μόνοι σας στην επίσημη εφαρμογή ή τη σελίδα της ΔΕΗ.'
				},
				{
					id: 'scam-pd-bank-freeze',
					channel: 'sms',
					from: 'Eurobank',
					body: 'Eurobank: Ο λογαριασμός σας θα ανασταλεί λόγω μη ολοκληρωμένης ταυτοποίησης. Ολοκληρώστε την ταυτοποίηση άμεσα: eurobank-verify.secure-id.com',
					link: 'eurobank-verify.secure-id.com',
					isScam: true,
					redFlags: [
						'Απειλή «αναστολής λογαριασμού» για να δράσετε βιαστικά.',
						'Η διεύθυνση «secure-id.com» δεν είναι το επίσημο eurobank.gr.',
						'Η τράπεζα δεν κάνει ταυτοποίηση μέσω συνδέσμου σε SMS.'
					],
					explanation:
						'Ψεύτικο μήνυμα που υποδύεται τράπεζα. Η σελίδα μιμείται το e-banking και προσπαθεί να πάρει κωδικούς και τον κωδικό μίας χρήσης (OTP). Καμία τράπεζα δεν ζητά ταυτοποίηση με σύνδεσμο σε μήνυμα.',
					takeaway:
						'Μην πατάτε συνδέσμους «τράπεζας» από SMS. Ανοίξτε μόνοι σας την επίσημη εφαρμογή ή καλέστε το τηλέφωνο που γράφει η κάρτα σας.'
				},
				{
					id: 'scam-pd-govgr-impersonation',
					channel: 'sms',
					from: 'gov.gr',
					body: 'gov.gr: Εκκρεμεί επαλήθευση των στοιχείων σας για το επίδομα. Συνδεθείτε με τους κωδικούς Taxisnet εντός 24 ωρών, αλλιώς η αίτηση ακυρώνεται: gov-gr.services-login.com',
					link: 'gov-gr.services-login.com',
					isScam: true,
					redFlags: [
						'Το όνομα «gov.gr» στον αποστολέα μπορεί να πλαστογραφηθεί εύκολα και δεν αποδεικνύει τίποτα.',
						'Η διεύθυνση «services-login.com» δεν είναι το επίσημο gov.gr.',
						'Ζητά κωδικούς Taxisnet μέσα από σύνδεσμο, με πίεση «24 ωρών».'
					],
					explanation:
						'Πλαστοπροσωπία του gov.gr. Η σελίδα προσπαθεί να πάρει τους κωδικούς Taxisnet σας. Το επίσημο gov.gr δεν στέλνει σύνδεσμο για να βάλετε κωδικούς — μπαίνετε πάντα μόνοι σας.',
					takeaway:
						'Γράψτε μόνοι σας «gov.gr» στη γραμμή διευθύνσεων. Μη βάζετε ποτέ κωδικούς Taxisnet σε σύνδεσμο που ήρθε με SMS.'
				},
				{
					id: 'scam-pd-efka',
					channel: 'sms',
					from: '+30 697 555 0198',
					body: 'e-ΕΦΚΑ: Έχετε αχρεωστήτως καταβληθέν ποσό προς επιστροφή. Επιβεβαιώστε τα στοιχεία σας για την πίστωση: efka-epistrofi.online',
					link: 'efka-epistrofi.online',
					isScam: true,
					redFlags: [
						'Στέλνεται από απλό κινητό (+30 697…), όχι από επίσημο όνομα υπηρεσίας.',
						'Ο σύνδεσμος «efka-epistrofi.online» είναι άγνωστη διεύθυνση, όχι επίσημη κρατική σελίδα.',
						'Χρησιμοποιεί επίσημους όρους («αχρεωστήτως καταβληθέν») για να φαίνεται αξιόπιστο.'
					],
					explanation:
						'Απάτη που μιμείται τον e-ΕΦΚΑ. Οι δημόσιες υπηρεσίες δεν ζητούν επιβεβαίωση στοιχείων για επιστροφή χρημάτων μέσα από άγνωστο σύνδεσμο σε SMS.',
					takeaway:
						'Ελέγχετε τέτοια θέματα μόνο μέσα από το gov.gr ή τον επίσημο e-ΕΦΚΑ. Αγνοήστε το μήνυμα.'
				},
				{
					id: 'scam-pd-otp-legit',
					channel: 'sms',
					deviceVariant: 'ios',
					from: 'Eurobank',
					body: 'Ο κωδικός επιβεβαίωσης (OTP) για την αγορά σας είναι 736412. Ισχύει για 3 λεπτά. Μην τον κοινοποιήσετε σε κανέναν.',
					isScam: false,
					redFlags: [
						'Στέλνει κωδικό επιβεβαίωσης (OTP), αλλά δεν σας ζητά να τον προωθήσετε ή να τον πείτε σε κάποιον.',
						'Δεν περιέχει σύνδεσμο ούτε κάποια απειλή.',
						'Σας υπενθυμίζει ξεκάθαρα να μην τον μοιραστείτε με κανέναν.'
					],
					explanation:
						'Γνήσιος κωδικός μίας χρήσης (OTP), όπως φαίνεται σε iPhone. Ο κωδικός είναι μόνο για να τον πληκτρολογήσετε εσείς στη δική σας αγορά. Γίνεται επικίνδυνος μόνο αν κάποιος σας ζητήσει να του τον πείτε.',
					takeaway:
						'Νόμιμο μήνυμα. Μη δίνετε ποτέ αυτόν τον κωδικό σε κάποιον που σας καλεί — μόνο εσείς τον πληκτρολογείτε.'
				},
				{
					id: 'scam-pd-govgr-legit',
					channel: 'sms',
					deviceVariant: 'android',
					from: 'gov.gr',
					body: 'gov.gr: Το αίτημά σας για πιστοποιητικό οικογενειακής κατάστασης ολοκληρώθηκε. Το έγγραφο είναι διαθέσιμο στη θυρίδα σας στο gov.gr.',
					isScam: false,
					redFlags: [
						'Σας ενημερώνει για κάτι που εσείς ζητήσατε και δεν ζητά τίποτα.',
						'Δεν περιέχει ύποπτο σύνδεσμο ούτε αίτημα για κωδικούς/χρήματα.',
						'Δεν υπάρχει επείγον ή απειλή προθεσμίας.'
					],
					explanation:
						'Γνήσια ενημέρωση, εδώ σε Android. Το μήνυμα δεν ζητά καμία ενέργεια με προσωπικά στοιχεία, απλώς σας λέει ότι το έγγραφο είναι στη θυρίδα σας.',
					takeaway:
						'Νόμιμο. Για να δείτε το έγγραφο, ανοίξτε μόνοι σας το gov.gr αντί να απαντήσετε στο SMS.'
				}
			]
		},
		enabled: true,
		requiredLessonId: 'module10-lesson12'
	}
];
