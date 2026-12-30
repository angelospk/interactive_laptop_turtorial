<script lang="ts">
	import { ArrowLeft, Github, Heart, Lock, Monitor, ShieldCheck } from '@lucide/svelte';
	import SupportModal from '$lib/components/SupportModal.svelte';
	import { Button } from '$lib/components/ui/button';
	import { resolve } from '$lib/i18n/paths';
	import { localize } from '$lib/i18n/ui';
	import { SITE_NAME, SITE_REPO_URL } from '$lib/config/site';

	let supportOpen = $state(false);
</script>

<svelte:head>
	<title>{localize('Ποιοι είμαστε', 'About us')} — {SITE_NAME}</title>
	<meta
		name="description"
		content={localize(
			'Μάθετε ποιοι είμαστε και γιατί φτιάξαμε αυτό το δωρεάν, ανεξάρτητο και ανοιχτού κώδικα εκπαιδευτικό έργο για αρχάριους και ηλικιωμένους.',
			'Learn who we are and why we built this free, independent, open-source educational project for beginners and older adults.'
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
			{localize('Ποιοι είμαστε', 'About us')}
		</h1>

		<div class="mt-6 space-y-8 text-lg leading-relaxed text-foreground">
			<p>
				{localize(
					'Το «Μάθε Τεχνολογία» είναι ένα δωρεάν, ανεξάρτητο εκπαιδευτικό έργο ανοιχτού κώδικα. Φτιάχτηκε με φροντίδα για ηλικιωμένους, για ανθρώπους που κάνουν τα πρώτα τους βήματα στον υπολογιστή και στο κινητό, και για τους συγγενείς ή φίλους που κάθονται δίπλα τους και τους βοηθούν.',
					'«Μάθε Τεχνολογία» is a free, independent, open-source educational project. It was built with care for older adults, for people taking their first steps on a computer and a phone, and for the relatives or friends who sit next to them and help.'
				)}
			</p>

			<section aria-labelledby="about-learning">
				<h2 id="about-learning" class="flex items-center gap-3 text-2xl font-bold">
					<Monitor class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Τι θα βρείτε εδώ', 'What you will find here')}
				</h2>
				<p class="mt-3">
					{localize(
						'Διαδραστικά μαθήματα για υπολογιστή, κινητό και ασφάλεια στο διαδίκτυο. Μαθαίνετε πατώντας και δοκιμάζοντας σε ασφαλές περιβάλλον, με καθαρές οδηγίες βήμα-βήμα, χωρίς πίεση χρόνου και χωρίς να φοβάστε μη χαλάσετε κάτι.',
						'Interactive lessons on computers, phones and internet safety. You learn by clicking and trying things out in a safe environment, with clear step-by-step instructions, no time pressure and no fear of breaking anything.'
					)}
				</p>
			</section>

			<section aria-labelledby="about-safety">
				<h2 id="about-safety" class="flex items-center gap-3 text-2xl font-bold">
					<ShieldCheck class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Μαθαίνετε με ασφάλεια', 'Learn safely')}
				</h2>
				<p class="mt-3">
					{localize(
						'Τα μαθήματα και οι προσομοιώσεις (τράπεζα, δημόσιες υπηρεσίες, υγεία) είναι ασφαλή περιβάλλοντα εξάσκησης. Το έργο δεν θα σας ζητήσει ποτέ πραγματικούς κωδικούς, PIN τράπεζας ή αριθμούς κάρτας.',
						'The lessons and simulations (banking, public services, health) are safe practice environments. This project will never ask you for real passwords, bank PINs or card numbers.'
					)}
				</p>
			</section>

			<section aria-labelledby="about-progress">
				<h2 id="about-progress" class="flex items-center gap-3 text-2xl font-bold">
					<Lock class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Η πρόοδός σας μένει στη συσκευή σας', 'Your progress stays on your device')}
				</h2>
				<p class="mt-3">
					{localize(
						'Δεν χρειάζεται να δημιουργήσετε λογαριασμό. Η πρόοδός σας και η επιλογή συσκευής αποθηκεύονται μόνο στον φυλλομετρητή της συσκευής σας (localStorage).',
						'You do not need to create an account. Your progress and device choice are stored only in your device’s browser (localStorage).'
					)}
				</p>
			</section>

			<section
				aria-labelledby="about-support"
				class="shadow-soft rounded-2xl border border-hairline bg-card p-6"
			>
				<h2 id="about-support" class="flex items-center gap-3 text-2xl font-bold">
					<Heart class="size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
					{localize('Ανοιχτός κώδικας και υποστήριξη', 'Open source and support')}
				</h2>
				<p class="mt-3">
					{localize(
						'Ο κώδικας του έργου είναι ελεύθερα διαθέσιμος στο GitHub. Αν σας φάνηκε χρήσιμο, μπορείτε να το στηρίξετε με μια ευγενική συνεισφορά.',
						'The source code is freely available on GitHub. If you found it useful, you can support the project with a kind contribution.'
					)}
				</p>
				<div class="mt-5 flex flex-wrap gap-3">
					<Button
						variant="outline"
						href={SITE_REPO_URL}
						target="_blank"
						rel="noopener noreferrer"
						class="min-h-12 gap-2 rounded-full px-5 text-base"
					>
						<Github class="size-5" strokeWidth={1.75} aria-hidden="true" />
						GitHub
					</Button>
					<Button
						type="button"
						onclick={() => (supportOpen = true)}
						class="min-h-12 gap-2 rounded-full bg-rose-600 px-5 text-base text-white hover:bg-rose-700"
					>
						<Heart class="size-5 fill-current" strokeWidth={1.75} aria-hidden="true" />
						{localize('Πες ευχαριστώ', 'Say thank you')}
					</Button>
				</div>
			</section>
		</div>
	</div>
</main>

<SupportModal bind:open={supportOpen} />
