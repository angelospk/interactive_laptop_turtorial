import { localize } from './i18n/ui';

const GESTURE = 'Αφήστε το χέρι να ξεκουραστεί στο τραπέζι. Πρώτα αργά, μετά πιο γρήγορα.';
const KEYBOARD = 'Πείτε το πλήκτρο με το όνομά του και αφήστε χρόνο να το βρει.';
const SCREEN = 'Ρωτήστε «τι βλέπεις στην οθόνη;» πριν πείτε πού να πατήσει.';
const MOBILE = 'Το κινητό το κρατάει όποιος μαθαίνει. Εσείς βοηθάτε μόνο με λόγια.';
const SIMULATION = 'Θυμίστε ότι είναι άσκηση: κανένα στοιχείο δεν στέλνεται πουθενά.';
const QUIZ = 'Διαβάστε το μαζί δυνατά και ρωτήστε «τι σου φαίνεται περίεργο;».';
const DEFAULT_ADVICE = 'Κάντε το μαζί μία φορά και μετά αφήστε να το ξανακάνει χωρίς βοήθεια.';

const BY_TYPE: Record<string, string> = {
	click: GESTURE,
	hover: GESTURE,
	'double-click': GESTURE,
	'right-click': GESTURE,
	drag: GESTURE,
	scroll: GESTURE,
	typing: KEYBOARD,
	'keyboard-action': KEYBOARD,
	'desktop-simulation': SCREEN,
	browser: SCREEN,
	'mac-simulation': SCREEN,
	'file-explorer': SCREEN,
	'window-management': SCREEN,
	'mobile-sim': MOBILE,
	'mobile-tap': MOBILE,
	'gov-simulation': SIMULATION,
	'health-simulation': SIMULATION,
	quiz: QUIZ,
	'scam-spotter': QUIZ
};

/** One short coaching line for the helper, chosen by what the lesson trains. */
export function adviceFor(lessonType: string): string {
	return localize(BY_TYPE[lessonType] ?? DEFAULT_ADVICE);
}
