<script lang="ts">
	import { ArrowLeft, BookOpen, Code, GraduationCap, Heart } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import { SITE_NAME, SITE_REPO_URL } from '$lib/config/site';
</script>

<svelte:head>
	<title>{localize('Όροι Χρήσης', 'Terms of use')} — {SITE_NAME}</title>
	<meta
		name="description"
		content={localize(
			'Όροι χρήσης σε απλά ελληνικά: δωρεάν εκπαιδευτικός ιστότοπος, οι προσομοιώσεις είναι ασφαλείς χώροι εξάσκησης και όχι επίσημες υπηρεσίες τραπεζών ή δημοσίου.',
			'Terms of use in plain Greek: a free educational website, simulations are safe practice spaces and not official bank or government portals.'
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
			{localize('Όροι Χρήσης', 'Terms of use')}
		</h1>
		<p class="mt-4 text-lg leading-relaxed text-muted-foreground">
			{localize(
				'Χρησιμοποιώντας αυτόν τον ιστότοπο, συμφωνείτε με τους παρακάτω απλούς κανόνες.',
				'By using this website, you agree to the simple rules below.'
			)}
		</p>

		<div class="mt-8 space-y-8 text-lg leading-relaxed text-foreground">
			<section aria-labelledby="terms-education">
				<h2 id="terms-education" class="flex items-center gap-3 text-2xl font-bold">
					<GraduationCap class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Μόνο για εκπαίδευση', 'For education only')}
				</h2>
				<p class="mt-3">
					{localize(
						'Ο ιστότοπος και τα μαθήματά του έχουν αποκλειστικά εκπαιδευτικό σκοπό. Οι προσομοιώσεις τραπεζών, δημόσιων υπηρεσιών και υγείας είναι ασφαλείς χώροι εξάσκησης και δεν είναι επίσημες πύλες τραπεζών ή κρατικών υπηρεσιών. Μην τις χρησιμοποιείτε για πραγματικές συναλλαγές ή ως επίσημη ενημέρωση.',
						'The website and its lessons are for educational purposes only. The banking, government and health simulations are safe practice environments and are not official bank or government portals. Do not use them for real transactions or as official information.'
					)}
				</p>
			</section>

			<section aria-labelledby="terms-free">
				<h2 id="terms-free" class="flex items-center gap-3 text-2xl font-bold">
					<Heart class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Δωρεάν χρήση', 'Free to use')}
				</h2>
				<p class="mt-3">
					{localize(
						'Η χρήση είναι δωρεάν, χωρίς συνδρομή ή κρυφές χρεώσεις. Μια προαιρετική συνεισφορά μέσω της σελίδας στήριξης δεν αγοράζει επιπλέον λειτουργίες ούτε δημιουργεί επίσημη σχέση με το έργο.',
						'Use is free, with no subscription or hidden charges. An optional contribution through the support page does not buy extra features or create an official relationship with the project.'
					)}
				</p>
			</section>

			<section aria-labelledby="terms-source">
				<h2 id="terms-source" class="flex items-center gap-3 text-2xl font-bold">
					<Code class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Ανοιχτός κώδικας και αναγνώριση', 'Open source and attribution')}
				</h2>
				<p class="mt-3">
					{localize(
						'Ο κώδικας του έργου διατίθεται με άδεια ανοιχτού κώδικα (MIT) στο GitHub. Μέρος του εκπαιδευτικού υλικού αναφοράς προέρχεται από δημόσιες εκπαιδευτικές πηγές και αναφέρεται εδώ με αναγνώριση των πηγών του. Τα ονόματα και τα σήματα τρίτων (π.χ. Windows, Android, iPhone) ανήκουν στους κατόχους τους.',
						'The source code is available under an open-source licence (MIT) on GitHub. Some reference educational material comes from public educational sources and is credited here to its origins. Third-party names and marks (e.g. Windows, Android, iPhone) belong to their owners.'
					)}
					<a
						href={SITE_REPO_URL}
						target="_blank"
						rel="noopener noreferrer"
						class="ms-1 inline-flex items-center font-semibold text-brand underline underline-offset-4 hover:decoration-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
					>
						GitHub
					</a>
				</p>
			</section>

			<section aria-labelledby="terms-responsibility">
				<h2 id="terms-responsibility" class="flex items-center gap-3 text-2xl font-bold">
					<BookOpen class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Ακρίβεια και ευθύνη', 'Accuracy and responsibility')}
				</h2>
				<p class="mt-3">
					{localize(
						'Καταβάλλουμε προσπάθεια ώστε το περιεχόμενο να είναι σωστό και κατανοητό, αλλά παρέχεται «ως έχει», χωρίς εγγύηση. Για πραγματικές διαδικασίες (τράπεζα, δημόσιο, υγεία) εμπιστευθείτε πάντα τους επίσημους ιστότοπους και τους ανθρώπους που σας εξυπηρετούν. Αν εντοπίσετε λάθος, μπορείτε να μας το πείτε στο GitHub.',
						'We make an effort to keep the content accurate and clear, but it is provided “as is”, without warranty. For real procedures (banking, government, health) always rely on the official websites and the people serving you. If you spot a mistake, you can tell us on GitHub.'
					)}
				</p>
			</section>

			<section aria-labelledby="terms-changes">
				<h2 id="terms-changes" class="text-2xl font-bold">
					{localize('Αλλαγές', 'Changes')}
				</h2>
				<p class="mt-3">
					{localize(
						'Οι όροι και το περιεχόμενο μπορεί να αλλάξουν με την πάροδο του χρόνου. Η ενημερωμένη έκδοση θα βρίσκεται πάντα σε αυτή τη σελίδα.',
						'These terms and the content may change over time. The updated version will always be on this page.'
					)}
				</p>
			</section>
		</div>
	</div>
</main>
