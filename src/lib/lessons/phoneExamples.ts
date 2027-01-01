import type { LessonSurface, PhonePlatform, TouchAction } from './phoneLearning';
import { localize } from '$lib/i18n/ui';

// A short check for understanding. It never writes a lesson result.
// Use the related phone task as a bridge to something the reader can do now.
export function phoneExample(
	lesson: LessonSurface & { lessonKey: string },
	platform: PhonePlatform
) {
	const { moduleId: id, lessonKey: key } = lesson;
	const t = localize;
	const example = (
		idea: string,
		question: string,
		right: string,
		other: string,
		clue: string,
		related: TouchAction = 'send-viber'
	) => ({ idea, question, right, other, clue, related });
	const typing = t(
		'Στο κινητό, το πληκτρολόγιο εμφανίζεται όταν αγγίζετε το σημείο όπου θέλετε να γράψετε.',
		'On a phone, the keyboard appears when you tap a text field.'
	);
	if (key === 'language-switch' || (id === 'module2' && key === 'guide')) {
		return example(
			platform === 'iphone'
				? t(
						'Η ένδειξη ΕΛ στον υπολογιστή σημαίνει ελληνικά. Στο iPhone, αν έχετε δύο γλώσσες, πατήστε την υδρόγειο στο πληκτρολόγιο και επιλέξτε ελληνικά.',
						'EL on a computer means Greek. With two languages on an iPhone, use the globe on the keyboard to choose Greek.'
					)
				: t(
						'Η ένδειξη ΕΛ σημαίνει ελληνικά. Στο κινητό με πληκτρολόγιο Google, κρατήστε πατημένο το κενό για να διαλέξετε ανάμεσα στις γλώσσες που έχετε προσθέσει.',
						'EL means Greek. On a phone using Gboard, hold the space bar to choose an installed language.'
					),
			t(
				'Θέλετε να γράψετε «Καλημέρα». Ποια γλώσσα χρειάζεστε;',
				'Which language do you need to type “Καλημέρα”?'
			),
			t('ΕΛ · Ελληνικά', 'EL · Greek'),
			t('EN · Αγγλικά', 'EN · English'),
			t(
				'Με EN εμφανίζονται λατινικά γράμματα. Επιλέξτε ΕΛ για ελληνικά.',
				'EN gives Latin letters. Choose EL for Greek.'
			)
		);
	}
	if (key.includes('paste') || key.includes('copy') || key.includes('cut-')) {
		return example(
			t(
				'Η αντιγραφή αφήνει το αρχικό στη θέση του. Η αποκοπή το μετακινεί όταν κάνετε επικόλληση.',
				'Copy keeps the original in place. Cut moves it when you paste.'
			),
			t(
				'Θέλετε το ίδιο κείμενο σε δύο σημεία. Τι διαλέγετε πρώτα;',
				'You want the same text in two places. What do you choose first?'
			),
			t('Αντιγραφή', 'Copy'),
			t('Αποκοπή', 'Cut'),
			t(
				'Η αποκοπή μετακινεί το κείμενο. Δοκιμάστε την επιλογή που κρατά και το αρχικό.',
				'Cut moves the text. Try the option that keeps the original.'
			)
		);
	}
	if (
		key === 'secure-site' ||
		key === 'gov-service-practice' ||
		(key === 'guide' && id === 'module12')
	)
		return example(
			t(
				'Ανοίξτε εσείς το gov.gr για να ψάξετε μια δημόσια υπηρεσία. Ελέγξτε τη διεύθυνση πριν συμπληρώσετε στοιχεία.',
				'Open gov.gr yourself to find a public service. Check the address before entering details.'
			),
			t('Ποια διεύθυνση είναι του gov.gr;', 'Which address belongs to gov.gr?'),
			'www.gov.gr',
			'gov.gr.example.org',
			t(
				'Η διεύθυνση gov.gr.example.org ανήκει στο example.org. Πληκτρολογήστε gov.gr στη γραμμή διευθύνσεων.',
				'The other site belongs to example.org. Type gov.gr into the address bar.'
			),
			'scam-sms'
		);
	if (key === 'bank-transfer')
		return example(
			t(
				'Πριν από τη μεταφορά ελέγξτε τον παραλήπτη και το ποσό. Αν κάτι διαφέρει, μην εγκρίνετε.',
				'Before a transfer check the payee and amount. If anything differs, do not approve.'
			),
			t(
				'Θέλετε να στείλετε 20 € στην Ελένη. Η οθόνη γράφει 200 €. Τι κάνετε;',
				'You want to send €20 to Eleni. The screen says €200. What do you do?'
			),
			t('Σταματώ και ελέγχω το ποσό', 'Stop and check the amount'),
			t('Πατάω επιβεβαίωση', 'Press Confirm'),
			t(
				'Τα 200 € είναι δέκα φορές περισσότερα. Γυρίστε πίσω και διορθώστε το ποσό.',
				'€200 is ten times the amount you wanted. Go back and correct it.'
			),
			'scam-sms'
		);
	if (
		key === 'open-application' ||
		key === 'start-menu' ||
		key === 'open-word' ||
		key === 'open-excel'
	)
		return example(
			t(
				'Στα Windows, η «Έναρξη» ανοίγει τη λίστα των εφαρμογών. Μπορείτε να γράψετε το όνομα μιας εφαρμογής για να τη βρείτε.',
				'In Windows, Start lists your apps. Type an app name to find it.'
			),
			t(
				'Πού ψάχνετε μια εφαρμογή που έχετε ήδη;',
				'Where can you find an app you have already installed?'
			),
			t('Στην Έναρξη', 'In Start'),
			t('Στον κάδο', 'In the Recycle Bin'),
			t(
				'Στον κάδο πηγαίνουν όσα διαγράφετε. Το κουμπί με το σήμα των Windows ανοίγει την Έναρξη.',
				'Deleted items go to the Recycle Bin. The Windows logo button opens Start.'
			),
			'install-app'
		);
	switch (id) {
		case 'module1':
			if (key === 'scroll-adventure')
				return example(
					t(
						'Με τη ροδέλα βλέπετε τη συνέχεια μιας σελίδας. Στο κινητό σύρετε το δάχτυλο προς τα πάνω για να δείτε το κείμενο πιο κάτω.',
						'The mouse wheel scrolls through a page. On a phone swipe up to see the text below.'
					),
					t(
						'Η συνταγή συνεχίζεται πιο κάτω. Προς τα πού σύρετε το δάχτυλο;',
						'The recipe continues further down. Which way do you swipe?'
					),
					t('Προς τα πάνω', 'Up'),
					t('Προς τα δεξιά', 'Right'),
					t(
						'Φανταστείτε ότι σπρώχνετε το χαρτί προς τα πάνω για να διαβάσετε τη συνέχεια.',
						'Imagine sliding the paper up to read further down.'
					),
					'font-size'
				);
			if (key === 'click-mole' || key === 'precision-flies' || key === 'mixed-clicks')
				return example(
					t(
						'Για ένα απλό κλικ δείξτε πρώτα το κουμπί. Πατήστε και αφήστε το αριστερό κουμπί του ποντικιού μία φορά.',
						'For a single click, point first. Press and release the left mouse button once.'
					),
					t(
						'Ποια κίνηση μοιάζει με ένα σύντομο άγγιγμα στο κινητό;',
						'Which action is closest to a single tap on your phone?'
					),
					t('Ένα κλικ', 'A single click'),
					t('Σύρσιμο', 'Dragging'),
					t(
						'Με το σύρσιμο μετακινείτε κάτι. Εδώ αρκεί ένα πάτημα και αφήνετε το κουμπί.',
						'Dragging moves things. Here, press and release once.'
					),
					'quick-torch'
				);
			if (key.includes('drag'))
				return example(
					t(
						'Για να μετακινήσετε κάτι, το κρατάτε πατημένο, το σύρετε και μετά το αφήνετε.',
						'To move something, hold it, drag it, then let go.'
					),
					t('Πότε το αφήνετε;', 'When do you let go?'),
					t('Όταν φτάσει στη θέση του', 'At the destination'),
					t('Πριν το μετακινήσω', 'Before moving it'),
					t(
						'Συνεχίστε να το κρατάτε μέχρι να φτάσει εκεί που θέλετε.',
						'Keep holding until it reaches its destination.'
					)
				);
			if (key.includes('double-click'))
				return example(
					t(
						'Ορισμένα εικονίδια στον υπολογιστή ανοίγουν με δύο γρήγορα κλικ στο ίδιο σημείο.',
						'Some desktop icons open with two quick clicks in the same place.'
					),
					t('Ποια κίνηση είναι διπλό κλικ;', 'Which is a double-click?'),
					t('Δύο γρήγορα πατήματα', 'Two quick presses'),
					t('Ένα παρατεταμένο πάτημα', 'One long press'),
					t(
						'Αφήνετε το κουμπί μετά το πρώτο πάτημα και το πατάτε αμέσως ξανά.',
						'Release after the first press and press again immediately.'
					)
				);
			if (key.includes('right-click'))
				return example(
					t(
						'Το δεξί κλικ σε ένα αρχείο ανοίγει τις επιλογές του. Στο κινητό συχνά κρατάτε πατημένο ένα στοιχείο.',
						'Right-clicking a file shows its options. On a phone you often press and hold an item.'
					),
					t('Τι περιμένετε μετά το δεξί κλικ;', 'What should appear after a right-click?'),
					t('Ένα μενού', 'A menu'),
					t('Διαγραφή του αρχείου', 'The file is deleted'),
					t(
						'Θα δείτε πρώτα τις επιλογές και μετά αποφασίζετε.',
						'You see the options and then decide.'
					)
				);
			return example(
				t(
					'Το βελάκι στην οθόνη ακολουθεί το ποντίκι. Το μετακινείτε χωρίς να πατήσετε κουμπί. Στο κινητό αγγίζετε απευθείας την οθόνη.',
					'The pointer follows the mouse without clicking. On a phone you tap the screen directly.'
				),
				t(
					'Θέλετε μόνο να δείξετε ένα εικονίδιο με το βελάκι. Τι κάνετε;',
					'How do you point to an icon without selecting it?'
				),
				t('Μετακινώ το ποντίκι', 'Move the mouse'),
				t('Πατάω δύο φορές', 'Double-click'),
				t(
					'Το διπλό κλικ μπορεί να ανοίξει το αρχείο. Αρκεί να μετακινήσετε το βελάκι.',
					'Double-clicking may open the file. Just move the pointer.'
				),
				'quick-torch'
			);
		case 'module2':
			if (key === 'shortcuts' || key === 'function-keys')
				return example(
					t(
						'Οι συντομεύσεις κάνουν πιο γρήγορα μια δουλειά που συνήθως υπάρχει και σε μενού. Στο κινητό κρατήστε πατημένη μια λέξη για να δείτε επιλογές.',
						'Shortcuts speed up actions also found in menus. On a phone hold a word to see options.'
					),
					t(
						'Δεν θυμάστε τα πλήκτρα για την αντιγραφή. Τι θα ψάξετε στο μενού;',
						'You forgot the keys for copying. What would you look for in the menu?'
					),
					t('Αντιγραφή', 'Copy'),
					t('Διαγραφή', 'Delete'),
					t(
						'Η αντιγραφή κρατά τη λέξη στη θέση της για να τη βάλετε και αλλού.',
						'Copy leaves the word in place so you can also put it elsewhere.'
					)
				);
			if (key === 'basic-typing' || key === 'speed-typing' || key === 'typing-test')
				return example(
					t(
						'Η μικρή γραμμή που αναβοσβήνει δείχνει πού θα μπει το επόμενο γράμμα. Γράψτε με τον ρυθμό σας.',
						'A blinking line shows where the next letter goes. Take your time.'
					),
					t(
						'Πώς χωρίζετε τις λέξεις «Καλή μέρα»;',
						'How do you separate the words “Good morning”?'
					),
					t('Με ένα κενό', 'With a space'),
					t('Με το πλήκτρο διαγραφής', 'With backspace'),
					t(
						'Το μακρύ πλήκτρο αφήνει κενό. Η διαγραφή σβήνει το προηγούμενο γράμμα.',
						'The long key adds a space. Backspace removes the previous letter.'
					)
				);
			if (key === 'accents')
				return example(
					t(
						'Στα περισσότερα ελληνικά πληκτρολόγια κινητού, κρατήστε πατημένο το α και διαλέξτε το ά.',
						'On most Greek phone keyboards, hold α and choose ά.'
					),
					t(
						'Ποιο γράμμα λείπει από τη λέξη «γ_λα»;',
						'Which letter is missing from the Greek word “γ_λα” (milk)?'
					),
					'ά',
					'α',
					t(
						'Το «γάλα» τονίζεται στο πρώτο α. Διαλέξτε το α με τον τόνο.',
						'The first α in γάλα is stressed. Choose the accented α.'
					)
				);
			if (key === 'special-chars')
				return example(
					t(
						'Το σύμβολο @ λέγεται «παπάκι». Αν δεν το βλέπετε στο κινητό, δοκιμάστε το πλήκτρο 123 ή ?123 για τα σύμβολα.',
						'If @ is missing on your phone keyboard, try 123 or ?123 to see symbols.'
					),
					t(
						'Τι μπαίνει στη θέση του κενού στο eleni_example.org;',
						'What replaces the gap in eleni_example.org?'
					),
					'@',
					'#',
					t(
						'Η διεύθυνση είναι eleni@example.org. Μετά το όνομα μπαίνει το @.',
						'The address is eleni@example.org. The @ follows the name.'
					),
					'mail-reply'
				);
			if (['capitals', 'shift-practice'].includes(key))
				return example(
					typing,
					t(
						'Ποιο πλήκτρο στο κινητό δίνει κεφαλαίο γράμμα;',
						'Which phone key gives you a capital letter?'
					),
					t('Το βελάκι προς τα πάνω ↑', 'The up arrow ↑'),
					t('Το κενό', 'The space bar'),
					t(
						'Το κενό χωρίζει δύο λέξεις. Ψάξτε το βελάκι προς τα πάνω.',
						'Space separates two words. Look for the up arrow.'
					)
				);
			return example(
				typing,
				t(
					'Θέλετε να διορθώσετε το τελευταίο γράμμα. Τι πατάτε;',
					'How do you remove the last letter?'
				),
				t('Το πλήκτρο διαγραφής ⌫', 'Backspace ⌫'),
				t('Το κενό', 'Space'),
				t(
					'Το κενό αφήνει απόσταση. Το ⌫ σβήνει το προηγούμενο γράμμα.',
					'Space adds a gap. Backspace removes the previous letter.'
				)
			);
		case 'module3':
		case 'mac':
			if (id === 'mac' && (key === 'close-window' || key === 'quit'))
				return example(
					t(
						'Στο Mac το κόκκινο κουμπί κλείνει το παράθυρο. Η εφαρμογή μπορεί να μείνει ανοιχτή. Με τον «Τερματισμό» κλείνετε την εφαρμογή.',
						'On a Mac, the red button closes a window. The app can stay open. Quit closes the app.'
					),
					t(
						'Θέλετε να κλείσετε εντελώς τις Σημειώσεις. Τι επιλέγετε;',
						'You want to close Notes completely. Which option do you choose?'
					),
					t('Τερματισμός Σημειώσεων', 'Quit Notes'),
					t('Το κόκκινο κουμπί', 'The red button'),
					t(
						'Το κόκκινο κουμπί κλείνει το παράθυρο. Στο μενού «Σημειώσεις» βρείτε τον τερματισμό.',
						'The red button closes the window. Look for Quit in the Notes menu.'
					),
					'force-close'
				);
			if (key === 'open-dock' || key === 'spotlight' || key === 'finder')
				return example(
					t(
						'Το Dock είναι η σειρά με τις εφαρμογές στο Mac. Το Finder δείχνει τα αρχεία. Το Spotlight ψάχνει και εφαρμογές και αρχεία.',
						'The Dock holds apps on Mac. Finder displays files. Spotlight searches for both apps and files.'
					),
					t(
						'Η Αριθμομηχανή λείπει από το Dock. Πού μπορείτε να την αναζητήσετε με το όνομά της;',
						'Calculator is missing from the Dock. Where can you search for it by name?'
					),
					t('Στο Spotlight', 'Spotlight'),
					t('Στον κάδο', 'Trash'),
					t(
						'Στον κάδο πηγαίνουν όσα διαγράφετε. Για αναζήτηση ανοίξτε τον μεγεθυντικό φακό.',
						'Trash holds deleted items. For search open the magnifying glass.'
					),
					'mail-reply'
				);
			if (key === 'text-size' || key === 'pointer-size')
				return example(
					t(
						'Στις ρυθμίσεις προσβασιμότητας του Mac μπορείτε να μεγαλώσετε χωριστά το κείμενο και τον δείκτη του ποντικιού.',
						'In Mac Accessibility settings you can enlarge the text and the mouse pointer separately.'
					),
					t(
						'Τα γράμματα φαίνονται καλά αλλά χάνετε το βελάκι. Τι μεγαλώνετε;',
						'The text is clear but the arrow is hard to spot. What do you enlarge?'
					),
					t('Τον δείκτη', 'The pointer'),
					t('Τα γράμματα', 'The text'),
					t(
						'Το βελάκι λέγεται δείκτης. Μπορείτε να αλλάξετε το μέγεθός του.',
						'The arrow is called the pointer. You can change its size.'
					),
					'font-size'
				);
			if (key === 'quick-settings')
				return example(
					t(
						'Στις γρήγορες ρυθμίσεις, δίπλα στο ρολόι, βρίσκετε το δίκτυο και τον ήχο.',
						'Quick Settings by the clock contains network and volume controls.'
					),
					t(
						'Πού θα ψάξετε για σύνδεση στο διαδίκτυο;',
						'Which control can connect you to the internet?'
					),
					t('Στο Wi-Fi', 'Wi-Fi'),
					t('Στην ένταση ήχου', 'Volume'),
					t(
						'Το ηχείο αλλάζει τον ήχο. Το Wi-Fi δείχνει τα διαθέσιμα δίκτυα.',
						'The speaker controls sound. Wi-Fi shows available networks.'
					),
					'connect-wifi'
				);
			if (key === 'maximize-window' || key === 'close-window')
				return example(
					t(
						'Στα Windows το τετράγωνο μεγαλώνει το παράθυρο για να γεμίσει την οθόνη. Το × το κλείνει.',
						'In Windows the square makes a window fill the screen. The × closes it.'
					),
					t(
						'Θέλετε να διαβάσετε ένα έγγραφο σε όλη την οθόνη. Τι πατάτε;',
						'You want the document window to fill the screen. What do you press?'
					),
					t('Το τετράγωνο □', 'The square □'),
					t('Το ×', 'The ×'),
					t(
						'Με το × θα κλείσετε το έγγραφο. Το τετράγωνο μεγαλώνει το παράθυρο.',
						'The × closes your document. The square maximises the window.'
					),
					'force-close'
				);
			if (key === 'restore-window' || key === 'task-view')
				return example(
					t(
						'Όταν ένα παράθυρο είναι κρυμμένο, η εφαρμογή μπορεί να παραμένει ανοιχτή στη γραμμή εργασιών.',
						'An app may still be open in the taskbar when its window is hidden.'
					),
					t(
						'Κρύψατε το Word και θέλετε να συνεχίσετε. Τι διαλέγετε;',
						'You hid Word and want to carry on. What do you choose?'
					),
					t('Το εικονίδιο του Word', 'The Word icon'),
					t('Επανεκκίνηση υπολογιστή', 'Restart the computer'),
					t(
						'Μπορείτε να επιστρέψετε από τη γραμμή εργασιών χωρίς να χαθεί η δουλειά σας.',
						'The taskbar can bring the window back without losing your work.'
					),
					'force-close'
				);
			return example(
				id === 'mac'
					? t(
							'Στο Mac το κίτρινο κουμπί μικραίνει το παράθυρο στο Dock, τη σειρά εικονιδίων στο κάτω μέρος.',
							'On a Mac the yellow button minimises the window into the Dock, the row of icons at the bottom.'
						)
					: t(
							'Η ελαχιστοποίηση κρύβει το παράθυρο. Η εφαρμογή μένει ανοιχτή και μπορείτε να την επαναφέρετε από τη γραμμή εργασιών.',
							'Minimising hides a window. The app stays open and can be restored from the taskbar.'
						),
				t(
					'Θέλετε να κρύψετε ένα παράθυρο για λίγο. Τι διαλέγετε;',
					'How do you hide a window for a while?'
				),
				t('Ελαχιστοποίηση', 'Minimise'),
				t('Κλείσιμο', 'Close'),
				t(
					'Το κλείσιμο μπορεί να διακόψει την εργασία σας. Με την ελαχιστοποίηση επιστρέφετε αργότερα.',
					'Closing can interrupt your work. Minimise to come back later.'
				),
				'force-close'
			);
		case 'module4':
			if (key === 'delete-files')
				return example(
					t(
						'Στον κάδο ανακύκλωσης των Windows θα βρείτε συνήθως τα αρχεία που διαγράψατε από τον υπολογιστή.',
						'Files deleted from the computer usually go to the Windows Recycle Bin.'
					),
					t(
						'Διαγράψατε κατά λάθος μια φωτογραφία. Τι δοκιμάζετε πρώτα στον κάδο;',
						'You accidentally deleted a photo. What would you try first in the Recycle Bin?'
					),
					t('Επαναφορά της φωτογραφίας', 'Restore the photo'),
					t('Άδειασμα κάδου', 'Empty the bin'),
					t(
						'Αν αδειάσετε τον κάδο, θα δυσκολευτείτε να τη βρείτε. Αναζητήστε την «Επαναφορά».',
						'Emptying the bin makes recovery harder. Look for Restore.'
					),
					'mail-reply'
				);
			if (key === 'drag-drop-files' || key === 'select-files')
				return example(
					t(
						'Όταν επιλέγετε ένα αρχείο, αλλάζει το χρώμα γύρω του. Ελέγξτε το όνομα πριν το μετακινήσετε ή το στείλετε.',
						'Selecting a file highlights it. Check its name before moving or sending it.'
					),
					t(
						'Θέλετε να στείλετε τη φωτογραφία της εκδρομής. Τι ελέγχετε πρώτα;',
						'You want to send the trip photo. What do you check first?'
					),
					t('Ποια φωτογραφία έχω επιλέξει', 'Which photo I selected'),
					t('Πόσα εικονίδια βλέπω', 'How many icons are visible'),
					t(
						'Η ενέργεια θα γίνει στο επιλεγμένο αρχείο. Ελέγξτε τη μικρή εικόνα και το όνομά του.',
						'The action affects the selected file. Check its thumbnail and name.'
					),
					'viber-photo'
				);
			return example(
				t(
					'Ένας φάκελος κρατά μαζί σχετικά αρχεία, όπως ένας φάκελος με λογαριασμούς στο σπίτι.',
					'A folder keeps related files together, like a folder of bills at home.'
				),
				t(
					'Πώς θα ονομάζατε έναν φάκελο με αποδείξεις φαρμακείου;',
					'Which folder name helps you find pharmacy receipts?'
				),
				t('Αποδείξεις φαρμακείου', 'Pharmacy receipts'),
				t('Νέος φάκελος 7', 'New folder 7'),
				t(
					'Και τα δύο ονόματα επιτρέπονται. Ποιο σας θυμίζει τι έχει μέσα;',
					'Both names work. Which one reminds you of the contents?'
				),
				'mail-reply'
			);
		case 'module5':
			if (key === 'new-tab' || key === 'manage-tabs')
				return example(
					t(
						'Κάθε καρτέλα κρατά ανοιχτή μια σελίδα. Με το + ανοίγετε άλλη καρτέλα.',
						'Each tab keeps a page open. Use + for a new tab.'
					),
					t(
						'Διαβάζετε μια συνταγή. Πώς θα δείτε τον καιρό χωρίς να τη χάσετε;',
						'How can you check the weather while keeping a recipe open?'
					),
					t('Νέα καρτέλα (+)', 'New tab (+)'),
					t('Κλείσιμο καρτέλας (×)', 'Close tab (×)'),
					t(
						'Το × κλείνει τη συνταγή. Με το + μένει ανοιχτή.',
						'The × closes the recipe. Use + to keep it open.'
					)
				);
			if (key === 'close-tab')
				return example(
					t(
						'Το × δίπλα στον τίτλο κλείνει μόνο εκείνη την καρτέλα.',
						'The × beside a tab title closes just that tab.'
					),
					t('Πώς κλείνετε μόνο τη σελίδα με τον καιρό;', 'How do you close just the weather page?'),
					t('Με το × της καρτέλας', 'Use the × on its tab'),
					t('Κλείνω όλο το παράθυρο', 'Close the window'),
					t(
						'Το παράθυρο περιέχει όλες τις καρτέλες. Βρείτε το × δίπλα στον καιρό.',
						'The window contains all the tabs. Look for the × by the weather.'
					)
				);
			if (key === 'back-forward')
				return example(
					t(
						'Το βέλος «Πίσω» σας γυρίζει μία σελίδα πίσω στην ίδια καρτέλα.',
						'Back takes you one page back in the same tab.'
					),
					t(
						'Από μια λίστα ανοίξατε ένα άρθρο. Πώς γυρίζετε στη λίστα;',
						'You opened an article from a list. How do you return to the list?'
					),
					t('Πίσω (←)', 'Back (←)'),
					t('Νέα καρτέλα (+)', 'New tab (+)'),
					t(
						'Το + ανοίγει κενή καρτέλα. Δοκιμάστε το βέλος προς τα αριστερά.',
						'The + opens a blank tab. Try the left arrow.'
					)
				);
			if (key === 'bookmarks')
				return example(
					t(
						'Με το αστέρι αποθηκεύετε τη διεύθυνση μιας σελίδας στους σελιδοδείκτες, που λέγονται και αγαπημένα.',
						'The star saves a page address to bookmarks, also called favourites.'
					),
					t(
						'Πού θα βρείτε τη σελίδα που διαλέξατε με το αστέρι;',
						'Where can you find a page saved with the star?'
					),
					t('Σελιδοδείκτες', 'Bookmarks'),
					t('Λήψεις', 'Downloads'),
					t(
						'Οι λήψεις είναι αρχεία. Το αστέρι κρατά τη διεύθυνση της σελίδας.',
						'Downloads are files. The star keeps a link to the page.'
					),
					'mail-reply'
				);
			if (key === 'browser-history')
				return example(
					t(
						'Το ιστορικό κρατά τις σελίδες που επισκεφθήκατε σε κανονική περιήγηση, εκτός αν το διαγράψετε.',
						'History lists pages you visited in regular browsing unless you clear it.'
					),
					t(
						'Χθες διαβάσατε μια συνταγή και δεν την αποθηκεύσατε. Πού θα ψάξετε;',
						'Where can you look for a recipe you read yesterday but did not save?'
					),
					t('Ιστορικό', 'History'),
					t('Σελιδοδείκτες', 'Bookmarks'),
					t(
						'Στους σελιδοδείκτες βάζετε εσείς σελίδες. Στο ιστορικό ψάξτε στη χθεσινή ημέρα.',
						'You add bookmarks yourself. Look under yesterday in History.'
					)
				);
			if (key === 'download-file')
				return example(
					t(
						'Με τη «Λήψη» αποθηκεύετε ένα αντίγραφο του αρχείου στη συσκευή σας.',
						'Download saves a copy of a file on your device.'
					),
					t(
						'Κατεβάσατε τον λογαριασμό νερού. Σε ποιον φάκελο θα ψάξετε πρώτα;',
						'You downloaded a water bill. Which folder would you check first?'
					),
					t('Λήψεις', 'Downloads'),
					t('Κάδος', 'Trash'),
					t(
						'Στον κάδο πηγαίνουν όσα διαγράφετε. Τα αρχεία που κατεβάζετε μπαίνουν συνήθως στις Λήψεις.',
						'Deleted files go to Trash. Downloaded files usually go to Downloads.'
					),
					'mail-reply'
				);
			if (key === 'zoom-page')
				return example(
					t(
						'Η μεγέθυνση κάνει πιο μεγάλα τα γράμματα και τις εικόνες μιας σελίδας.',
						'Zoom increases the size of text and pictures on a page.'
					),
					t(
						'Τα γράμματα είναι μικρά στο 100%. Τι δοκιμάζετε;',
						'The text is small at 100%. What would you try?'
					),
					'125%',
					'75%',
					t(
						'Το 75% μικραίνει τη σελίδα. Διαλέξτε τιμή πάνω από το 100%.',
						'75% shrinks the page. Pick a value above 100%.'
					),
					'font-size'
				);
			if (key === 'find-on-page')
				return example(
					t(
						'Η «Εύρεση στη σελίδα» δείχνει πού βρίσκεται μια λέξη στο κείμενο που διαβάζετε.',
						'Find on page highlights a word on the current page.'
					),
					t(
						'Ψάχνετε τη λέξη «Κυριακή» σε ένα μεγάλο πρόγραμμα. Τι ανοίγετε;',
						'Where can you look for “Sunday” in a long timetable?'
					),
					t('Εύρεση στη σελίδα', 'Find on page'),
					t('Ιστορικό', 'History'),
					t(
						'Το ιστορικό δείχνει άλλες σελίδες. Θέλετε να ψάξετε μέσα στο πρόγραμμα.',
						'History lists other pages. You want to search inside this timetable.'
					),
					'font-size'
				);
			if (key === 'search-google' || key === 'search-specific')
				return example(
					t(
						'Οι λέξεις που γράφετε στην αναζήτηση βοηθούν να βρείτε πιο συγκεκριμένα αποτελέσματα.',
						'Specific search words help narrow down the results.'
					),
					t(
						'Θέλετε να μάθετε αν θα βρέξει αύριο στη Θεσσαλονίκη. Τι γράφετε;',
						'Which search will help you find out if it will rain tomorrow in Thessaloniki?'
					),
					t('καιρός Θεσσαλονίκη αύριο', 'weather Thessaloniki tomorrow'),
					t('καιρός', 'weather'),
					t(
						'Προσθέστε την πόλη και τη μέρα για να βρείτε τη σωστή πρόγνωση.',
						'Add the city and day for the forecast you need.'
					),
					'assistant-alarm'
				);
			return example(
				t(
					'Η γραμμή διευθύνσεων δείχνει σε ποια ιστοσελίδα βρίσκεστε. Το λουκέτο μόνο του δεν εγγυάται ότι είναι η σωστή.',
					'The address bar shows which website you are on. A padlock alone does not tell you if it is the right one.'
				),
				t('Ποια διεύθυνση ανήκει στο gov.gr;', 'Which address belongs to gov.gr?'),
				'www.gov.gr',
				'gov.gr.example.com',
				t(
					'Το gov.gr.example.com ανήκει στο example.com. Ελέγχετε πάντα το τέλος της διεύθυνσης πριν από την πρώτη κάθετο.',
					'The longer name belongs to example.com. Check the end of the host before the first slash.'
				),
				'scam-sms'
			);
		case 'module6':
			if (key === 'forward-email')
				return example(
					t(
						'Η «Προώθηση» στέλνει ένα αντίγραφο του μηνύματος σε άλλον άνθρωπο. Ελέγξτε πρώτα τι περιέχει.',
						'Forward sends a copy of a message to another person. Check its contents first.'
					),
					t(
						'Η Ελένη σάς έστειλε το πρόγραμμα. Θέλετε να το δει και ο Γιάννης.',
						'Eleni sent you the schedule. You want Giannis to see it too.'
					),
					t('Προώθηση', 'Forward'),
					t('Απάντηση', 'Reply'),
					t(
						'Η απάντηση θα πάει στην Ελένη. Με την προώθηση μπορείτε να βάλετε τη διεύθυνση του Γιάννη.',
						'Reply goes to Eleni. Forward lets you enter the address for Giannis.'
					),
					'mail-reply'
				);
			if (key === 'email-attachments')
				return example(
					t(
						'Το συνημμένο είναι ένα αρχείο που ταξιδεύει μαζί με το μήνυμα, όπως μια φωτογραφία ή ένα έγγραφο.',
						'An attachment is a file, such as a photo or document, sent with a message.'
					),
					t(
						'Θέλετε να προσθέσετε μια φωτογραφία στο email. Τι πατάτε;',
						'What do you use to add a photo to an email?'
					),
					t('Τον συνδετήρα', 'The paperclip'),
					t('Τον κάδο', 'The bin'),
					t(
						'Ο κάδος διαγράφει. Με τον συνδετήρα διαλέγετε αρχείο πριν στείλετε το μήνυμα.',
						'The bin deletes. Use the paperclip to choose a file before sending.'
					),
					'viber-photo'
				);
			if (key === 'delete-email')
				return example(
					t(
						'Όταν διαγράφετε ένα email, συνήθως μένει για λίγες ημέρες στον κάδο.',
						'Deleted mail usually stays in Trash for a while.'
					),
					t(
						'Μόλις διαγράψατε κατά λάθος την πρόσκληση. Πού θα ψάξετε;',
						'You just deleted an invitation by mistake. Where can you look?'
					),
					t('Στον κάδο', 'Trash'),
					t('Στα απεσταλμένα', 'Sent'),
					t(
						'Στα απεσταλμένα βρίσκετε όσα στείλατε εσείς. Ανοίξτε τον κάδο για τα διαγραμμένα.',
						'Sent holds mail you sent. Look in Trash for deleted mail.'
					),
					'mail-reply'
				);
			if (key === 'compose-email')
				return example(
					t(
						'Στο «Προς» γράφετε τη διεύθυνση του παραλήπτη. Το «Θέμα» είναι ο τίτλος του μηνύματος.',
						'To is for the address of the recipient. Subject is the title of your message.'
					),
					t('Πού γράφετε το eleni@example.org;', 'Where do you type eleni@example.org?'),
					t('Προς', 'To'),
					t('Θέμα', 'Subject'),
					t(
						'Το θέμα μπορεί να είναι «Εκδρομή». Βάλτε τη διεύθυνση στο «Προς».',
						'The subject might be “Trip”. Put the address in To.'
					),
					'mail-reply'
				);
			if (key === 'open-email' || key === 'read-email')
				return example(
					t(
						'Στα εισερχόμενα βλέπετε τα email που έχετε λάβει. Με ένα πάτημα διαβάζετε το μήνυμα.',
						'Your Inbox lists the emails you received. Tap a message to read it.'
					),
					t(
						'Η Ελένη μόλις έστειλε την πρόσκληση. Πού θα τη βρείτε;',
						'Eleni just sent an invitation. Where would you look?'
					),
					t('Στα εισερχόμενα', 'Inbox'),
					t('Στα πρόχειρα', 'Drafts'),
					t(
						'Στα πρόχειρα έχετε όσα γράφετε εσείς και δεν έχετε στείλει ακόμα.',
						'Drafts are your own unfinished messages.'
					),
					'mail-reply'
				);
			return example(
				t(
					'Η «Απάντηση» γράφει αυτόματα τον αποστολέα στο πεδίο «Προς». Με την «Προώθηση» επιλέγετε άλλον παραλήπτη.',
					'Reply fills in the sender. Forward lets you choose another recipient.'
				),
				t(
					'Η Ελένη σάς έγραψε για την εκδρομή. Θέλετε να της πείτε ότι θα πάτε.',
					'Eleni asked about the trip. You want to tell her you will go.'
				),
				t('Απάντηση', 'Reply'),
				t('Προώθηση', 'Forward'),
				t(
					'Η προώθηση στέλνει το μήνυμα σε άλλον. Διαλέξτε «Απάντηση» για την Ελένη.',
					'Forward sends a copy to someone else. Choose Reply for Eleni.'
				),
				'mail-reply'
			);
		case 'word':
			if (key === 'center-title')
				return example(
					t(
						'Η στοίχιση ορίζει πού θα σταθεί το κείμενο ανάμεσα στα περιθώρια της σελίδας.',
						'Alignment places text between the page margins.'
					),
					t(
						'Θέλετε τον τίτλο στη μέση. Ποια στοίχιση διαλέγετε;',
						'Which alignment places a title in the middle?'
					),
					t('Στο κέντρο', 'Centre'),
					t('Αριστερά', 'Left'),
					t(
						'Στα αριστερά ο τίτλος ξεκινά από το περιθώριο. Επιλέξτε το κέντρο.',
						'Left alignment starts at the margin. Choose Centre.'
					),
					'font-size'
				);
			if (key === 'font-size')
				return example(
					t(
						'Το μέγεθος γραμμάτων στο Word είναι αριθμός. Όσο μεγαλώνει, τόσο μεγαλύτερα φαίνονται τα γράμματα.',
						'In Word the font size is a number. A larger number makes the letters bigger.'
					),
					t(
						'Ο τίτλος έχει μέγεθος 12. Ποιο μέγεθος τον μεγαλώνει;',
						'The title is size 12. Which size makes it bigger?'
					),
					'18',
					'10',
					t(
						'Το 10 είναι μικρότερο από το 12. Επιλέξτε τον μεγαλύτερο αριθμό.',
						'10 is smaller than 12. Choose the larger number.'
					),
					'font-size'
				);
			if (key === 'italic-date')
				return example(
					t(
						'Τα πλάγια γράμματα γέρνουν προς τα δεξιά. Στο Word το κουμπί για τα πλάγια έχει συνήθως το γράμμα I.',
						'Italic letters lean to the right. In Word the usual button for italics is I.'
					),
					t(
						'Θέλετε πλάγια γράμματα στην ημερομηνία. Αφού την επιλέξετε, τι πατάτε;',
						'After selecting the date, which button makes it italic?'
					),
					t('I · Πλάγια', 'I · Italic'),
					t('B · Έντονα', 'B · Bold'),
					t(
						'Το B κάνει τα γράμματα πιο παχιά. Δοκιμάστε το I.',
						'B makes the letters thicker. Try I.'
					)
				);
			if (key === 'underline-name')
				return example(
					t(
						'Στο Word το B δίνει έντονα γράμματα, το I πλάγια και το U βάζει γραμμή από κάτω.',
						'In Word B means bold, I means italic and U underlines the text.'
					),
					t(
						'Πώς βάζετε γραμμή κάτω από ένα επιλεγμένο όνομα;',
						'How do you add a line below a selected name?'
					),
					t('U · Υπογράμμιση', 'U · Underline'),
					t('I · Πλάγια', 'I · Italic'),
					t(
						'Το I γέρνει τα γράμματα. Το U έχει μια γραμμή από κάτω.',
						'I slants the letters. U has a line underneath.'
					),
					'mail-reply'
				);
			if (key === 'save-document')
				return example(
					t(
						'Η «Αποθήκευση» κρατά το έγγραφο για να το βρείτε ξανά. Θυμηθείτε το όνομα και τον φάκελο.',
						'Save keeps a document for later. Remember its name and folder.'
					),
					t(
						'Γράψατε μια αίτηση. Πώς θα τη βρείτε ξανά αύριο;',
						'How can you return to your letter tomorrow?'
					),
					t('Την αποθηκεύω με όνομα', 'Save it with a name'),
					t('Διαγράφω το κείμενο', 'Delete the text'),
					t(
						'Η διαγραφή αφαιρεί το κείμενο. Δώστε στην αίτηση όνομα όταν την αποθηκεύετε.',
						'Deleting removes the text. Give the letter a name when saving.'
					),
					'mail-reply'
				);
			if (key === 'bullet-list')
				return example(
					t(
						'Οι κουκκίδες χωρίζουν τα στοιχεία μιας λίστας για να διαβάζονται εύκολα.',
						'Bullets separate items in a list for easier reading.'
					),
					t(
						'Πώς θα βλέπατε πιο εύκολα τι λείπει από τα ψώνια;',
						'Which makes a shopping list easier to check?'
					),
					t('Κάθε προϊόν σε δική του γραμμή', 'One item per line'),
					t('Όλα τα προϊόντα σε μια λέξη', 'All items in one word'),
					t(
						'Γράψτε ένα προϊόν σε κάθε γραμμή και βάλτε μια κουκκίδα μπροστά.',
						'Put an item on each line and add a bullet.'
					)
				);
			return example(
				t(
					'Όταν επιλέγετε μια λέξη στο Word, μπορείτε να αλλάξετε την εμφάνισή της χωρίς να την ξαναγράψετε.',
					'Selecting a word in Word lets you change its appearance without typing it again.'
				),
				t(
					'Θέλετε μόνο ο τίτλος να φαίνεται πιο έντονος. Τι επιλέγετε πρώτα;',
					'You want just the title in bold. What do you select first?'
				),
				t('Μόνο τον τίτλο', 'Just the title'),
				t('Όλο το κείμενο', 'All the text'),
				t(
					'Η αλλαγή θα γίνει σε ό,τι επιλέξετε. Διαλέξτε μόνο τον τίτλο.',
					'The change applies to the selection. Select only the title.'
				)
			);
		case 'module7': {
			const amounts = t(
				'Στο Excel έχετε δύο έξοδα. Στη μία σειρά γράψατε 10 € και στην άλλη 20 €.',
				'In Excel you entered two expenses, €10 in one row and €20 in the other.'
			);
			switch (key) {
				case 'sum-formula':
					return example(
						amounts,
						t(
							'Το SUM προσθέτει τα έξοδα. Πόσα ξοδέψατε συνολικά;',
							'SUM adds the expenses. How much did you spend altogether?'
						),
						'30 €',
						'15 €',
						t(
							'Προσθέστε τα δύο ποσά. 10 € και 20 € κάνουν 30 €.',
							'Add the two amounts. €10 plus €20 is €30.'
						)
					);
				case 'average-formula':
					return example(
						amounts,
						t(
							'Το AVERAGE βρίσκει τον μέσο όρο. Πόσο είναι το μισό του συνόλου;',
							'AVERAGE gives the mean. For two expenses, what is half the total?'
						),
						'15 €',
						'30 €',
						t(
							'Το σύνολο είναι 30 €. Για δύο έξοδα, διαιρέστε το με το 2.',
							'The total is €30. Divide by two for the two expenses.'
						)
					);
				case 'min-formula':
					return example(
						amounts,
						t(
							'Το MIN βρίσκει το μικρότερο ποσό. Ποιο θα δείξει;',
							'MIN finds the smallest amount. Which will it show?'
						),
						'10 €',
						'20 €',
						t(
							'Τα 20 € είναι το μεγαλύτερο έξοδο. Το MIN διαλέγει το μικρότερο.',
							'€20 is the larger expense. MIN picks the smaller one.'
						)
					);
				case 'max-formula':
					return example(
						amounts,
						t(
							'Το MAX βρίσκει το μεγαλύτερο ποσό. Ποιο θα δείξει;',
							'MAX finds the largest amount. Which will it show?'
						),
						'20 €',
						'10 €',
						t(
							'Τα 10 € είναι το μικρότερο έξοδο. Το MAX διαλέγει το μεγαλύτερο.',
							'€10 is the smaller expense. MAX picks the larger one.'
						)
					);
			}
			return example(
				t(
					'Στο Excel κάθε κελί έχει μια διεύθυνση. Το γράμμα δείχνει τη στήλη και ο αριθμός τη σειρά.',
					'Each Excel cell has an address. The letter gives the column and the number gives the row.'
				),
				t(
					'Ποιο κελί βρίσκεται στη στήλη Β και στη σειρά 2;',
					'Which cell is in column B and row 2?'
				),
				'B2',
				'A2',
				t(
					'Το A2 είναι στην πρώτη στήλη. Στη δεύτερη το γράμμα είναι B.',
					'A2 is in the first column. The second column is B.'
				)
			);
		}
		case 'module9':
			if (key === 'connect-wifi')
				return example(
					t(
						'Το Wi-Fi συνδέει τη συσκευή σας σε ένα ασύρματο δίκτυο. Διαλέξτε το ακριβές όνομα του δικού σας δικτύου.',
						'Wi-Fi connects your device to a wireless network. Check the exact name of your own network.'
					),
					t('Πού θα βρείτε το δίκτυο του σπιτιού σας;', 'Where can you find your home network?'),
					'Wi-Fi',
					'Bluetooth',
					t(
						'Το Bluetooth συνδέει κοντινές συσκευές, όπως ακουστικά. Για το δίκτυο κοιτάξτε στο Wi-Fi.',
						'Bluetooth pairs nearby devices such as headphones. Look under Wi-Fi for networks.'
					),
					'connect-wifi'
				);
			if (key === 'bluetooth-connect')
				return example(
					t(
						'Το Bluetooth συνδέει κοντινές συσκευές χωρίς καλώδιο. Για την πρώτη σύνδεση βάλτε τα ακουστικά σε λειτουργία σύζευξης.',
						'Bluetooth connects nearby devices without a cable. For the first connection put the headphones in pairing mode.'
					),
					t(
						'Πού θα αναζητήσετε τα ασύρματα ακουστικά;',
						'Where do you look for Bluetooth headphones?'
					),
					'Bluetooth',
					'Wi-Fi',
					t(
						'Στο Wi-Fi εμφανίζονται δίκτυα. Τα ακουστικά θα εμφανιστούν στις συσκευές Bluetooth.',
						'Wi-Fi lists networks. Look in the Bluetooth device list for the headphones.'
					),
					'connect-wifi'
				);
			if (key === 'install-app' || key === 'download-browser' || key === 'install-browser')
				return example(
					t(
						'Για να βάλετε μια εφαρμογή, ελέγξτε την πηγή και το όνομα του δημιουργού της.',
						'Before installing an app, check the source and the name of its publisher.'
					),
					t(
						'Πού θα αναζητήσετε την εφαρμογή που χρειάζεστε;',
						'Where will you look for an app you need?'
					),
					t('Στο επίσημο κατάστημα εφαρμογών', 'In the official app store'),
					t('Σε διαφήμιση που αναβοσβήνει', 'In a flashing advert'),
					t(
						'Μια διαφήμιση μπορεί να σας πάει σε απομίμηση. Ανοίξτε εσείς το κατάστημα ή την επίσημη σελίδα.',
						'An advert can lead to a copy. Open the official store or publisher website yourself.'
					),
					'install-app'
				);
			if (key === 'update-app')
				return example(
					t(
						'Οι ενημερώσεις διορθώνουν λάθη και κενά ασφαλείας σε μια εφαρμογή που έχετε ήδη.',
						'Updates fix bugs and security issues in an app you have.'
					),
					t(
						'Πώς θα πάρετε την πιο πρόσφατη έκδοση της εφαρμογής;',
						'How do you get the latest version of an installed app?'
					),
					t('Ενημέρωση', 'Update'),
					t('Κατάργηση εγκατάστασης', 'Uninstall'),
					t(
						'Η κατάργηση αφαιρεί την εφαρμογή. Η ενημέρωση φέρνει τη νέα έκδοση.',
						'Uninstall removes the app. Update gets a newer version.'
					),
					'update-app'
				);
			if (key === 'end-task' || key === 'uninstall-app')
				return example(
					t(
						'Ο τερματισμός σταματά μια εφαρμογή. Η κατάργηση εγκατάστασης την αφαιρεί από τη συσκευή.',
						'Ending a task stops an app. Uninstalling removes it from the device.'
					),
					t(
						'Θέλετε να φύγει εντελώς μια εφαρμογή που δεν χρησιμοποιείτε πια. Τι διαλέγετε;',
						'How can you remove an app you no longer use?'
					),
					t('Κατάργηση εγκατάστασης', 'Uninstall'),
					t('Τερματισμός εργασίας', 'End task'),
					t(
						'Με τον τερματισμό η εφαρμογή θα μείνει εγκατεστημένη.',
						'Ending the task leaves the app installed.'
					),
					'force-close'
				);
			if (key === 'sound-settings')
				return example(
					t(
						'Ο ήχος που ακούτε βγαίνει από τα ηχεία ή τα ακουστικά. Το μικρόφωνο μεταφέρει τη φωνή σας.',
						'Speakers or headphones play the sound you hear. The microphone carries your voice.'
					),
					t(
						'Η μουσική ακούγεται πολύ χαμηλά. Τι ανεβάζετε;',
						'Music is very quiet. What do you turn up?'
					),
					t('Την ένταση των ηχείων', 'Speaker volume'),
					t('Την ένταση του μικροφώνου', 'Microphone volume'),
					t(
						'Το μικρόφωνο αλλάζει το πόσο δυνατά σας ακούν οι άλλοι.',
						'Microphone volume changes how loud you sound to other people.'
					),
					'videocall-viber'
				);
			return example(
				t(
					'Στις Ρυθμίσεις μπορείτε να μεγαλώσετε τα γράμματα ή να συνδεθείτε σε ένα δίκτυο. Κάθε αλλαγή έχει τη δική της ενότητα.',
					'Settings contains separate sections for text size and network connections.'
				),
				t('Πού θα ψάχνατε για μεγαλύτερα γράμματα;', 'Where would you look for larger text?'),
				t('Στην οθόνη ή την προσβασιμότητα', 'Display or Accessibility'),
				'Bluetooth',
				t(
					'Το Bluetooth συνδέει συσκευές, όπως ακουστικά. Για τα γράμματα κοιτάξτε την οθόνη.',
					'Bluetooth connects devices such as headphones. Try Display for text.'
				),
				'font-size'
			);
		case 'module11':
			if (key === 'open-viber' || key === 'start-call')
				return example(
					t(
						'Μέσα στη συνομιλία, το ακουστικό ξεκινά κλήση με ήχο και η κάμερα ξεκινά βιντεοκλήση.',
						'In a chat, the handset starts a voice call and the camera starts a video call.'
					),
					t(
						'Θέλετε να βλέπετε την Ελένη όσο μιλάτε. Τι επιλέγετε;',
						'You want to see Eleni while talking. Which button do you choose?'
					),
					t('Την κάμερα', 'The camera'),
					t('Το ακουστικό', 'The handset'),
					t(
						'Το ακουστικό είναι για κλήση με ήχο. Για να δείτε εικόνα επιλέξτε την κάμερα.',
						'The handset makes a voice call. Choose the camera for video.'
					),
					'videocall-viber'
				);
			if (key === 'end-call')
				return example(
					t(
						'Η σίγαση σταματά το μικρόφωνο, αλλά η κλήση συνεχίζεται. Το κόκκινο ακουστικό τερματίζει την κλήση.',
						'Mute silences your microphone while the call continues. The red handset ends the call.'
					),
					t('Τελειώσατε τη συζήτηση. Τι πατάτε;', 'The conversation is over. What do you press?'),
					t('Το κόκκινο ακουστικό', 'The red handset'),
					t('Σίγαση', 'Mute'),
					t(
						'Με τη σίγαση μένετε στην κλήση. Πατήστε το κόκκινο ακουστικό για να φύγετε.',
						'Mute leaves you on the call. Press the red handset to leave.'
					),
					'videocall-viber'
				);
			return example(
				t(
					'Στη βιντεοκλήση η κάμερα ελέγχει την εικόνα και το μικρόφωνο τη φωνή σας.',
					'In a video call the camera controls your picture and the microphone controls your voice.'
				),
				t(
					'Έχει φασαρία δίπλα σας. Τι κλείνετε προσωρινά;',
					'It is noisy nearby. What do you turn off for a moment?'
				),
				t('Το μικρόφωνο', 'The microphone'),
				t('Την κάμερα', 'The camera'),
				t(
					'Η κάμερα στέλνει την εικόνα. Πατήστε το μικρόφωνο για σίγαση.',
					'The camera sends video. Choose the microphone to mute.'
				),
				'videocall-viber'
			);
		case 'module13':
			if (key === 'how-to-ask')
				return example(
					t(
						'Ζητήστε από τον βοηθό μία συγκεκριμένη δουλειά. Πείτε του αν θέλετε λίγα βήματα. Κρατήστε τους κωδικούς σας για εσάς.',
						'Ask the assistant for one clear task. Say if you want short steps. Keep your passwords private.'
					),
					t(
						'Ποια ερώτηση θα σας βοηθήσει να στείλετε email;',
						'Which question will help you send an email?'
					),
					t(
						'Πώς στέλνω email στο Gmail σε τρία βήματα;',
						'How do I send a Gmail message in three steps?'
					),
					t('Πες μου τα πάντα για το ίντερνετ.', 'Tell me everything about the internet.'),
					t(
						'Ονομάστε την εφαρμογή και τη δουλειά που θέλετε να κάνετε.',
						'Name the app and the task you want to do.'
					),
					'assistant-alarm'
				);
			return example(
				t(
					'Ένας βοηθός τεχνητής νοημοσύνης μπορεί να κάνει λάθος ακόμα και όταν απαντά με σιγουριά.',
					'An AI assistant can sound confident and still be wrong.'
				),
				t(
					'Ο βοηθός έγραψε άλλη ώρα για το ραντεβού. Πού την ελέγχετε;',
					'An assistant changed the appointment time. Where do you check it?'
				),
				t('Στην αρχική πρόσκληση', 'In the original invitation'),
				t('Στην απάντηση του βοηθού', 'In the generated reply'),
				t(
					'Η πρόσκληση είναι η αρχική πηγή. Συγκρίνετέ τη με την απάντηση.',
					'Compare the reply with the original invitation.'
				),
				'assistant-alarm'
			);
		default:
			if (key === 'phishing-urgent' || key === 'phishing-bank' || key === 'phishing-login')
				return example(
					t(
						'Ένα μήνυμα που σας βιάζει να πατήσετε σύνδεσμο μπορεί να μιμείται την τράπεζα. Ανοίξτε εσείς την εφαρμογή της.',
						'An urgent message with a link can impersonate a bank. Open your banking app yourself.'
					),
					t(
						'Το μήνυμα λέει «Ο λογαριασμός κλειδώνει σε 5 λεπτά». Πώς ελέγχετε τι συμβαίνει;',
						'The message says “Account locked in 5 minutes”. How do you check?'
					),
					t('Ανοίγω την εφαρμογή της τράπεζας', 'Open my banking app'),
					t('Πατάω τον σύνδεσμο στο μήνυμα', 'Tap the link in the message'),
					t(
						'Ακόμα και το λογότυπο αντιγράφεται. Ελέγξτε από την εφαρμογή που έχετε ήδη.',
						'Even a logo can be copied. Check in the app you already use.'
					),
					'scam-sms'
				);
			if (key === 'phishing-support')
				return example(
					t(
						'Κάποιος άγνωστος μπορεί να πει ότι είναι τεχνικός και να ζητήσει τον έλεγχο της συσκευής σας.',
						'A stranger can pose as a technician and ask for control of your device.'
					),
					t(
						'Σας ζητά να εγκαταστήσετε μια εφαρμογή για να «καθαρίσει» τον υπολογιστή. Τι κάνετε;',
						'They call unexpectedly asking you to install an app to “clean” your computer. What do you do?'
					),
					t('Κλείνω το τηλέφωνο', 'Hang up'),
					t('Δίνω πρόσβαση', 'Give access'),
					t(
						'Με την πρόσβαση μπορεί να δει την οθόνη σας. Καλέστε εσείς τεχνικό που εμπιστεύεστε.',
						'Remote access can reveal your screen. Contact a technician you trust yourself.'
					),
					'scam-sms'
				);
			if (key === 'phishing-lottery')
				return example(
					t(
						'Η υπόσχεση για ένα απρόσμενο βραβείο συχνά κρύβει αίτημα για χρήματα ή στοιχεία κάρτας.',
						'An unexpected prize can be a trick to get money or card details.'
					),
					t(
						'«Κερδίσατε κινητό. Πληρώστε 2 € για τα μεταφορικά». Τι κάνετε;',
						'“You won a phone. Pay €2 for shipping.” What do you do?'
					),
					t('Κλείνω το μήνυμα', 'Close the message'),
					t('Συμπληρώνω την κάρτα μου', 'Enter my card details'),
					t(
						'Μπορεί να πάρουν τα στοιχεία της κάρτας, όσο μικρό κι αν είναι το ποσό.',
						'Even a small payment can expose your card details.'
					),
					'scam-sms'
				);
			if (key === 'safe-attachment')
				return example(
					t(
						'Πριν ανοίξετε ένα αρχείο, ελέγξτε ποιος το έστειλε και αν το περιμένατε.',
						'Before opening an attachment, check who sent it and whether you expected it.'
					),
					t(
						'Ένας γνωστός έστειλε ξαφνικά «τιμολόγιο». Πώς το ελέγχετε;',
						'A friend unexpectedly sends an invoice. How do you check it?'
					),
					t('Τον καλώ στον αριθμό που ήδη έχω', 'Call the number I already have'),
					t('Ανοίγω το αρχείο για να δω', 'Open the file to check'),
					t(
						'Ακόμη και γνωστό όνομα μπορεί να εμφανιστεί σε απάτη. Επιβεβαιώστε πρώτα με ένα τηλεφώνημα.',
						'Even a familiar name can appear in a scam. Confirm by phone first.'
					),
					'mail-reply'
				);

			if (key === 'cookies-practice' || key === 'privacy-settings')
				return example(
					t(
						'Τα απαραίτητα cookies βοηθούν τη σελίδα να λειτουργεί. Τα προαιρετικά μπορεί να χρησιμοποιούνται για διαφημίσεις.',
						'Essential cookies help the site work. Optional ones can be used for advertising.'
					),
					t(
						'Θέλετε μόνο τα απαραίτητα cookies. Τι διαλέγετε;',
						'You want only essential cookies. What do you choose?'
					),
					t('Απόρριψη προαιρετικών', 'Reject optional cookies'),
					t('Αποδοχή όλων', 'Accept all'),
					t(
						'Με την αποδοχή όλων επιτρέπετε και τα προαιρετικά. Ψάξτε την απόρριψη ή τις επιλογές.',
						'Accept all allows optional cookies too. Look for Reject or Manage options.'
					),
					'scam-sms'
				);

			if (
				key === 'bank-login-practice' ||
				key === 'bank-secure-login' ||
				key === 'bank-open-secure'
			)
				return example(
					t(
						'Μπείτε στην τράπεζα από την εφαρμογή της ή από διεύθυνση που έχετε ελέγξει. Το λουκέτο μόνο του δεν αποδεικνύει ποιος έχει τη σελίδα.',
						'Open your bank app or a verified address. A padlock alone does not prove who runs a page.'
					),
					t(
						'Ποιον δρόμο επιλέγετε για να ελέγξετε το υπόλοιπο;',
						'Which route do you use to check your balance?'
					),
					t('Την εφαρμογή της τράπεζας', 'My bank app'),
					t('Έναν σύνδεσμο από SMS', 'A link in a text'),
					t(
						'Ένα SMS μπορεί να σας στείλει σε απομίμηση. Ανοίξτε μόνοι σας την εφαρμογή της τράπεζας.',
						'A text can lead to a copy. Open your banking app yourself.'
					),
					'scam-sms'
				);

			return example(
				t(
					'Οι κωδικοί επιβεβαίωσης είναι προσωπικοί. Κανείς δεν τους χρειάζεται για να σας βοηθήσει στο τηλέφωνο.',
					'Verification codes are private. Nobody needs them to help you over the phone.'
				),
				t(
					'Κάποιος ζητά έναν κωδικό από SMS. Τι κάνετε;',
					'Someone asks for a code you received by text. What do you do?'
				),
				t('Κλείνω και καλώ εγώ τον επίσημο αριθμό', 'Hang up and call the official number'),
				t('Του διαβάζω τον κωδικό', 'Read out the code'),
				t(
					'Με τον κωδικό μπορεί να εγκρίνετε μια συναλλαγή. Κρατήστε τον για εσάς.',
					'A code could approve a transaction. Keep it private.'
				),
				'scam-sms'
			);
	}
}
