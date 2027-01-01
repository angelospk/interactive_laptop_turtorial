<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import {
		ArrowLeft,
		Mail,
		Search,
		Send,
		Inbox,
		Trash2,
		AlertTriangle,
		Paperclip,
		Pencil,
		Download,
		FileText,
		X,
		Reply,
		Forward
	} from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { fly } from 'svelte/transition';
	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	import { localize } from '$lib/i18n/ui';

	let {
		active = true,
		config = {},
		emails = [],
		onAction
	} = $props<{
		active?: boolean;
		emails?: Email[];
		config?: {
			goal?: string;
			targetRecipient?: string;
			targetEmailId?: string;
			guideTarget?: string | null;
		};
		onAction: (action: string, data?: Record<string, unknown>) => void;
	}>();
	const feedback = getPracticeFeedback();
	const goal = $derived(active ? config.goal : undefined);

	type Email = {
		id: string;
		sender: string;
		subject: string;
		body: string;
		date: string;
		isRead: boolean;
		isPhishing?: boolean;
		hasAttachment?: boolean;
		attachment?: { name: string; size: string; safe?: boolean };
		folder?: Folder;
		/** Recipient of a message the learner wrote. */
		to?: string;
		files?: { name: string; size: string }[];
	};
	type Folder = 'inbox' | 'sent' | 'trash' | 'drafts';

	const defaultEmails: Email[] = [
		{
			id: '1',
			sender: 'Trapeza Piraeus <security@piraeus-alert.com>',
			subject: localize(
				'ΕΠΕΙΓΟΝ: Ο λογαριασμός σας έχει κλειδωθεί',
				'URGENT: Your account has been locked'
			),
			body: localize(
				'Αγαπητέ πελάτη,\n\nΠαρατηρήσαμε ύποπτη δραστηριότητα στον λογαριασμό σας. Για την ασφάλειά σας, έχουμε περιορίσει προσωρινά την πρόσβαση.\n\nΠαρακαλούμε κάντε κλικ στον παρακάτω σύνδεσμο για να επιβεβαιώσετε τα στοιχεία σας και να ξεκλειδώσετε τον λογαριασμό σας άμεσα:\n\n[ΞΕΚΛΕΙΔΩΜΑ ΛΟΓΑΡΙΑΣΜΟΥ]\n\nΑν δεν το κάνετε εντός 24 ωρών, ο λογαριασμός θα διαγραφεί μόνιμα.\n\nΤμήμα Ασφαλείας',
				'Dear customer,\n\nWe noticed suspicious activity on your account. For your security, we have temporarily limited access.\n\nPlease click the link below to confirm your details and unlock your account immediately:\n\n[UNLOCK ACCOUNT]\n\nIf you do not do this within 24 hours, the account will be permanently deleted.\n\nSecurity Department'
			),
			date: '10:30',
			isRead: false,
			isPhishing: true,
			folder: 'inbox'
		},
		{
			id: '4',
			sender: 'Netflix Support <support@netflix-verify-payment.com>',
			subject: localize('Πρόβλημα με την πληρωμή σας', 'Problem with your payment'),
			body: localize(
				'Γεια σας,\n\nΗ τελευταία πληρωμή για τη συνδρομή σας απέτυχε. Παρακαλούμε ενημερώστε τα στοιχεία της κάρτας σας για να μην διακοπεί η υπηρεσία.\n\nΠατήστε εδώ: ενημέρωση-πληρωμής.com\n\nΕυχαριστούμε,\nNetflix Team',
				'Hello,\n\nThe last payment for your subscription failed. Please update your card details so the service is not interrupted.\n\nClick here: billing-update.com\n\nThank you,\nNetflix Team'
			),
			date: '09:15',
			isRead: false,
			isPhishing: true,
			folder: 'inbox'
		},
		{
			id: '2',
			sender: 'Google <no-reply@accounts.google.com>',
			subject: localize('Ειδοποίηση ασφαλείας', 'Security alert'),
			body: localize(
				'Συνδεθήκατε από νέα συσκευή (Windows PC). Αν ήσασταν εσείς, αγνοήστε αυτό το μήνυμα. Αν όχι, αλλάξτε τον κωδικό σας άμεσα.',
				'You signed in from a new device (Windows PC). If this was you, ignore this message. If not, change your password immediately.'
			),
			date: localize('Χθες', 'Yesterday'),
			isRead: true,
			isPhishing: false,
			folder: 'inbox'
		},
		{
			id: '3',
			sender: 'Maria Papadopoulou <maria.pap@gmail.com>',
			subject: localize('Φωτογραφίες από τις διακοπές', 'Photos from the holidays'),
			body: localize(
				'Γεια σου!\n\nΣου στέλνω τις φωτογραφίες που βγάλαμε στο νησί. Ήταν τέλεια, πρέπει να το ξανακανονίσουμε σύντομα!\n\nΔες το συνημμένο αρχείο.\n\nΦιλιά,\nΜαρία',
				'Hi!\n\nSending you the photos we took on the island. It was perfect, we have to plan it again soon!\n\nSee the attached file.\n\nLove,\nMaria'
			),
			date: localize('Δευτέρα', 'Monday'),
			isRead: true,
			isPhishing: false,
			hasAttachment: true,
			attachment: { name: 'fwtografies.zip', size: localize('2,4 MB', '2.4 MB'), safe: true },
			folder: 'inbox'
		}
	];

	const defaultDrafts: Email[] = [
		{
			id: 'd1',
			sender: localize('Εγώ', 'Me'),
			subject: localize('Αίτηση για άδεια', 'Leave request'),
			body: localize(
				'Αξιότιμε κ. Διευθυντά,\n\nΘα ήθελα να αιτηθώ...',
				'Dear Director,\n\nI would like to request...'
			),
			date: localize('Τρίτη', 'Tuesday'),
			isRead: true,
			folder: 'drafts'
		}
	];

	let emailList = $state<Email[]>([
		...(emails.length > 0 ? emails : defaultEmails).map((email: Email) => ({ ...email })),
		...defaultDrafts
	]);
	let selectedEmailId = $state<string | null>(null);
	let currentView = $state<Folder>('inbox');
	let isComposing = $state(false);
	/** Last action, said next to the list until the next one. */
	let notice = $state('');
	let searchQuery = $state('');

	const FOLDERS: { id: Folder; label: string; icon: typeof Inbox }[] = [
		{ id: 'inbox', label: localize('Εισερχόμενα', 'Inbox'), icon: Inbox },
		{ id: 'drafts', label: localize('Πρόχειρα', 'Drafts'), icon: FileText },
		{ id: 'sent', label: localize('Απεσταλμένα', 'Sent'), icon: Send },
		{ id: 'trash', label: localize('Κάδος', 'Trash'), icon: Trash2 }
	];

	function openFolder(folder: Folder) {
		currentView = folder;
		selectedEmailId = null;
		answer = null;
		searchQuery = '';
	}

	/** The reply or forward box under the open message; null while it is closed. */
	let answer = $state<{ mode: 'reply' | 'forward'; to: string; body: string } | null>(null);

	// The guide can skip «Read» or restart after the learner closes Mail.
	// Reveal the sample message without firing a read / reply event.
	$effect(() => {
		const target = config.guideTarget;
		if (
			!target ||
			!['email-reply', 'email-forward', 'email-delete', 'email-report'].includes(target)
		)
			return;
		untrack(() => {
			const originals: Email[] = emails.length > 0 ? emails : defaultEmails;
			const original = config.targetEmailId
				? originals.find((email) => email.id === config.targetEmailId)
				: originals.find((email) => !email.folder || email.folder === 'inbox');
			if (!original) return;
			// A learner can delete or report the example while exploring an earlier
			// step. Recover that one message without losing drafts or generating events.
			const existing = emailList.find((email) => email.id === original.id);
			if (existing) existing.folder = 'inbox';
			else emailList.unshift({ ...original, folder: 'inbox' });
			currentView = 'inbox';
			selectedEmailId = original.id;
			searchQuery = '';
			isComposing = false;
			answer = null;
		});
	});
	let answerError = $state('');

	// Compose State
	let composeTo = $state('');
	let composeSubject = $state('');
	let composeBody = $state('');
	let composeError = $state('');
	/** The draft being continued: sending or saving replaces it. */
	let draftId = $state<string | null>(null);
	let attachments = $state<{ name: string; size: string }[]>([]);
	const exampleFiles = [
		{ name: localize('Εκδρομή.pdf', 'Trip.pdf'), size: '450 KB' },
		{ name: localize('Θάλασσα.jpg', 'Sea.jpg'), size: '1,2 MB' }
	];
	let pickingAttachment = $state(false);

	let selectedEmail = $derived(emailList.find((e) => e.id === selectedEmailId));
	const fold = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
	let filteredEmails = $derived(
		emailList.filter(
			(e) =>
				(e.folder || 'inbox') === currentView &&
				fold(`${e.sender} ${e.subject} ${e.body}`).includes(fold(searchQuery.trim()))
		)
	);
	let unreadCount = $derived(
		emailList.filter((e) => !e.isRead && (e.folder || 'inbox') === 'inbox').length
	);

	const composeGoal = $derived(
		goal === 'send-email' || goal === 'attach-file' || goal === 'email-attachment'
	);
	const nextField = $derived(
		goal !== 'send-email'
			? undefined
			: !composeTo.trim() ||
				  (config.targetRecipient &&
						composeTo.trim().toLowerCase() !== config.targetRecipient.toLowerCase())
				? 'to'
				: !composeSubject.trim()
					? 'subject'
					: !composeBody.trim()
						? 'body'
						: 'send'
	);
	const wanted = $derived.by(() => {
		if (!goal || composeGoal || isComposing) return;
		const inbox = emailList.filter((e) => !e.folder || e.folder === 'inbox');
		if (config.targetEmailId) return inbox.find((e) => e.id === config.targetEmailId);
		if (goal === 'read-all-unread') return inbox.find((e) => !e.isRead);
		if (goal === 'identify-phishing') return inbox.find((e) => e.isPhishing);
		if (goal === 'download-attachment')
			return inbox.find((e) => e.hasAttachment && (e.attachment?.safe ?? !e.isPhishing));
		if (['reply-email', 'forward-email', 'delete-email', 'join-meeting'].includes(goal))
			return inbox[0];
	});
	const ready = $derived(!!wanted && selectedEmailId === wanted.id);
	const answerGoal = $derived(ready && answer && goal === answer.mode + '-email');
	const recipient = $derived(
		answerGoal
			? config.targetRecipient
			: config.guideTarget === 'email-forward' && answer?.mode === 'forward'
				? 'giannis@example.gr'
				: config.guideTarget === 'email-reply' && answer?.mode === 'reply'
					? 'eleni@example.gr'
					: undefined
	);
	const answerTo = $derived(
		!!recipient && answer?.to.trim().toLowerCase() !== recipient.toLowerCase()
	);
	const answerText = $derived(answerGoal && !answerTo && !answer?.body.trim());

	// Deterministic avatar color from sender name (Gmail-style)
	const avatarPalette = [
		'bg-red-700',
		'bg-blue-700',
		'bg-green-700',
		'bg-purple-700',
		'bg-amber-700',
		'bg-teal-700',
		'bg-pink-700',
		'bg-indigo-700'
	];

	function senderName(sender: string): string {
		return sender.split('<')[0].trim() || sender;
	}

	function senderAddress(sender: string): string {
		const match = sender.match(/<(.+)>/);
		return match ? match[1] : '';
	}

	function avatarColor(sender: string): string {
		const name = senderName(sender);
		let hash = 0;
		for (let i = 0; i < name.length; i++) {
			hash = (hash * 31 + name.charCodeAt(i)) | 0;
		}
		return avatarPalette[Math.abs(hash) % avatarPalette.length];
	}

	/** What a row and the open message show as the other person. */
	const person = (email: Email) =>
		email.to
			? localize(`Προς: ${email.to}`, `To: ${email.to}`)
			: email.folder === 'drafts'
				? localize('Πρόχειρο', 'Draft')
				: senderName(email.sender);

	function selectEmail(id: string) {
		if (wanted?.id === id && goal !== 'join-meeting') feedback.progress();
		selectedEmailId = id;
		answer = null;
		notice = '';
		const email = emailList.find((e) => e.id === id);
		if (email && !email.isRead) {
			email.isRead = true;
		}
		onAction('read-email', { id });

		// Check if all unread emails in inbox have been read
		const unreadInbox = emailList.filter((e) => !e.isRead && (e.folder === 'inbox' || !e.folder));
		if (unreadInbox.length === 0) {
			onAction('read-all-unread-complete', {});
		}
	}

	function deleteEmail(id: string) {
		if (goal === 'delete-email' && wanted && wanted.id !== id) {
			feedback.miss();
			toast.info(
				localize(
					'Κρατήσαμε αυτό το μήνυμα. Βρείτε το διαφημιστικό με θέμα «Προσφορές».',
					'We kept this message. Find the advertisement titled “Offers”.'
				)
			);
			return;
		}
		// Keep the practice message available if the wrong tool was pressed.
		if (wanted?.id === id && goal !== 'delete-email' && goal !== 'identify-phishing') {
			feedback.miss();
			toast.info(
				localize(
					'Το μήνυμα χρειάζεται στην άσκηση. Το κρατήσαμε στα Εισερχόμενα.',
					'You still need this message. We kept it in the inbox.'
				)
			);
			return;
		}
		const email = emailList.find((e) => e.id === id);
		if (email) {
			if (email.folder === 'trash') {
				emailList = emailList.filter((e) => e.id !== id);
				toast.success(
					localize('Το μήνυμα διαγράφηκε οριστικά', 'The message was permanently deleted')
				);
			} else {
				email.folder = 'trash';
				toast.success(localize('Το μήνυμα μετακινήθηκε στον Κάδο', 'The message moved to Trash'));
			}
		}
		if (selectedEmailId === id) {
			selectedEmailId = null;
			answer = null;
		}
		onAction('delete-email', { id });
	}

	function reportPhishing(id: string) {
		const email = emailList.find((e) => e.id === id);
		if (!email) return;

		if (email.isPhishing) {
			// Success scenario
			const address = senderAddress(email.sender) || email.sender;
			toast.success(
				localize(
					'Μπράβο! Εντόπισες σωστά το Phishing!',
					'Well done! You correctly spotted the phishing email!'
				),
				{
					description: localize(
						`Το μήνυμα ήρθε από τη διεύθυνση «${address}». Πριν κάνετε ό,τι ζητά ένα μήνυμα, ελέγχετε πάντα τη διεύθυνση.`,
						`The message came from "${address}". Always check the address before you do what a message asks.`
					),
					duration: 5000
				}
			);
			onAction('report-phishing', { id, correct: true });
		} else {
			// Fail scenario
			toast.error(
				localize('Προσοχή! Αυτό το email φαίνεται ασφαλές.', 'Careful! This email looks safe.'),
				{
					description: localize(
						'Ελέγξτε τον αποστολέα και το περιεχόμενο ξανά. Δεν υπάρχουν ύποπτοι σύνδεσμοι.',
						'Check the sender and the content again. There are no suspicious links.'
					),
					duration: 4000
				}
			);
			onAction('report-phishing', { id, correct: false });
		}

		// Move to trash after reporting? Or keep it? Let's move to trash if correct.
		if (email.isPhishing) {
			deleteEmail(id);
		}
	}

	function downloadAttachment() {
		const email = emailList.find((item) => item.id === selectedEmailId);
		const safe = email?.attachment?.safe ?? !email?.isPhishing;
		if (safe) {
			toast.success(localize('Το αρχείο κατέβηκε με ασφάλεια', 'The file downloaded safely'));
		} else {
			toast.warning(
				localize(
					'Αυτό το αρχείο είναι επικίνδυνο. Μην το ανοίξετε: διαγράψτε το μήνυμα.',
					'This file is dangerous. Do not open it: delete the message.'
				)
			);
		}
		onAction('download-attachment', { id: selectedEmailId, safe });
	}

	function startCompose() {
		if (composeGoal) feedback.progress();
		isComposing = true;
		composeTo = '';
		composeSubject = '';
		composeBody = '';
		composeError = '';
		draftId = null;
		attachments = [];
		pickingAttachment = false;
	}

	function continueDraft(draft: Email) {
		startCompose();
		draftId = draft.id;
		composeTo = draft.to ?? '';
		composeSubject = draft.subject;
		composeBody = draft.body;
		attachments = draft.files ?? [];
	}

	/** Takes the finished draft out of «Πρόχειρα». */
	function dropDraft() {
		if (!draftId) return;
		emailList = emailList.filter((e) => e.id !== draftId);
		if (selectedEmailId === draftId) selectedEmailId = null;
		draftId = null;
	}

	/** The X keeps what was written, as mail programs do. «Ακύρωση» throws it away. */
	function closeCompose() {
		if (composeTo || composeSubject || composeBody || attachments.length) saveDraft();
		else isComposing = false;
	}

	function startAnswer(mode: 'reply' | 'forward') {
		if (!selectedEmail) return;
		answer = {
			mode,
			to:
				mode === 'reply'
					? senderAddress(selectedEmail.sender) || senderName(selectedEmail.sender)
					: '',
			body: ''
		};
		answerError = '';
		if (goal === mode + '-email') feedback.progress();
	}

	function sendAnswer() {
		if (!answer || !selectedEmail) return;
		if (goal === answer.mode + '-email' && wanted && !ready) {
			answerError = localize(
				`Ανοίξτε πρώτα το μήνυμα «${wanted.subject}».`,
				`Open “${wanted.subject}” first.`
			);
			feedback.miss();
			return;
		}
		if (!answer.to.trim()) {
			if (goal) feedback.miss();
			answerError = localize('Γράψτε πρώτα σε ποιον θα σταλεί.', 'First type who it goes to.');
			return;
		}
		if (answerTo) {
			answerError = localize(
				`Ελέγξτε ξανά το «Προς». Στην άσκηση γράφουμε ${recipient}.`,
				`Check To. Use ${recipient} for this exercise.`
			);
			if (goal) feedback.miss();
			return;
		}
		if (!answer.body.trim()) {
			answerError = localize('Γράψτε πρώτα λίγα λόγια στο μήνυμα.', 'Write a short message first.');
			if (goal) feedback.miss();
			return;
		}
		const subject =
			(answer.mode === 'reply' ? localize('ΑΠ: ', 'Re: ') : localize('ΠΡΘ: ', 'Fwd: ')) +
			selectedEmail.subject;
		addSent(
			answer.to.trim(),
			subject,
			answer.mode === 'forward' ? `${answer.body}\n\n———\n${selectedEmail.body}` : answer.body
		);
		const mode = answer.mode;
		const to = answer.to.trim().toLowerCase();
		const id = selectedEmail.id;
		answer = null;
		if (mode === 'reply') onAction('reply-email', { id, to });
		else onAction('forward-email', { id, to });
	}

	function addSent(to: string, subject: string, body: string, files?: Email['files']) {
		emailList = [
			{
				id: crypto.randomUUID(),
				sender: localize('Εγώ', 'Me'),
				to,
				subject,
				body,
				date: localize('Τώρα', 'Now'),
				isRead: true,
				files,
				folder: 'sent'
			},
			...emailList
		];
		notice = localize(
			'Η δοκιμαστική αποστολή ολοκληρώθηκε. Δείτε το μήνυμα στα Απεσταλμένα.',
			'The message was sent. You will find it in Sent.'
		);
		toast.success(
			localize(
				'Δοκιμαστική αποστολή. Δεν στάλθηκε πραγματικό email.',
				'Practice only. No real email was sent.'
			)
		);
	}

	function addAttachment(file: (typeof exampleFiles)[number]) {
		const fileName = file.name;
		pickingAttachment = false;
		if (!attachments.some((a) => a.name === fileName)) {
			attachments = [...attachments, file];
			toast.success(localize(`Επισυνάφθηκε το αρχείο: ${fileName}`, `Attached file: ${fileName}`));
			if (fileName === exampleFiles[0].name || (goal !== 'attach-file' && !config.guideTarget))
				onAction('attach-file', { fileName });
			else {
				if (goal) feedback.miss();
				composeError = localize(
					'Επιλέξατε τη φωτογραφία. Αφαιρέστε τη με το × και προσθέστε το «Εκδρομή.pdf».',
					'You chose the photo. Remove it with × and add Trip.pdf.'
				);
			}
		}
	}

	function sendEmail() {
		if (!composeTo.trim() || !composeSubject.trim()) {
			if (goal) feedback.miss();
			composeError = !composeTo.trim()
				? localize('Συμπληρώστε το πεδίο «Προς».', 'Fill in the "To" field.')
				: localize('Συμπληρώστε το θέμα.', 'Fill in the subject.');
			return;
		}
		if (
			config.guideTarget === 'email-compose' &&
			composeTo.trim().toLowerCase() !== 'eleni@example.gr'
		) {
			composeError = localize(
				'Δοκιμάστε με τη διεύθυνση eleni@example.gr.',
				'Use the practice address eleni@example.gr.'
			);
			return;
		}
		if (nextField === 'to' || !composeBody.trim()) {
			composeError =
				nextField === 'to'
					? localize(
							`Ελέγξτε το «Προς». Χρησιμοποιήστε ${config.targetRecipient}.`,
							`Check To. Use ${config.targetRecipient}.`
						)
					: localize('Γράψτε λίγα λόγια στο μήνυμα.', 'Write a short message.');
			if (goal) feedback.miss();
			return;
		}
		dropDraft();
		addSent(composeTo, composeSubject, composeBody, attachments);
		isComposing = false;
		onAction('send-email', { to: composeTo.trim().toLowerCase(), subject: composeSubject });
	}

	function saveDraft() {
		const newDraft: Email = {
			id: crypto.randomUUID(),
			sender: localize('Πρόχειρο', 'Draft'),
			to: composeTo,
			subject: composeSubject || localize('(Χωρίς θέμα)', '(No subject)'),
			body: composeBody,
			files: attachments,
			date: localize('Τώρα', 'Now'),
			isRead: true,
			folder: 'drafts'
		};
		dropDraft();
		emailList = [newDraft, ...emailList];
		isComposing = false;
		toast.info(localize('Αποθηκεύτηκε στα Πρόχειρα', 'Saved to Drafts'));
	}

	const iconButton =
		'flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none';
	const field =
		'h-12 w-full min-w-0 border-0 bg-transparent px-1 text-base outline-none focus:ring-0';
	const messageAction =
		'h-11 rounded-full border-slate-300 bg-white px-4 text-base text-slate-800 hover:bg-slate-100';
