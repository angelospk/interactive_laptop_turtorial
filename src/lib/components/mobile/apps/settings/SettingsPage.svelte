<script lang="ts">
	import type { MobileSimConfig } from '$lib/lessons/mobileSim';
	import Check from '@lucide/svelte/icons/check';
	import Wifi from '@lucide/svelte/icons/wifi';
	import Lock from '@lucide/svelte/icons/lock';
	import Headphones from '@lucide/svelte/icons/headphones';
	import Car from '@lucide/svelte/icons/car';
	import { cn } from '$lib/utils';
	import { localize } from '$lib/i18n/ui';
	import type { MobileVariant } from '$lib/lessons/mobileSim';
	import type {
		LocationAccess,
		PhoneFontSize,
		PhoneState,
		RingMode
	} from '../../phoneState.svelte';
	import { CARD, FOCUS, NOTE, pageTitle, type SettingsPageId } from './kit';
	import SettingsRow from './SettingsRow.svelte';
	import SettingsSwitch from './SettingsSwitch.svelte';
	import SettingsSlider from './SettingsSlider.svelte';
	import SettingsChoices from './SettingsChoices.svelte';

	/**
	 * The inside of every Settings screen. Controls write the shared phone state;
	 * whatever cannot be seen on the phone itself is said through `say`. Only the
	 * four lesson settings emit events (see MobileSettingsApp).
	 */
	let {
		coach,
		page,
		variant,
		phone,
		wifiNetworks,
		onEvent,
		go,
		say
	}: {
		coach?: MobileSimConfig;
		page: SettingsPageId;
		variant: MobileVariant;
		phone: PhoneState;
		wifiNetworks: string[];
		onEvent: (action: string, data?: Record<string, unknown>) => void;
		go: (id: SettingsPageId) => void;
		/** Shows a message that stays until the next change or page. */
		say: (text: string) => void;
	} = $props();

	const isIos = $derived(variant === 'ios');
	const on = localize('ενεργό', 'on');
	const off = localize('κλειστό', 'off');
	const report = (what: string, value: boolean) => say(`${what}: ${value ? on : off}.`);

	const SIZES: { id: PhoneFontSize; label: string; class: string }[] = [
		{ id: 'small', label: localize('Μικρά', 'Small'), class: 'text-sm' },
		{ id: 'medium', label: localize('Μεσαία', 'Medium'), class: 'text-base' },
		{ id: 'large', label: localize('Μεγάλα', 'Large'), class: 'text-xl' }
	];
	function setSize(size: PhoneFontSize) {
		phone.fontSize = size;
		onEvent('mobile-font-size-set', { size });
	}

	function connect(ssid: string) {
		phone.connect(ssid);
		say(localize(`Συνδέθηκε στο «${ssid}».`, `Connected to “${ssid}”.`));
		onEvent('mobile-wifi-connected', { ssid });
	}
	function disconnect() {
		const ssid = phone.connectedSsid;
		phone.connectedSsid = null;
		say(
			localize(
				`Αποσυνδέθηκες από το «${ssid}». Πάτησε το όνομά του για να ξανασυνδεθείς.`,
				`Disconnected from “${ssid}”. Tap its name to connect again.`
			)
		);
	}

	const DEVICES = [
		{ id: 'headphones', label: localize('Ακουστικά', 'Headphones'), icon: Headphones },
		{ id: 'car', label: localize('Αυτοκίνητο', 'Car'), icon: Car }
	];
	function pair(id: string, label: string) {
		const joined = phone.bluetoothDevice !== id;
		phone.bluetoothDevice = joined ? id : null;
		say(
			joined
				? localize(`Συνδέθηκε: ${label}.`, `Connected: ${label}.`)
				: localize(`Αποσυνδέθηκε: ${label}.`, `Disconnected: ${label}.`)
		);
	}

	const RING: { id: RingMode; label: string; effect: string }[] = [
		{
			id: 'sound',
			label: localize('Κουδουνίζει', 'Ring'),
			effect: localize('Το κινητό θα κουδουνίζει κανονικά.', 'The phone will ring normally.')
		},
		{
			id: 'vibrate',
			label: localize('Μόνο δόνηση', 'Vibrate only'),
			effect: localize(
				'Το κινητό μόνο θα δονείται. Το δείχνει και το εικονίδιο δίπλα στην ώρα ή στη μπαταρία.',
				'The phone will only vibrate. An icon next to the clock or battery shows it.'
			)
		},
		{
			id: 'silent',
			label: localize('Σίγαση', 'Silent'),
			effect: localize(
				'Το κινητό δεν θα ακούγεται. Μπορεί να χάσεις κλήσεις.',
				'The phone will make no sound. You may miss calls.'
			)
		}
	];
	const RINGTONES = [
		{ id: 'classic', label: localize('Κλασικό κουδούνι', 'Classic bell') },
		{ id: 'piano', label: localize('Πιάνο', 'Piano') },
		{ id: 'birds', label: localize('Πουλιά', 'Birds') }
	];
	const SLEEP = [
		{ id: 30, label: localize('30 δευτερόλεπτα', '30 seconds') },
		{ id: 60, label: localize('1 λεπτό', '1 minute') },
		{ id: 120, label: localize('2 λεπτά', '2 minutes') },
		{ id: 300, label: localize('5 λεπτά', '5 minutes') }
	];
	const ALERTS: { id: keyof PhoneState['alerts']; label: string }[] = [
		{ id: 'phone', label: localize('Τηλέφωνο', 'Phone') },
		{ id: 'messages', label: localize('Μηνύματα', 'Messages') },
		{ id: 'viber', label: 'Viber' },
		{ id: 'store', label: localize('Κατάστημα εφαρμογών', 'App store') }
	];
	const LOCKS: { id: PhoneState['screenLock']; label: string }[] = [
		{ id: 'pin', label: localize('Κωδικός με αριθμούς (PIN)', 'Number code (PIN)') },
		{ id: 'pattern', label: localize('Σχέδιο με το δάχτυλο', 'Pattern') },
		{ id: 'none', label: localize('Χωρίς κλείδωμα', 'No lock') }
	];
	// Apple phones have no pattern lock.
	const locks = $derived(isIos ? LOCKS.filter((l) => l.id !== 'pattern') : LOCKS);
	const biometric = $derived(isIos ? 'Face ID' : localize('Δακτυλικό αποτύπωμα', 'Fingerprint'));
	const ACCESS: { id: LocationAccess; label: string }[] = [
		{ id: 'using', label: localize('Μόνο όταν την έχω ανοιχτή', 'Only while using the app') },
		{ id: 'always', label: localize('Πάντα', 'Always') },
		{ id: 'never', label: localize('Ποτέ', 'Never') }
	];
	const LOCATION_APPS: { id: keyof PhoneState['locationAccess']; label: string }[] = [
		{ id: 'maps', label: localize('Χάρτες', 'Maps') },
		{ id: 'camera', label: localize('Κάμερα', 'Camera') },
		{ id: 'store', label: localize('Κατάστημα εφαρμογών', 'App store') }
	];

	const USED = $derived([
		{ label: localize('Φωτογραφίες και βίντεο', 'Photos & videos'), gb: 21, tint: 'bg-rose-500' },
		{ label: localize('Εφαρμογές', 'Apps'), gb: 14, tint: 'bg-blue-500' },
		{ label: localize('Σύστημα', 'System'), gb: 12, tint: 'bg-slate-400' },
		{
			label: localize('Προσωρινά αρχεία', 'Temporary files'),
			gb: phone.tempFilesCleared ? 0 : 2,
			tint: 'bg-amber-400'
		}
	]);
	const usedGb = $derived(USED.reduce((sum, u) => sum + u.gb, 0));
	const dark = $derived(
		isIos
			? localize('Σκούρη εμφάνιση', 'Dark appearance')
			: variant === 'android'
				? localize('Σκούρο θέμα', 'Dark theme')
				: localize('Σκούρα λειτουργία', 'Dark mode')
	);
	const MODEL = $derived(
		{ ios: 'iPhone', samsung: 'Samsung Galaxy', xiaomi: 'Xiaomi', android: 'Android' }[variant]
	);

	let asking = $state(false);
	function resetAll() {
		phone.reset();
		asking = false;
		say(
			localize(
				'Έγινε. Όλες οι ρυθμίσεις είναι όπως στην αρχή.',
				'Done. All settings are as they were at the start.'
			)
		);
	}
	const button = cn(
		'phone-text flex min-h-[52px] w-full items-center justify-center rounded-full px-4 py-2 text-center font-semibold',
		FOCUS
	);
	const primary = cn(button, 'bg-[var(--s-accent)] text-white');
	const quiet = cn(button, 'bg-[var(--s-soft)] text-[var(--s-ink)]');
