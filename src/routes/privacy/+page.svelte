<script lang="ts">
	import { ArrowLeft, Cookie, Database, ExternalLink, Lock, UserX } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import { SITE_NAME, SITE_REPO_URL } from '$lib/config/site';
</script>

<svelte:head>
	<title>{localize('Απόρρητο', 'Privacy')} — {SITE_NAME}</title>
	<meta
		name="description"
		content={localize(
			'Πολιτική απορρήτου με απλά λόγια: χωρίς υποχρεωτικούς λογαριασμούς, χωρίς cookies παρακολούθησης. Η πρόοδος και οι επιλογές σας μένουν στον φυλλομετρητή σας και μπορείτε να τα διαγράψετε οποιαδήποτε στιγμή.',
			'Privacy policy in plain words: no mandatory accounts, no tracking cookies. Your progress and choices stay in your browser and you can clear them at any time.'
		)}
	/>
</svelte:head>

<main class="min-h-[100dvh] bg-background">
	<div class="mx-auto max-w-3xl px-4 py-6 sm:px-6 md:py-10">
		<header class="mb-8 print:hidden">
			<Button
				variant="outline"
				href={resolve('/')}
				class="shadow-soft h-12 gap-2 rounded-full px-5 text-base"
			>
				<ArrowLeft class="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
				{localize('Πίσω στην αρχική', 'Back to home')}
			</Button>
		</header>

		<h1 class="text-3xl font-extrabold text-foreground sm:text-4xl">
			{localize('Απόρρητο', 'Privacy')}
		</h1>
		<p class="mt-4 text-lg leading-relaxed text-muted-foreground">
			{localize(
				'Σεβόμαστε την ιδιωτικότητά σας. Εδώ εξηγούμε με απλά λόγια ποια δεδομένα χρησιμοποιούνται και πού μένουν.',
				'We respect your privacy. Here we explain in plain words which data is used and where it stays.'
			)}
		</p>

		<div class="mt-8 space-y-8 text-lg leading-relaxed text-foreground">
			<section aria-labelledby="privacy-accounts">
				<h2 id="privacy-accounts" class="flex items-center gap-3 text-2xl font-bold">
					<UserX class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Χωρίς υποχρεωτικό λογαριασμό', 'No mandatory account')}
				</h2>
				<p class="mt-3">
					{localize(
						'Μπορείτε να χρησιμοποιήσετε τα μαθήματα χωρίς να δημιουργήσετε λογαριασμό και χωρίς να δώσετε προσωπικά στοιχεία. Αν επιλέξετε να συνδεθείτε σε λογαριασμό, χρησιμοποιείται μόνο ένα απαραίτητο cookie σύνδεσης.',
						'You can use the lessons without creating an account and without giving personal details. If you choose to sign in to an account, only a necessary session cookie is used.'
					)}
				</p>
			</section>

			<section aria-labelledby="privacy-cookies">
				<h2 id="privacy-cookies" class="flex items-center gap-3 text-2xl font-bold">
					<Cookie class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Χωρίς cookies παρακολούθησης', 'No tracking cookies')}
				</h2>
				<p class="mt-3">
					{localize(
						'Ο ιστότοπος δεν χρησιμοποιεί cookies παρακολούθησης ούτε διαφημίσεις. Ενδέχεται να χρησιμοποιούνται μόνο ανώνυμες, συγκεντρωτικές μετρήσεις χωρίς cookies (cookieless aggregate analytics) για να βλέπουμε ποια μαθήματα βοηθούν περισσότερο — χωρίς προσωπικά στοιχεία, χωρίς ονόματα και χωρίς παρακολούθηση μεταξύ ιστοτόπων.',
						'This site does not use tracking cookies or advertising. Only anonymous, cookieless aggregate analytics may be used to see which lessons help most — without personal data, names, or cross-site tracking.'
					)}
				</p>
			</section>

			<section aria-labelledby="privacy-storage">
				<h2 id="privacy-storage" class="flex items-center gap-3 text-2xl font-bold">
					<Database class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Τι μένει στη συσκευή σας', 'What stays on your device')}
				</h2>
				<p class="mt-3">
					{localize(
						'Η πρόοδος των μαθημάτων, η επιλογή συσκευής, το επίπεδο εξοικείωσης, το προαιρετικό μικρό όνομα που πληκτρολογείτε για κοινοποίηση πρόκλησης, το μέγεθος γραμμάτων και η σίγαση του οδηγού αποθηκεύονται τοπικά στον φυλλομετρητή σας (localStorage). Εκεί μένουν και οι σελίδες που έχετε ανοίξει πρόσφατα, για να δουλεύει η λίστα «Εκτός σύνδεσης». Αυτά τα στοιχεία δεν αποστέλλονται σε εμάς. Αν επιλέξετε να μοιραστείτε έναν σύνδεσμο πρόκλησης, ο ίδιος ο σύνδεσμος περιέχει το μάθημα, το σκορ, τον χρόνο και το μικρό όνομα (αν το γράψατε).',
						'Lesson progress, device choice, skill level, the optional first name typed for sharing a challenge, text size and guide mute setting are stored locally in your browser (localStorage). Recently opened pages are kept there too, so the offline list works. This data is not sent to us. If you choose to share a challenge link, the link itself carries the lesson, score, time and first name (if you entered one).'
					)}
				</p>
			</section>

			<section aria-labelledby="privacy-external">
				<h2 id="privacy-external" class="flex items-center gap-3 text-2xl font-bold">
					<ExternalLink class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Εξωτερικοί πόροι', 'External resources')}
				</h2>
				<p class="mt-3">
					{localize(
						'Για τη γραμματοσειρά φορτώνεται η υπηρεσία Google Fonts και κάποιες εικόνες ή βίντεο της θεωρίας μπορεί να φορτώνονται από εξωτερικούς εκπαιδευτικούς ιστότοπους. Όταν ανοίγετε τέτοιο περιεχόμενο, ο φυλλομετρητής σας συνδέεται απευθείας με τον πάροχο, ο οποίος μπορεί να βλέπει τη διεύθυνση IP σας σύμφωνα με τη δική του πολιτική απορρήτου. Το ίδιο ισχύει για τους συνδέσμους προς GitHub, Revolut και PayPal όταν τους πατάτε.',
						'The Google Fonts service is loaded for the typeface, and some theory images or videos may load from external educational websites. When you open such content, your browser connects directly to that provider, which may see your IP address under its own privacy policy. The same applies to the GitHub, Revolut and PayPal links when you click them.'
					)}
				</p>
			</section>

			<section aria-labelledby="privacy-clear">
				<h2 id="privacy-clear" class="flex items-center gap-3 text-2xl font-bold">
					<Lock class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Πώς διαγράφετε τα δεδομένα σας', 'How to clear your data')}
				</h2>
				<p class="mt-3">
					{localize(
						'Μπορείτε να διαγράψετε τα δεδομένα σας οποιαδήποτε στιγμή από τις ρυθμίσεις του φυλλομετρητή σας (διαγραφή δεδομένων ιστότοπου / cookies για αυτή τη σελίδα). Η πρόοδός σας θα χαθεί, αλλά τίποτα δεν διαγράφεται από αλλού, γιατί δεν κρατάμε αντίγραφο.',
						'You can clear your data at any time from your browser settings (clear site data / cookies for this page). Your progress will be lost, but nothing is deleted anywhere else because we keep no copy.'
					)}
				</p>
			</section>

			<section aria-labelledby="privacy-contact">
				<h2 id="privacy-contact" class="text-2xl font-bold">
					{localize('Ερωτήσεις', 'Questions')}
				</h2>
				<p class="mt-3">
					{localize(
						'Για ερωτήσεις σχετικά με το απόρρητο, μπορείτε να ανοίξετε ένα ζήτημα στο',
						'For privacy questions, you can open an issue on'
					)}
					<a
						href={SITE_REPO_URL}
						target="_blank"
						rel="noopener noreferrer"
						class="font-semibold text-brand underline underline-offset-4 hover:decoration-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
					>
						GitHub
					</a>.
				</p>
			</section>
		</div>
	</div>
</main>