</script>

{#snippet avatar(email: Email)}
	<div
		class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base font-medium text-white {avatarColor(
			email.to ?? email.sender
		)}"
		aria-hidden="true"
	>
		{senderName(email.to || email.sender)
			.charAt(0)
			.toUpperCase()}
	</div>
{/snippet}

{#snippet folderButton(folder: (typeof FOLDERS)[number], wide: boolean)}
	<button
		type="button"
		class={[
			'flex min-h-11 items-center gap-2 text-base focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none focus-visible:ring-inset',
			wide ? 'w-full rounded-r-full pr-3 pl-5' : 'rounded-full px-3',
			currentView === folder.id
				? 'bg-[#d3e3fd] font-semibold text-[#041e49]'
				: 'text-slate-800 hover:bg-slate-200'
		]}
		aria-current={currentView === folder.id ? 'page' : undefined}
		data-coach={wanted && currentView !== 'inbox' && folder.id === 'inbox'
			? localize('Πατήστε «Εισερχόμενα».', 'Press Inbox.')
			: undefined}
		onclick={() => openFolder(folder.id)}
	>
		<folder.icon class="h-5 w-5 shrink-0" />
		{folder.label}
		{#if folder.id === 'inbox' && unreadCount > 0}
			<span class="ml-auto font-bold">{unreadCount}</span>
		{/if}
	</button>
{/snippet}

{#snippet composeButton()}
	<Button
		data-coach={composeGoal && !isComposing
			? localize('Πατήστε «Σύνταξη».', 'Press Compose.')
			: undefined}
		data-guide={isComposing ? undefined : 'email-compose'}
		class="h-12 shrink-0 gap-3 rounded-2xl bg-[#c2e7ff] px-5 text-base text-[#001d35] shadow-none hover:bg-[#a8dafb]"
		onclick={startCompose}
	>
		<Pencil class="h-5 w-5" />
		{localize('Σύνταξη', 'Compose')}
	</Button>
{/snippet}

<div class="@container relative h-full w-full overflow-hidden bg-white text-slate-900">
	{#if isComposing}
		<div
			class="absolute inset-0 z-50 flex items-center justify-center bg-black/50 @xl:p-4"
			transition:fly={{ y: 20, duration: 200 }}
		>
			<div
				class="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl @xl:max-h-[36rem] @xl:rounded-xl"
				role="dialog"
				data-guide="email-compose"
				tabindex="-1"
				aria-label={localize('Νέο Μήνυμα', 'New Message')}
				onkeydown={(e) => e.key === 'Escape' && closeCompose()}
			>
				<div class="flex shrink-0 items-center justify-between bg-[#f2f6fc] pl-4">
					<h3 class="text-base font-semibold">{localize('Νέο Μήνυμα', 'New Message')}</h3>
					<button
						type="button"
						data-coach={goal && !composeGoal
							? localize('Κλείστε το νέο μήνυμα.', 'Close the new message.')
							: undefined}
						onclick={closeCompose}
						class={[iconButton, 'hover:bg-slate-200']}
						title={localize('Κλείσιμο και αποθήκευση στα Πρόχειρα', 'Close and save to Drafts')}
						aria-label={localize(
							'Κλείσιμο και αποθήκευση στα Πρόχειρα',
							'Close and save to Drafts'
						)}
					>
						<X class="h-5 w-5" />
					</button>
				</div>
				{#if pickingAttachment}
					<div
						class="flex min-h-0 flex-col gap-3 overflow-y-auto p-4"
						role="group"
						aria-label={localize('Επιλογή αρχείου', 'Choose file')}
					>
						<p class="text-lg font-semibold">{localize('Αρχεία εξάσκησης', 'Practice files')}</p>
						<p>
							{localize(
								'Επιλέξτε ένα από τα δείγματα. Τα αρχεία της συσκευής σας μένουν ιδιωτικά.',
								'Choose a sample. Your own files remain private.'
							)}
						</p>
						{#each exampleFiles as file, index (file.name)}
							<button
								type="button"
								class="flex min-h-12 flex-wrap items-center gap-2 rounded-lg border border-slate-400 px-3 text-left hover:bg-blue-50 focus-visible:ring-2"
								data-coach={goal === 'attach-file' && index === 0
									? localize('Διαλέξτε «Εκδρομή.pdf».', 'Choose Trip.pdf.')
									: undefined}
								onclick={() => addAttachment(file)}
								><FileText class="size-5" />{file.name}
								<span class="ml-auto">{file.size}</span></button
							>
						{/each}
						<Button variant="outline" class="min-h-12" onclick={() => (pickingAttachment = false)}
							>{localize('Πίσω στο μήνυμα', 'Back to message')}</Button
						>
					</div>
				{:else}
					<div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-4">
						<input
							{@attach (node) => node.focus()}
							type="text"
							placeholder={localize('Προς', 'To')}
							aria-label={localize('Προς', 'To')}
							class={[field, 'shrink-0 border-b border-slate-300 focus:border-blue-700']}
							data-coach-clip="common.coach.recipient"
							data-coach={nextField === 'to'
								? localize(
										`Στο «Προς» γράψτε ${config.targetRecipient || 'eleni@example.gr'}.`,
										`In To, type ${config.targetRecipient || 'eleni@example.gr'}.`
									)
								: undefined}
							data-coach-action="type"
							bind:value={composeTo}
							oninput={() => (composeError = '')}
						/>
						<input
							type="text"
							placeholder={localize('Θέμα', 'Subject')}
							aria-label={localize('Θέμα', 'Subject')}
							class={[field, 'shrink-0 border-b border-slate-300 focus:border-blue-700']}
							data-coach={nextField === 'subject'
								? localize(
										'Στο θέμα γράψτε π.χ. «Τραπέζι την Κυριακή».',
										'Enter a subject, for example “Sunday lunch”.'
									)
								: undefined}
							data-coach-action="type"
							bind:value={composeSubject}
							oninput={() => (composeError = '')}
						/>
						<textarea
							class="min-h-32 w-full flex-1 resize-none border-0 bg-transparent px-1 py-3 text-base outline-none focus:ring-0"
							placeholder={localize('Γράψτε το μήνυμά σας εδώ...', 'Write your message here...')}
							aria-label={localize('Κείμενο μηνύματος', 'Message text')}
							data-coach={nextField === 'body'
								? localize(
										'Γράψτε π.χ. «Θα έρθεις την Κυριακή;».',
										'Write a short message, for example “Can you come on Sunday?”'
									)
								: undefined}
							data-coach-action="type"
							bind:value={composeBody}
							oninput={() => (composeError = '')}
						></textarea>

						{#each attachments as att (att.name)}
							<div
								class="mb-2 flex shrink-0 items-center gap-2 self-start rounded-md bg-[#f2f6fc] pl-3 text-base"
							>
								<Paperclip class="h-4 w-4" />
								{att.name}
								<span class="text-sm text-slate-600">{att.size}</span>
								<button
									type="button"
									class={[iconButton, 'hover:bg-slate-200']}
									aria-label={localize(`Αφαίρεση: ${att.name}`, `Remove: ${att.name}`)}
									data-coach={goal === 'attach-file' &&
									att.name !== exampleFiles[0].name &&
									!pickingAttachment
										? localize('Αφαιρέστε τη φωτογραφία με το ×.', 'Remove the photo with ×.')
										: undefined}
									onclick={() => {
										attachments = attachments.filter((a) => a !== att);
										composeError = '';
									}}
								>
									<X class="h-4 w-4" />
								</button>
							</div>
						{/each}
					</div>
					{#if composeError}
						<p class="shrink-0 bg-red-50 px-4 py-2 text-base text-red-800" role="alert">
							{composeError}
						</p>
					{/if}
					<div
						class="flex shrink-0 flex-wrap items-center gap-2 border-t border-slate-200 px-4 py-2"
					>
						<Button
							data-coach-clip="common.coach.check"
							data-coach={nextField === 'send'
								? localize(
										'Ελέγξτε το «Προς» και το μήνυμα. Πατήστε «Αποστολή».',
										'Check the recipient and your message, then press Send.'
									)
								: undefined}
							data-guide="email-send"
							class="h-11 rounded-full bg-[#0b57d0] px-6 text-base text-white hover:bg-[#0842a0]"
							onclick={sendEmail}
						>
							<Send class="h-4 w-4" />
							{localize('Αποστολή', 'Send')}
						</Button>
						<Button
							data-coach={!pickingAttachment &&
							(goal === 'attach-file' || goal === 'email-attachment') &&
							attachments.length === 0
								? localize('Πατήστε τον συνδετήρα.', 'Press the paperclip.')
								: undefined}
							data-guide="email-attach"
							variant="ghost"
							onclick={() => {
								pickingAttachment = true;
								composeError = '';
							}}
							title={localize('Επισύναψη αρχείου', 'Attach file')}
							class="h-11 text-base"
						>
							<Paperclip class="h-5 w-5" />
							{localize('Επισύναψη αρχείου', 'Attach file')}
						</Button>
						<Button variant="ghost" class="ml-auto h-11 text-base" onclick={saveDraft}
							>{localize('Αποθήκευση', 'Save')}</Button
						>
						<Button variant="ghost" class="h-11 text-base" onclick={() => (isComposing = false)}
							>{localize('Ακύρωση', 'Cancel')}</Button
						>
					</div>
				{/if}
			</div>
		</div>
	{/if}

	<div class="flex h-full flex-col @3xl:flex-row" inert={isComposing}>
		<!-- Folders: a side column, or a row on top when the window is narrow -->
		<div class="hidden w-52 shrink-0 overflow-y-auto bg-[#f6f8fc] py-3 pr-3 @3xl:block">
			<div class="mb-4 pl-3">{@render composeButton()}</div>
			<nav aria-label={localize('Φάκελοι', 'Folders')}>
				{#each FOLDERS as folder (folder.id)}
					{@render folderButton(folder, true)}
				{/each}
			</nav>
		</div>
		<div
			class={[
				'shrink-0 flex-wrap items-center gap-1 border-b border-slate-200 bg-[#f6f8fc] p-2 @3xl:hidden',
				selectedEmail ? 'hidden @2xl:flex' : 'flex'
			]}
		>
			{@render composeButton()}
			<nav class="flex flex-wrap" aria-label={localize('Φάκελοι', 'Folders')}>
				{#each FOLDERS as folder (folder.id)}
					{@render folderButton(folder, false)}
				{/each}
			</nav>
		</div>

		<div class="flex min-h-0 min-w-0 flex-1">
			<!-- Email List. In a narrow window it gives its place to the open message. -->
			<div
				data-guide="email-list"
				class={[
					'w-full flex-col overflow-y-auto border-r border-slate-200 bg-white @2xl:flex @2xl:w-72 @2xl:shrink-0',
					selectedEmail ? 'hidden' : 'flex'
				]}
			>
				<div class="sticky top-0 z-10 shrink-0 border-b border-slate-200 bg-white p-2">
					<div
						class="flex items-center gap-2 rounded-full bg-[#eaf1fb] px-4 focus-within:ring-2 focus-within:ring-blue-700"
					>
						<Search class="h-5 w-5 shrink-0 text-slate-600" />
						<input
							type="text"
							class="h-11 w-full min-w-0 border-0 bg-transparent p-0 text-base outline-none placeholder:text-slate-600 focus:ring-0"
							placeholder={localize('Αναζήτηση μηνυμάτων', 'Search mail')}
							aria-label={localize('Αναζήτηση μηνυμάτων', 'Search mail')}
							data-coach={wanted &&
							!ready &&
							currentView === 'inbox' &&
							!filteredEmails.includes(wanted)
								? localize('Σβήστε την αναζήτηση.', 'Clear the search.')
								: undefined}
							data-coach-action="type"
							bind:value={searchQuery}
						/>
					</div>
					{#if notice}
						<p class="px-2 pt-2 text-sm text-slate-800" role="status">{notice}</p>
					{/if}
				</div>
				{#each filteredEmails as email (email.id)}
					<button
						type="button"
						class={[
							'flex w-full shrink-0 items-start gap-3 border-b border-slate-200 p-3 text-left focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none focus-visible:ring-inset',
							selectedEmailId === email.id
								? 'bg-[#c2dbff]'
								: email.isRead
									? 'bg-[#f6f8fc] text-slate-700 hover:bg-slate-200/70'
									: 'bg-white font-bold hover:bg-slate-100'
						]}
						data-coach={!ready && wanted?.id === email.id
							? localize(
									`Ανοίξτε το μήνυμα με αποστολέα «${senderName(email.sender)}».`,
									`Open the message from ${senderName(email.sender)}.`
								)
							: undefined}
						onclick={() => selectEmail(email.id)}
					>
						{@render avatar(email)}
						<div class="min-w-0 flex-1">
							<div class="flex items-baseline justify-between gap-2">
								<span class="truncate text-base">{person(email)}</span>
								<span class="shrink-0 text-sm">{email.date}</span>
							</div>
							<div class="flex items-center gap-1 text-base">
								<span class="truncate">{email.subject}</span>
								{#if email.hasAttachment}
									<Paperclip class="h-4 w-4 shrink-0" />
									<span class="sr-only">{localize('Έχει συνημμένο', 'Has an attachment')}</span>
								{/if}
							</div>
							<div class="truncate text-sm font-normal text-slate-600">{email.body}</div>
							{#if !email.isRead}
								<span class="sr-only">{localize('Δεν έχει διαβαστεί', 'Unread')}</span>
							{/if}
						</div>
					</button>
				{:else}
					<div class="p-6 text-center text-base text-slate-600">
						{searchQuery.trim()
							? localize(
									`Δεν βρέθηκε μήνυμα για «${searchQuery.trim()}»`,
									`No message found for "${searchQuery.trim()}"`
								)
							: localize('Κανένα μήνυμα', 'No messages')}
					</div>
				{/each}
			</div>

			<!-- Email View -->
			<div
				class={[
					'min-w-0 flex-1 overflow-y-auto bg-white p-4 @2xl:block @4xl:px-6',
					!selectedEmail && 'hidden'
				]}
			>
				{#if selectedEmail}
					<!-- The list is hidden here, so a guide that points at it points at the way back. -->
					<Button
						data-guide="email-list"
						variant="ghost"
						class="mb-2 h-11 px-2 text-base @2xl:hidden"
						data-coach={!ready && (wanted || composeGoal)
							? localize('Πίσω στα μηνύματα.', 'Back to messages.')
							: undefined}
						onclick={() => (selectedEmailId = null)}
					>
						<ArrowLeft class="h-5 w-5" />
						{localize('Πίσω στα μηνύματα', 'Back to messages')}
					</Button>
					<div class="mb-4 flex flex-wrap gap-2">
						{#if selectedEmail.folder === 'drafts'}
							<Button
								class="h-11 rounded-full bg-[#0b57d0] px-5 text-base text-white hover:bg-[#0842a0]"
								onclick={() => continueDraft(selectedEmail!)}
							>
								<Pencil class="h-5 w-5" />
								{localize('Συνέχεια σύνταξης', 'Continue writing')}
							</Button>
						{:else}
							<Button
								variant="outline"
								class={messageAction}
								data-coach-clip="common.coach.reply"
								data-coach={ready && !answerGoal && goal === 'reply-email'
									? localize('Πατήστε «Απάντηση».', 'Press Reply.')
									: undefined}
								data-guide={answer?.mode !== 'reply' ? 'email-reply' : undefined}
								onclick={() => startAnswer('reply')}
							>
								<Reply class="h-5 w-5" />
								{localize('Απάντηση', 'Reply')}
							</Button>
							<Button
								variant="outline"
								class={messageAction}
								data-coach={ready && !answerGoal && goal === 'forward-email'
									? localize('Πατήστε «Προώθηση».', 'Press Forward.')
									: undefined}
								data-guide={answer?.mode !== 'forward' ? 'email-forward' : undefined}
								onclick={() => startAnswer('forward')}
							>
								<Forward class="h-5 w-5" />
								{localize('Προώθηση', 'Forward')}
							</Button>
						{/if}
						<Button
							variant="outline"
							class={messageAction}
							data-coach={ready && goal === 'delete-email'
								? localize('Πατήστε «Διαγραφή».', 'Press Delete.')
								: undefined}
							data-guide="email-delete"
							onclick={() => deleteEmail(selectedEmail!.id)}
						>
							<Trash2 class="h-5 w-5" />
							{localize('Διαγραφή', 'Delete')}
						</Button>
						{#if (selectedEmail.folder ?? 'inbox') === 'inbox'}
							<Button
								variant="outline"
								class={[messageAction, 'text-red-800']}
								title={localize('Αναφορά Phishing', 'Report phishing')}
								data-coach={ready && goal === 'identify-phishing'
									? localize('Πατήστε «Αναφορά απάτης».', 'Press Report phishing.')
									: undefined}
								data-guide="email-report"
								onclick={() => reportPhishing(selectedEmail!.id)}
							>
								<AlertTriangle class="h-5 w-5" />
								{localize('Αναφορά απάτης', 'Report phishing')}
							</Button>
						{/if}
					</div>
					<h2 class="text-xl font-semibold [overflow-wrap:anywhere]">{selectedEmail.subject}</h2>
					<div class="mt-4 flex items-start gap-3">
						{@render avatar(selectedEmail)}
						<div class="min-w-0 flex-1 text-base">
							<div class="font-semibold [overflow-wrap:anywhere]">{person(selectedEmail)}</div>
							{#if senderAddress(selectedEmail.sender)}
								<!-- Never cut short: the address is what gives a scam away. -->
								<div class="[overflow-wrap:anywhere] text-slate-700">
									{senderAddress(selectedEmail.sender)}
								</div>
							{/if}
						</div>
						<span class="shrink-0 text-sm text-slate-600">{selectedEmail.date}</span>
					</div>

					<div
						class="mt-5 max-w-[68ch] text-base leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap"
					>
						{selectedEmail.body}
					</div>

					{#each selectedEmail.files ?? [] as file (file.name)}
						<p class="mt-3 flex items-center gap-2 rounded-lg border p-3 text-base">
							<Paperclip class="size-5" />{file.name} · {file.size}
						</p>
					{/each}
					{#if selectedEmail.hasAttachment}
						{@const fileName = selectedEmail.attachment?.name ?? 'photos.zip'}
						<div class="mt-6 border-t border-slate-200 pt-4">
							<h4 class="mb-2 text-base font-semibold">
								{localize('Συνημμένα', 'Attachments')}
							</h4>
							<button
								type="button"
								class="flex w-full max-w-sm items-center gap-3 rounded-lg border border-slate-300 bg-white p-3 text-left hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none"
								title={localize('Λήψη συνημμένου', 'Download attachment')}
								data-coach={ready && goal === 'download-attachment'
									? localize('Πατήστε το ασφαλές συνημμένο.', 'Press the safe attachment.')
									: undefined}
								onclick={downloadAttachment}
							>
								<FileText class="h-8 w-8 shrink-0 text-slate-600" />
								<span class="min-w-0 flex-1">
									<span class="block text-base font-medium [overflow-wrap:anywhere]"
										>{fileName}</span
									>
									<span class="block text-sm text-slate-600">
										{selectedEmail.attachment?.size ?? localize('2,4 MB', '2.4 MB')}
									</span>
								</span>
								<span class="flex shrink-0 items-center gap-1 text-base font-medium text-[#0b57d0]">
									<Download class="h-5 w-5" />
									{localize('Λήψη', 'Download')}
								</span>
							</button>
							{#if selectedEmail.isPhishing}
								<p class="mt-2 max-w-sm rounded-md bg-amber-50 p-3 text-base text-amber-950">
									{localize(
										'Μην ανοίξετε άγνωστο συνημμένο.',
										'Do not open an unknown attachment.'
									)}
									{#if fileName.endsWith('.exe')}
										{localize(
											'Ένα αρχείο .exe είναι πρόγραμμα, όχι απόδειξη.',
											'An .exe file is a program, not a receipt.'
										)}
									{/if}
								</p>
							{/if}
						</div>
					{/if}

					{#if answer}
						{#key answer.mode}
							<form
								data-guide={answer.mode === 'reply' ? 'email-reply' : 'email-forward'}
								{@attach (node) => node.scrollIntoView({ block: 'nearest' })}
								class="mt-6 max-w-2xl rounded-lg border border-slate-400 p-3"
								aria-label={answer.mode === 'reply'
									? localize('Απάντηση στο μήνυμα', 'Reply to the message')
									: localize('Προώθηση του μηνύματος', 'Forward the message')}
								onsubmit={(e) => {
									e.preventDefault();
									sendAnswer();
								}}
							>
								<label class="flex items-center gap-2 border-b border-slate-300 text-base">
									{localize('Προς:', 'To:')}
									<input
										type="text"
										class={field}
										data-coach={answerGoal && answerTo
											? localize(
													`Στο «Προς» γράψτε ${config.targetRecipient}.`,
													`In To type ${config.targetRecipient}.`
												)
											: undefined}
										data-coach-clip="common.coach.recipient"
										data-coach-action="type"
										bind:value={answer.to}
										oninput={() => (answerError = '')}
									/>
								</label>
								<textarea
									class="min-h-28 w-full resize-y border-0 bg-transparent px-1 py-3 text-base outline-none focus:ring-0"
									aria-label={localize('Κείμενο μηνύματος', 'Message text')}
									placeholder={localize(
										'Γράψτε το μήνυμά σας εδώ...',
										'Write your message here...'
									)}
									data-coach={answerText
										? answer.mode === 'reply'
											? localize(
													'Γράψτε μια απάντηση, π.χ. «Ναι, τα λέμε αύριο.»',
													'Write a reply, for example “Yes, see you tomorrow.”'
												)
											: localize('Γράψτε π.χ. «Για ενημέρωσή σας.»', 'Type “For your information.”')
										: undefined}
									data-coach-action="type"
									oninput={() => (answerError = '')}
									bind:value={answer.body}
								></textarea>
								{#if answer.mode === 'forward'}
									<p
										class="mb-3 border-l-2 border-slate-300 pl-2 text-base break-words text-slate-700"
									>
										{localize('Προωθημένο μήνυμα', 'Forwarded message')} · {selectedEmail.subject}<br
										/>{selectedEmail.body}
									</p>
								{/if}
								{#if answerError}
									<p class="mb-2 text-base text-red-800" role="alert">{answerError}</p>
								{/if}
								<div class="flex flex-wrap gap-2">
									<Button
										type="submit"
										data-coach-clip="common.coach.check"
										data-coach={answerGoal && !answerTo && !answerText
											? localize(
													'Ελέγξτε παραλήπτη και κείμενο. Πατήστε «Αποστολή».',
													'Check recipient and text, then press Send.'
												)
											: undefined}
										class="h-11 rounded-full bg-[#0b57d0] px-6 text-base text-white hover:bg-[#0842a0]"
									>
										<Send class="h-4 w-4" />
										{localize('Αποστολή', 'Send')}
									</Button>
									<Button
										type="button"
										variant="ghost"
										class="h-11 text-base"
										onclick={() => (answer = null)}>{localize('Ακύρωση', 'Cancel')}</Button
									>
								</div>
							</form>
						{/key}
					{:else if notice}
						<p class="mt-6 text-base text-slate-800 @2xl:hidden" role="status">{notice}</p>
					{/if}
				{:else}
					<div class="flex h-full flex-col items-center justify-center gap-3 text-slate-600">
						<Mail class="h-12 w-12 text-slate-400" />
						<p class="text-base">
							{localize('Επιλέξτε ένα μήνυμα για ανάγνωση', 'Select a message to read')}
						</p>
					</div>
				{/if}
			</div>
		</div>
	</div>
</div>