</script>

{#snippet note(text: string)}
	<p class={cn(NOTE, 'px-[calc(var(--s-gap)+1rem)]')}>{text}</p>
{/snippet}

{#snippet heading(text: string)}
	<h3 class={cn(NOTE, 'px-[calc(var(--s-gap)+1rem)] pt-2 font-medium')}>{text}</h3>
{/snippet}

{#snippet link(id: SettingsPageId, value = '')}
	<SettingsRow {id} label={pageTitle(id, variant)} {value} {variant} onclick={() => go(id)} />
{/snippet}

{#snippet fact(label: string, value: string)}
	<div class="flex min-h-[52px] flex-wrap items-center justify-between gap-x-3 px-4 py-2.5">
		<dt class="phone-text text-[var(--s-ink)]">{label}</dt>
		<dd class="phone-text text-[var(--s-muted)] tabular-nums">{value}</dd>
	</div>
{/snippet}

{#if page === 'font'}
	<p
		class={cn(
			CARD,
			'phone-text px-4 py-4 leading-snug text-[var(--s-ink)]',
			phone.boldText && 'font-bold'
		)}
	>
		{localize('Έτσι θα φαίνονται τα γράμματα.', 'This is how the text will look.')}
	</p>
	<SettingsChoices
		coachId={coach?.targetSize}
		options={SIZES}
		value={phone.fontSize}
		onpick={setSize}
	/>
	<div class={CARD}>{@render boldSwitch()}</div>
{:else if page === 'wifi'}
	<div class={CARD}>
		<SettingsSwitch
			label="Wi-Fi"
			name={localize('Wi-Fi ενεργό', 'Wi-Fi on')}
			coachHint={coach && !phone.wifiOn
				? localize('Ανοίξτε το Wi-Fi.', 'Turn on Wi-Fi.')
				: undefined}
			on={phone.wifiOn}
			onflip={(v) => {
				phone.setWifi(v);
				report('Wi-Fi', v);
			}}
		/>
	</div>
	{#if phone.wifiOn}
		{@render heading(localize('Διαθέσιμα δίκτυα', 'Available networks'))}
		<ul class={CARD}>
			{#each wifiNetworks as ssid (ssid)}
				{@const joined = phone.connectedSsid === ssid}
				<li>
					<button
						type="button"
						data-coach={coach?.targetSsid === ssid
							? localize('Συνδεθείτε σε αυτό το δίκτυο.', 'Connect to this network.')
							: undefined}
						onclick={() => connect(ssid)}
						aria-label={`${localize('Σύνδεση στο δίκτυο', 'Connect to')} ${ssid}`}
						data-guide={`phone-wifi-${ssid}`}
						class={cn(
							'flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-left active:bg-[var(--s-soft)]',
							FOCUS
						)}
					>
						<Wifi
							class={cn(
								'h-5 w-5 shrink-0',
								joined ? 'text-[var(--s-link)]' : 'text-[var(--s-muted)]'
							)}
							aria-hidden="true"
						/>
						<span class="min-w-0 flex-1">
							<span
								class="phone-text block leading-tight font-medium break-words text-[var(--s-ink)]"
								>{ssid}</span
							>
							{#if joined}<span class={cn(NOTE, 'block')}
									>{localize('Συνδεδεμένο', 'Connected')}</span
								>{/if}
						</span>
						{#if joined}<Check
								class="h-6 w-6 shrink-0 text-[var(--s-link)]"
								aria-hidden="true"
							/>{:else}<Lock
								class="h-4 w-4 shrink-0 text-[var(--s-muted)]"
								aria-hidden="true"
							/>{/if}
					</button>
				</li>
			{:else}
				<li class={cn(NOTE, 'px-4 py-5 text-center')}>
					{localize('Δεν βρέθηκαν δίκτυα εδώ κοντά.', 'No networks found nearby.')}
				</li>
			{/each}
		</ul>
		{#if phone.connectedSsid}
			<div class="px-[var(--s-gap)]">
				<button type="button" onclick={disconnect} class={quiet}
					>{localize('Αποσύνδεση', 'Disconnect')}</button
				>
			</div>
		{/if}
		{@render note(
			localize(
				'Σε ξένο Wi-Fi, όπως σε καφετέρια, μην ανοίγεις την τράπεζά σου.',
				'On someone else’s Wi-Fi, such as a café’s, do not open your bank.'
			)
		)}
	{:else}
		{@render note(
			localize(
				'Το Wi-Fi είναι κλειστό. Άνοιξε τον διακόπτη για να δεις τα δίκτυα.',
				'Wi-Fi is off. Turn on the switch to see the networks.'
			)
		)}
	{/if}
{:else if page === 'bluetooth'}
	<div class={CARD}>
		<SettingsSwitch
			label="Bluetooth"
			on={phone.bluetoothOn}
			onflip={(v) => {
				phone.setBluetooth(v);
				report('Bluetooth', v);
			}}
		/>
	</div>
	{#if phone.bluetoothOn}
		{@render heading(localize('Οι συσκευές μου', 'My devices'))}
		<ul class={CARD}>
			{#each DEVICES as d (d.id)}
				{@const joined = phone.bluetoothDevice === d.id}
				<li>
					<button
						type="button"
						aria-pressed={joined}
						onclick={() => pair(d.id, d.label)}
						class={cn(
							'flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-left active:bg-[var(--s-soft)]',
							FOCUS
						)}
					>
						<d.icon class="h-6 w-6 shrink-0 text-[var(--s-muted)]" aria-hidden="true" />
						<span class="min-w-0 flex-1">
							<span class="phone-text block leading-tight text-[var(--s-ink)]">{d.label}</span>
							<span class={cn(NOTE, 'block')}
								>{joined
									? localize('Συνδεδεμένη', 'Connected')
									: localize('Πάτησε για σύνδεση', 'Tap to connect')}</span
							>
						</span>
						{#if joined}<Check
								class="h-6 w-6 shrink-0 text-[var(--s-link)]"
								aria-hidden="true"
							/>{/if}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
	{@render note(
		localize(
			'Το Bluetooth συνδέει χωρίς καλώδιο ακουστικά, ηχεία και το αυτοκίνητο.',
			'Bluetooth connects headphones, speakers and your car without a cable.'
		)
	)}
{:else if page === 'network'}
	<div class={CARD}>
		{#if !isIos}
			<SettingsSwitch
				label={localize('Λειτουργία πτήσης', 'Airplane mode')}
				note={localize('Κόβει κλήσεις, Wi-Fi και Bluetooth.', 'Cuts calls, Wi-Fi and Bluetooth.')}
				on={phone.airplaneMode}
				onflip={(v) => {
					phone.setAirplane(v);
					report(localize('Λειτουργία πτήσης', 'Airplane mode'), v);
				}}
			/>
		{/if}
		<SettingsSwitch
			label={localize('Δεδομένα κινητής', 'Mobile data')}
			note={localize(
				'Ίντερνετ από την κάρτα SIM, όταν δεν έχεις Wi-Fi.',
				'Internet from your SIM card when you have no Wi-Fi.'
			)}
			on={phone.mobileData}
			onflip={(v) => {
				phone.mobileData = v;
				say(
					v
						? localize(
								'Έχεις ίντερνετ και έξω από το σπίτι.',
								'You have internet away from home too.'
							)
						: localize(
								'Έξω από το σπίτι δεν θα έχεις ίντερνετ. Οι κλήσεις δουλεύουν.',
								'You will have no internet away from home. Calls still work.'
							)
				);
			}}
		/>
		<SettingsSwitch
			label={localize('Περιαγωγή', 'Data roaming')}
			note={localize(
				'Ίντερνετ στο εξωτερικό. Εκτός Ευρωπαϊκής Ένωσης μπορεί να χρεωθείς πολύ.',
				'Internet abroad. Outside the European Union it can cost a lot.'
			)}
			on={phone.roaming}
			onflip={(v) => {
				phone.roaming = v;
				report(localize('Περιαγωγή', 'Data roaming'), v);
			}}
		/>
	</div>
{:else if page === 'night'}
	<div class={CARD}>
		<SettingsSwitch
			label={localize('Νυχτερινή λειτουργία', 'Night mode')}
			note={localize(
				'Ζεσταίνει τα χρώματα το βράδυ για να ξεκουράζονται τα μάτια σου.',
				'Warms the colours at night so your eyes can rest.'
			)}
			coachHint={coach
				? localize('Πατήστε τη νυχτερινή λειτουργία.', 'Toggle night mode.')
				: undefined}
			on={phone.nightMode}
			onflip={(v) => {
				phone.nightMode = v;
				onEvent('mobile-night-mode-set', { on: v });
			}}
		/>
		{#if phone.nightMode}
			<SettingsSlider
				label={localize('Πόσο ζεστά χρώματα', 'How warm')}
				value={phone.warmth}
				min={10}
				onset={(v) => (phone.warmth = v)}
			/>
		{/if}
		<SettingsSwitch
			label={localize('Μόνη της κάθε βράδυ', 'By itself every night')}
			note={localize('Από τη δύση ως την ανατολή του ήλιου.', 'From sunset to sunrise.')}
			on={phone.nightAuto}
			onflip={(v) => {
				phone.nightAuto = v;
				say(
					v
						? localize('Θα ανοίγει με τη δύση του ήλιου.', 'It will turn on at sunset.')
						: localize('Θα την ανοίγεις όποτε θέλεις.', 'You will turn it on when you want.')
				);
			}}
		/>
	</div>
{:else if page === 'display'}
	<div class={CARD}>
		<SettingsSlider
			label={localize('Φωτεινότητα', 'Brightness')}
			value={phone.brightness}
			min={10}
			onset={(v) => (phone.brightness = v)}
		/>
	</div>
	<div class={CARD}>
		<SettingsSwitch
			label={dark}
			note={localize(
				'Άσπρα γράμματα σε μαύρο. Στην εξάσκηση αλλάζουν μόνο οι Ρυθμίσεις.',
				'White letters on black. In this practice only Settings changes.'
			)}
			on={phone.darkMode}
			onflip={(v) => {
				phone.darkMode = v;
				report(dark, v);
			}}
		/>
		<SettingsSwitch
			label={localize('Αυτόματη περιστροφή', 'Auto-rotate')}
			note={localize(
				'Η οθόνη γυρίζει όταν γυρίζεις το κινητό.',
				'The screen turns when you turn the phone.'
			)}
			on={!phone.rotationLock}
			onflip={(v) => {
				phone.rotationLock = !v;
				report(localize('Αυτόματη περιστροφή', 'Auto-rotate'), v);
			}}
		/>
	</div>
	<div class={CARD}>
		{@render link('font', SIZES.find((s) => s.id === phone.fontSize)?.label)}
		{@render link('night')}
		{@render link('sleep', SLEEP.find((s) => s.id === phone.sleepAfter)?.label)}
	</div>
{:else if page === 'sleep'}
	{@render note(
		localize(
			'Η οθόνη σβήνει μόνη της όταν δεν την αγγίζεις. Αν σβήνει πολύ γρήγορα, διάλεξε περισσότερο χρόνο.',
			'The screen goes off by itself when you do not touch it. If that is too soon, choose a longer time.'
		)
	)}
	<SettingsChoices
		options={SLEEP}
		value={phone.sleepAfter}
		onpick={(id) => {
			phone.sleepAfter = id;
			say(
				localize(
					`Θα σβήνει μετά από ${SLEEP.find((s) => s.id === id)?.label}.`,
					`It will go off after ${SLEEP.find((s) => s.id === id)?.label}.`
				)
			);
		}}
	/>
{:else if page === 'sound'}
	<SettingsChoices
		heading={localize('Όταν σε καλούν', 'When someone calls')}
		options={RING}
		value={phone.ringMode}
		onpick={(id) => {
			phone.ringMode = id;
			say(RING.find((r) => r.id === id)?.effect ?? '');
		}}
	/>
	<div class={CARD}>
		{#if phone.ringMode === 'sound'}
			<SettingsSlider
				label={localize('Ένταση κουδουνιού', 'Ring volume')}
				value={phone.ringVolume}
				onset={(v) => (phone.ringVolume = v)}
			/>
		{/if}
		<SettingsSlider
			label={localize('Ένταση ήχου', 'Volume')}
			value={phone.volume}
			onset={(v) => (phone.volume = v)}
		/>
	</div>
	{@render note(
		localize(
			'Η «Ένταση ήχου» αφορά βίντεο και μουσική. Το κουδούνι έχει δική του.',
			'“Volume” is for videos and music. The ringer has its own.'
		)
	)}
	<div class={CARD}>
		{@render link('ringtone', RINGTONES.find((r) => r.id === phone.ringtone)?.label)}
	</div>
{:else if page === 'ringtone'}
	<SettingsChoices
		options={RINGTONES}
		value={phone.ringtone}
		onpick={(id) => {
			phone.ringtone = id;
			say(
				localize(
					`Διάλεξες: ${RINGTONES.find((r) => r.id === id)?.label}.`,
					`You chose: ${RINGTONES.find((r) => r.id === id)?.label}.`
				)
			);
		}}
	/>
	{@render note(
		localize(
			'Στο δικό σου κινητό θα τον ακούσεις μόλις τον πατήσεις. Στην εξάσκηση δεν παίζει ήχος.',
			'On your own phone you hear it as soon as you tap it. This practice plays no sound.'
		)
	)}
{:else if page === 'notifications'}
	<div class={CARD}>
		<SettingsSwitch
			label={localize('Μην ενοχλείτε', 'Do Not Disturb')}
			note={localize(
				'Κρατά τις ειδοποιήσεις χωρίς ήχο. Βλέπεις ένα φεγγάρι πάνω.',
				'Keeps notifications quiet. You see a moon at the top.'
			)}
			on={phone.doNotDisturb}
			onflip={(v) => {
				phone.doNotDisturb = v;
				report(localize('Μην ενοχλείτε', 'Do Not Disturb'), v);
			}}
		/>
		<SettingsSwitch
			label={localize('Κείμενο στην κλειδωμένη οθόνη', 'Text on the lock screen')}
			note={phone.lockScreenPreview
				? localize(
						'Όποιος πιάσει το κινητό διαβάζει τα μηνύματά σου.',
						'Anyone who picks up the phone can read your messages.'
					)
				: localize(
						'Φαίνεται ότι ήρθε μήνυμα, όχι τι γράφει.',
						'It shows that a message came, not what it says.'
					)}
			on={phone.lockScreenPreview}
			onflip={(v) => {
				phone.lockScreenPreview = v;
				report(localize('Κείμενο στην κλειδωμένη οθόνη', 'Text on the lock screen'), v);
			}}
		/>
	</div>
	{@render heading(localize('Ποιες εφαρμογές σε ειδοποιούν', 'Which apps notify you'))}
	<div class={CARD}>
		{#each ALERTS as a (a.id)}
			<SettingsSwitch
				label={a.label}
				on={phone.alerts[a.id]}
				onflip={(v) => {
					phone.alerts[a.id] = v;
					say(
						v
							? localize(
									`Θα σε ειδοποιεί η εφαρμογή «${a.label}».`,
									`The “${a.label}” app will notify you.`
								)
							: localize(
									`Η εφαρμογή «${a.label}» δεν θα σε ειδοποιεί. Την ανοίγεις εσύ για να δεις τα νέα.`,
									`The “${a.label}” app will not notify you. Open it yourself to see what is new.`
								)
					);
				}}
			/>
		{/each}
	</div>
{:else if page === 'find'}
	<div class={CARD}>
		<SettingsSwitch
			label={localize('Εύρεση συσκευής', 'Find device')}
			note={localize(
				'Αν χαθεί το κινητό, μπορείς να το βρεις από άλλη συσκευή. Καλό είναι να είναι ενεργή.',
				'If you lose your phone, you can find it from another device. It is best to keep it on.'
			)}
			coachHint={coach
				? localize('Πατήστε την εύρεση συσκευής.', 'Toggle Find device.')
				: undefined}
			on={phone.findDevice}
			onflip={(v) => {
				phone.findDevice = v;
				onEvent('mobile-find-device-set', { on: v });
			}}
		/>
		{#if phone.findDevice}
			<SettingsSwitch
				label={localize('Αποστολή τελευταίας θέσης', 'Send last location')}
				note={localize(
					'Λίγο πριν αδειάσει η μπαταρία, το κινητό στέλνει πού βρίσκεται.',
					'Just before the battery runs out, the phone sends where it is.'
				)}
				on={phone.lastLocation}
				onflip={(v) => {
					phone.lastLocation = v;
					report(localize('Αποστολή τελευταίας θέσης', 'Send last location'), v);
				}}
			/>
		{/if}
	</div>
{:else if page === 'security'}
	<SettingsChoices
		heading={localize('Κλείδωμα οθόνης', 'Screen lock')}
		options={locks}
		value={phone.screenLock}
		onpick={(id) => {
			phone.screenLock = id;
			say(
				id === 'none'
					? localize(
							'Χωρίς κλείδωμα, όποιος βρει το κινητό το ανοίγει. Καλύτερα βάλε κωδικό.',
							'With no lock, anyone who finds the phone can open it. A code is better.'
						)
					: localize(
							'Το κινητό ανοίγει μόνο από εσένα. Στην εξάσκηση δεν ζητά κωδικό.',
							'Only you can open the phone. This practice never asks for a code.'
						)
			);
		}}
	/>
	<div class={CARD}>
		{#if phone.screenLock !== 'none'}
			<SettingsSwitch
				label={biometric}
				note={isIos
					? localize('Ανοίγει όταν το κοιτάς.', 'Opens when you look at it.')
					: localize('Ανοίγει με το δάχτυλό σου.', 'Opens with your finger.')}
				on={phone.biometrics}
				onflip={(v) => {
					phone.biometrics = v;
					report(biometric, v);
				}}
			/>
		{/if}
		{@render link(
			'location',
			phone.locationOn ? localize('Ενεργή', 'On') : localize('Κλειστή', 'Off')
		)}
	</div>
	{@render note(
		localize(
			'Ο κωδικός σου είναι μόνο δικός σου. Ούτε τράπεζα ούτε εταιρεία θα σου τον ζητήσει στο τηλέφωνο.',
			'Your code is yours alone. No bank or company will ask for it on the phone.'
		)
	)}
{:else if page === 'location'}
	<div class={CARD}>
		<SettingsSwitch
			label={localize('Τοποθεσία', 'Location')}
			note={localize(
				'Δείχνει στις εφαρμογές πού βρίσκεσαι, όπως στους Χάρτες.',
				'Tells apps such as Maps where you are.'
			)}
			on={phone.locationOn}
			onflip={(v) => {
				phone.locationOn = v;
				report(localize('Τοποθεσία', 'Location'), v);
			}}
		/>
	</div>
	{#if phone.locationOn}
		{#each LOCATION_APPS as app (app.id)}
			<SettingsChoices
				heading={app.label}
				options={ACCESS}
				value={phone.locationAccess[app.id]}
				onpick={(id) => {
					phone.locationAccess[app.id] = id;
					say(`${app.label}: ${ACCESS.find((a) => a.id === id)?.label}.`);
				}}
			/>
		{/each}
	{/if}
{:else if page === 'emergency'}
	<div class={CARD}>
		<div class="space-y-1 px-4 py-4 text-[var(--s-ink)]">
			<p class="text-[32px] leading-none font-bold tabular-nums">112</p>
			<p class="phone-text leading-snug">
				{localize(
					'Ένας αριθμός για κάθε ανάγκη: ασθενοφόρο, αστυνομία, πυροσβεστική. Χωρίς χρέωση.',
					'One number for every emergency: ambulance, police, fire. Free of charge.'
				)}
			</p>
		</div>
		<p class={cn(NOTE, 'px-4 py-3')}>
			{isIos
				? localize(
						'Στο iPhone: κράτα μαζί το πλαϊνό κουμπί και ένα κουμπί έντασης μέχρι να δεις «SOS έκτακτης ανάγκης».',
						'On iPhone: hold the side button and a volume button together until you see “Emergency SOS”.'
					)
				: localize(
						'Στα περισσότερα Android: πάτησε πέντε φορές γρήγορα το κουμπί λειτουργίας.',
						'On most Android phones: press the power button five times quickly.'
					)}
		</p>
	</div>
	<div class={CARD}>
		<SettingsSwitch
			label={localize('Ιατρικά στοιχεία στο κλείδωμα', 'Medical info on the lock screen')}
			note={localize(
				'Ο γιατρός βλέπει φάρμακα και αλλεργίες χωρίς τον κωδικό σου.',
				'A doctor can see medicines and allergies without your code.'
			)}
			on={phone.emergencyInfo}
			onflip={(v) => {
				phone.emergencyInfo = v;
				report(localize('Ιατρικά στοιχεία στο κλείδωμα', 'Medical info on the lock screen'), v);
			}}
		/>
	</div>
	{@render note(
		localize(
			'Είναι προσομοίωση: από εδώ δεν γίνεται καμία κλήση.',
			'This is a simulation: no call is made from here.'
		)
	)}
{:else if page === 'accessibility'}
	{@render heading(localize('Για να βλέπεις καλύτερα', 'To see better'))}
	<div class={CARD}>
		{@render link('font', SIZES.find((s) => s.id === phone.fontSize)?.label)}
		{@render boldSwitch()}
		<SettingsSwitch
			label={localize('Έντονη αντίθεση', 'High contrast')}
			note={localize('Τα γράμματα ξεχωρίζουν πιο πολύ.', 'Letters stand out more.')}
			on={phone.highContrast}
			onflip={(v) => {
				phone.highContrast = v;
				report(localize('Έντονη αντίθεση', 'High contrast'), v);
			}}
		/>
		<SettingsSwitch
			label={localize('Λιγότερη κίνηση', 'Reduce motion')}
			note={localize('Οι οθόνες αλλάζουν χωρίς εφέ.', 'Screens change without effects.')}
			on={phone.reduceMotion}
			onflip={(v) => {
				phone.reduceMotion = v;
				report(localize('Λιγότερη κίνηση', 'Reduce motion'), v);
			}}
		/>
		{@render link('reader')}
	</div>
	{@render heading(localize('Για να μη χάνεις κλήσεις', 'To avoid missing calls'))}
	<div class={CARD}>
		<SettingsSwitch
			label={localize('Αναβοσβήνει το φλας', 'Flash the light')}
			note={localize(
				'Το φως της κάμερας αναβοσβήνει όταν σε καλούν.',
				'The camera light flashes when someone calls.'
			)}
			on={phone.flashAlerts}
			onflip={(v) => {
				phone.flashAlerts = v;
				report(localize('Φλας στις κλήσεις', 'Flash for calls'), v);
			}}
		/>
	</div>
{:else if page === 'reader'}
	<div class={cn(CARD, 'phone-text space-y-3 divide-y-0 p-4 leading-snug text-[var(--s-ink)]')}>
		<p>
			{localize(
				`Το ${pageTitle('reader', variant)} διαβάζει δυνατά ό,τι αγγίζεις. Είναι για ανθρώπους που δεν βλέπουν την οθόνη.`,
				`${pageTitle('reader', variant)} reads aloud whatever you touch. It is for people who cannot see the screen.`
			)}
		</p>
		<p>
			{localize(
				'Αλλάζει και τις κινήσεις: ένα πάτημα διαλέγει, δύο γρήγορα πατήματα ανοίγουν. Αν ανοίξει κατά λάθος στο κινητό σου, πάτησε τον διακόπτη του μία φορά και μετά δύο φορές γρήγορα.',
				'It also changes the gestures: one tap selects, two quick taps open. If it turns on by accident on your phone, tap its switch once, then twice quickly.'
			)}
		</p>
		<p class="text-[var(--s-muted)]">
			{localize('Στην εξάσκηση μένει κλειστό.', 'It stays off in this practice.')}
		</p>
	</div>
{:else if page === 'easy'}
	<div class={CARD}>
		<SettingsSwitch
			label={pageTitle('easy', variant)}
			note={localize(
				'Πιο μεγάλα εικονίδια και γράμματα στο κινητό.',
				'Bigger icons and letters across the phone.'
			)}
			on={phone.easyMode}
			onflip={(v) => {
				phone.easyMode = v;
				say(
					v
						? localize(
								'Γύρισε στην αρχική οθόνη για να δεις τα μεγάλα εικονίδια.',
								'Go to the home screen to see the big icons.'
							)
						: localize('Η αρχική οθόνη είναι όπως πριν.', 'The home screen is as it was.')
				);
			}}
		/>
	</div>
{:else if page === 'battery'}
	<div class={cn(CARD, 'divide-y-0 p-4')}>
		<p class="text-[40px] leading-none font-semibold text-[var(--s-ink)] tabular-nums">
			{phone.batteryPercent}%
		</p>
		<div class="mt-3 h-4 overflow-hidden rounded-full bg-[var(--s-soft)]" aria-hidden="true">
			<div class="h-full rounded-full bg-[#2f9e44]" style:width="{phone.batteryPercent}%"></div>
		</div>
	</div>
	<div class={CARD}>
		<SettingsSwitch
			label={localize('Εξοικονόμηση μπαταρίας', 'Battery saver')}
			note={localize(
				'Κρατά περισσότερο, αλλά τα νέα έρχονται πιο αργά.',
				'Lasts longer, but updates arrive more slowly.'
			)}
			on={phone.batterySaver}
			onflip={(v) => {
				phone.batterySaver = v;
				report(localize('Εξοικονόμηση μπαταρίας', 'Battery saver'), v);
			}}
		/>
		<SettingsSwitch
			label={localize('Ποσοστό μπαταρίας πάνω', 'Percentage at the top')}
			note={localize('Ο αριθμός στην πάνω γραμμή.', 'The number in the top bar.')}
			on={phone.batteryPercentShown}
			onflip={(v) => {
				phone.batteryPercentShown = v;
				report(localize('Ποσοστό μπαταρίας', 'Battery percentage'), v);
			}}
		/>
	</div>
	{@render note(
		localize(
			'Φόρτισέ το όποτε θέλεις. Δεν χρειάζεται να αδειάσει πρώτα.',
			'Charge it whenever you like. It does not need to run out first.'
		)
	)}
{:else if page === 'storage'}
	<div class={cn(CARD, 'divide-y-0 p-4')}>
		<p class="phone-text font-semibold text-[var(--s-ink)] tabular-nums [--phone-text-size:18px]">
			{localize(`${usedGb} από 128 GB γεμάτα`, `${usedGb} of 128 GB used`)}
		</p>
		<div class="mt-3 flex h-4 overflow-hidden rounded-full bg-[var(--s-soft)]" aria-hidden="true">
			{#each USED as u (u.label)}<div
					class={u.tint}
					style:width="{(u.gb / 128) * 100}%"
				></div>{/each}
		</div>
		<dl class="mt-3 space-y-2">
			{#each USED as u (u.label)}
				<div class="flex items-center gap-2">
					<span class={cn('h-3 w-3 shrink-0 rounded-full', u.tint)} aria-hidden="true"></span>
					<dt class="phone-text flex-1 leading-tight text-[var(--s-ink)]">{u.label}</dt>
					<dd class="phone-text shrink-0 text-[var(--s-muted)] tabular-nums">{u.gb} GB</dd>
				</div>
			{/each}
		</dl>
	</div>
	{#if !phone.tempFilesCleared}
		<div class="px-[var(--s-gap)]">
			<button
				type="button"
				class={primary}
				onclick={() => {
					phone.tempFilesCleared = true;
					say(
						localize(
							'Ελευθερώθηκαν 2 GB. Οι φωτογραφίες σου είναι στη θέση τους.',
							'2 GB freed. Your photos are all still there.'
						)
					);
				}}>{localize('Καθαρισμός προσωρινών αρχείων', 'Clear temporary files')}</button
			>
		</div>
		{@render note(
			localize(
				'Δεν σβήνει φωτογραφίες, επαφές ή μηνύματα.',
				'It does not delete photos, contacts or messages.'
			)
		)}
	{/if}
{:else if page === 'account'}
	<div class={CARD}>
		<dl>
			{@render fact(
				localize('Όνομα', 'Name'),
				localize('Λογαριασμός εξάσκησης', 'Practice account')
			)}
		</dl>
		<SettingsSwitch
			label={localize('Αντίγραφα ασφαλείας', 'Backup')}
			note={localize(
				'Αν αλλάξεις ή χάσεις κινητό, οι φωτογραφίες και οι επαφές σου επιστρέφουν.',
				'If you change or lose your phone, your photos and contacts come back.'
			)}
			on={phone.backup}
			onflip={(v) => {
				phone.backup = v;
				report(localize('Αντίγραφα ασφαλείας', 'Backup'), v);
			}}
		/>
	</div>
	{@render note(
		localize(
			'Γράψε σε χαρτί το email και τον κωδικό του λογαριασμού σου και φύλαξέ το στο σπίτι.',
			'Write your account email and password on paper and keep it at home.'
		)
	)}
{:else if page === 'general'}
	<div class={CARD}>
		{@render link('update')}
		{#if variant !== 'xiaomi'}{@render link('about')}{/if}
		{@render link('reset')}
	</div>
{:else if page === 'about'}
	<dl class={CARD}>
		{@render fact(localize('Συσκευή', 'Device'), MODEL)}
		{@render fact(
			localize('Αριθμός τηλεφώνου', 'Phone number'),
			localize('Αριθμός εξάσκησης', 'Practice number')
		)}
		{@render fact(localize('Χώρος', 'Storage'), '128 GB')}
		{@render fact(localize('Λογισμικό', 'Software'), localize('Ενημερωμένο', 'Up to date'))}
	</dl>
	{@render note(
		localize(
			'Εδώ βρίσκεις το μοντέλο σου όταν το ζητά ένας τεχνικός.',
			'This is where you find your model when a technician asks for it.'
		)
	)}
{:else if page === 'update'}
	<div class={CARD}>
		<SettingsSwitch
			label={localize('Αυτόματες ενημερώσεις', 'Automatic updates')}
			note={localize(
				'Γίνονται τη νύχτα, όταν το κινητό φορτίζει.',
				'They install at night while the phone charges.'
			)}
			on={phone.autoUpdate}
			onflip={(v) => {
				phone.autoUpdate = v;
				report(localize('Αυτόματες ενημερώσεις', 'Automatic updates'), v);
			}}
		/>
	</div>
	<div class="px-[var(--s-gap)]">
		<button
			type="button"
			class={primary}
			onclick={() => say(localize('Το κινητό σου είναι ενημερωμένο.', 'Your phone is up to date.'))}
			>{localize('Έλεγχος για ενημέρωση', 'Check for update')}</button
		>
	</div>
	{@render note(
		localize(
			'Οι αληθινές ενημερώσεις έρχονται από εδώ, ποτέ από σύνδεσμο σε μήνυμα.',
			'Real updates come from here, never from a link in a message.'
		)
	)}
{:else if page === 'reset'}
	<div class={cn(CARD, 'phone-text space-y-3 divide-y-0 p-4 leading-snug text-[var(--s-ink)]')}>
		<p>
			{localize(
				'Γυρίζει γράμματα, ήχους, οθόνη και Wi-Fi όπως ήταν στην αρχή.',
				'Puts letters, sounds, display and Wi-Fi back to how they were at the start.'
			)}
		</p>
		<p>
			{localize('Φωτογραφίες, επαφές και μηνύματα μένουν.', 'Photos, contacts and messages stay.')}
		</p>
	</div>
	<div class="space-y-3 px-[var(--s-gap)]">
		{#if asking}
			<p class="phone-text px-4 font-semibold text-[var(--s-ink)]">
				{localize('Να γίνει η επαναφορά;', 'Reset the settings?')}
			</p>
			<button type="button" class={quiet} onclick={() => (asking = false)}
				>{localize('Άκυρο', 'Cancel')}</button
			>
			<button type="button" class={primary} onclick={resetAll}
				>{localize('Ναι, επαναφορά', 'Yes, reset')}</button
			>
		{:else}
			<button type="button" class={primary} onclick={() => (asking = true)}
				>{localize('Επαναφορά τώρα', 'Reset now')}</button
			>
		{/if}
	</div>
{/if}

{#snippet boldSwitch()}
	<SettingsSwitch
		label={localize('Έντονα γράμματα', 'Bold text')}
		on={phone.boldText}
		onflip={(v) => {
			phone.boldText = v;
			report(localize('Έντονα γράμματα', 'Bold text'), v);
		}}
	/>
{/snippet}
