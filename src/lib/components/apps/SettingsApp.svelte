<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import {
		Wifi,
		Printer,
		Volume2,
		Monitor,
		Moon,
		Globe,
		AppWindow,
		Trash2,
		Box,
		Bluetooth,
		Sun,
		Accessibility,
		RefreshCw
	} from 'lucide-svelte';
	import { Switch } from '$lib/components/ui/switch';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import { toast } from 'svelte-sonner';
	import { osState } from '$lib/osState.svelte';
	import { localize } from '$lib/i18n/ui';

	import { getPracticeFeedback } from '$lib/lessons/practiceFeedback';
	const feedback = getPracticeFeedback();
	let {
		config = {},
		onAction,
		active = true
	} = $props<{
		active?: boolean;
		config?: {
			initialPage?: string;
			targetSsid?: string;
			requiredPassword?: string;
			goal?: string;
			targetAppId?: string;
			targetSetting?: string;
			uninstallId?: string;
		};
		onAction: (action: string, data?: Record<string, unknown>) => void;
	}>();

	/**
	 * A reassignable `$derived`: `initialPage` is the default, clicking a tab
	 * overrides it, and a NEW deep link (a different initialPage value) takes
	 * over again. The old prop->state `$effect` reset the learner to the initial
	 * page on every config object re-creation, so any tab they clicked snapped
	 * back on the next render (bd-cc7).
	 */
	let activeSection = $derived((config?.initialPage as string) || 'system');

	// `onOpen` is what a lesson hears when the learner opens that page.
	const SECTIONS = [
		{ id: 'system', label: localize('Σύστημα', 'System'), icon: Monitor, color: 'text-sky-600' },
		{
			id: 'network',
			label: localize('Δίκτυο & Internet', 'Network & Internet'),
			icon: Globe,
			color: 'text-cyan-600'
		},
		{
			id: 'devices',
			label: localize('Συσκευές', 'Devices'),
			icon: Printer,
			color: 'text-slate-600'
		},
		{ id: 'apps', label: localize('Εφαρμογές', 'Apps'), icon: AppWindow, color: 'text-indigo-600' },
		{
			id: 'bluetooth',
			label: 'Bluetooth',
			icon: Bluetooth,
			color: 'text-blue-600',
			onOpen: () => onAction('open-bluetooth-settings', {})
		},
		{
			id: 'display',
			label: localize('Οθόνη', 'Display'),
			icon: Sun,
			color: 'text-amber-600',
			onOpen: () => onAction('open-display-settings', {})
		},
		{
			id: 'accessibility',
			label: localize('Προσβασιμότητα', 'Accessibility'),
			icon: Accessibility,
			color: 'text-teal-600',
			onOpen: () => onAction('open-accessibility', {})
		},
		{
			id: 'sound',
			label: localize('Ήχος', 'Sound'),
			icon: Volume2,
			color: 'text-fuchsia-700',
			onOpen: () => onAction('open-sound-settings', {})
		}
	];

	let printerConnected = $state(false);

	const accessibilitySettings = [
		{ id: 'larger-text', label: localize('Μεγαλύτερο κείμενο', 'Larger text') },
		{ id: 'high-contrast', label: localize('Υψηλή αντίθεση', 'High contrast') },
		{ id: 'screen-reader', label: localize('Αναγνώστης οθόνης', 'Screen reader') }
	];
	let accessibilityOn = $state<Record<string, boolean>>({});

	function toggleAccessibility(setting: string, on: boolean) {
		accessibilityOn[setting] = on;
		onAction('toggle-accessibility', { setting, on });
	}

	// Mock Installed Apps
	let installedApps = $state([
		{ id: 'chrome', name: 'Google Chrome', size: '450 MB', version: '120.0.3' },
		{ id: 'vlc', name: 'VLC Media Player', size: '120 MB', version: '3.0.18' },
		{ id: 'spotify', name: 'Spotify', size: '800 MB', version: '1.2.10' },
		{ id: 'adobe', name: 'Adobe Acrobat Reader', size: '350 MB', version: '2023.1' }
	]);

	let wifiPassword = $state('');
	let showWifiDialog = $state(false);
	let showPassword = $state(false);
	let wifiError = $state('');
	/** The network or device being connected right now. */
	let connecting = $state<string | null>(null);
	let updatedApps = $state<string[]>([]);
	let testPagePrinted = $state(false);
	let selectedNetwork = $state<string | null>(null);

	// Bluetooth on/off lives in osState, so the taskbar panel shows the same.
	const bluetoothDevices = [
		{ id: 'bt1', name: 'JBL Speaker', type: localize('Ηχείο', 'Speaker') },
		{ id: 'bt2', name: 'Sony WH-1000XM5', type: localize('Ακουστικά', 'Headphones') },
		{ id: 'bt3', name: 'Apple Magic Mouse', type: localize('Ποντίκι', 'Mouse') }
	];
	let connectedBtDevice = $state<string | null>(null);

	const goal = $derived(active ? config.goal : undefined);
	const sections: Record<string, string> = {
		'connect-wifi': 'network',
		'connect-bluetooth': 'bluetooth',
		'add-printer': 'devices',
		'update-app': 'apps',
		'uninstall-app': 'apps',
		'toggle-accessibility': 'accessibility',
		'open-display-settings': 'display',
		'open-sound-settings': 'sound',
		'open-accessibility': 'accessibility'
	};
	const needed = $derived(goal ? sections[goal] : undefined);
	const wifiGoal = $derived(goal === 'connect-wifi' && !connecting);
	const wrongNetwork = $derived(
		wifiGoal && !!config.targetSsid && selectedNetwork !== config.targetSsid
	);
	const canConnect = $derived(
		!!wifiPassword && (!config.requiredPassword || wifiPassword === config.requiredPassword)
	);
	const bluetoothGoal = $derived(goal === 'connect-bluetooth' && !connecting);
	let removing = $state<string | null>(null);
	let addingPrinter = $state(false);
	let pendingUninstall = $state<{ id: string; name: string } | null>(null);
	const pendingTimers: ReturnType<typeof setTimeout>[] = [];
	const pendingToasts: (string | number)[] = [];

	function scheduleAction(toastId: string | number, ms: number, fn: () => void) {
		pendingToasts.push(toastId);
		const timer = setTimeout(() => {
			const timerIndex = pendingTimers.indexOf(timer);
			if (timerIndex !== -1) pendingTimers.splice(timerIndex, 1);
			const toastIndex = pendingToasts.indexOf(toastId);
			if (toastIndex !== -1) pendingToasts.splice(toastIndex, 1);
			toast.dismiss(toastId);
			fn();
		}, ms);
		pendingTimers.push(timer);
	}

	onDestroy(() => {
		for (const timer of pendingTimers) clearTimeout(timer);
		pendingTimers.length = 0;
		for (const id of pendingToasts) toast.dismiss(id);
		pendingToasts.length = 0;
	});

	function connectBluetooth(deviceId: string) {
		const device = bluetoothDevices.find((d) => d.id === deviceId);
		if (!device) return;
		const id = toast.loading(
			localize(`Σύνδεση στο ${device.name}...`, `Connecting to ${device.name}...`)
		);
		connecting = deviceId;
		scheduleAction(id, 1500, () => {
			connecting = null;
			connectedBtDevice = deviceId;
			toast.success(localize(`Συνδέθηκε: ${device.name}`, `Connected: ${device.name}`));
			osState.bluetoothEnabled = true;
			onAction('connect-bluetooth', { device: device.name });
		});
	}

	function connectWifi(ssid: string) {
		if (!osState.wifiEnabled) return;

		// Check if this is the target network that requires password
		if (
			ssid === 'OTE_Network' ||
			ssid === 'Home_WiFi' ||
			(config?.targetSsid && ssid === config.targetSsid)
		) {
			if (wifiGoal && ssid === config.targetSsid) feedback.progress();
			selectedNetwork = ssid;
			wifiPassword = '';
			wifiError = '';
			showPassword = false;
			showWifiDialog = true;
			return;
		}

		performConnection(ssid);
	}

	function performConnection(ssid: string) {
		showWifiDialog = false;
		connecting = ssid;
		const id = toast.loading(localize('Σύνδεση...', 'Connecting...'));
		scheduleAction(id, 1500, () => {
			connecting = null;
			if (!osState.wifiEnabled) return;
			osState.connectWifi(ssid);
			toast.success(localize(`Συνδέθηκε στο ${ssid}`, `Connected to ${ssid}`));
			onAction('connect-wifi', { ssid });
		});
	}

	function handleWifiLogin() {
		if (wrongNetwork) {
			feedback.miss();
			wifiError = localize(
				'Κλείστε αυτό το παράθυρο. Η άσκηση ζητά το Home_WiFi.',
				'Close this window. The exercise asks for Home_WiFi.'
			);
			return;
		}
		if (config?.requiredPassword && wifiPassword !== config.requiredPassword) {
			if (wifiGoal) feedback.miss();
			wifiError = localize(
				'Ο κωδικός δεν είναι σωστός. Ελέγξτε κεφαλαία και μικρά γράμματα.',
				'The password is not correct. Check capital and small letters.'
			);
			return;
		}
		if (selectedNetwork) {
			performConnection(selectedNetwork);
		}
	}

	function addPrinter() {
		if (addingPrinter) return;
		addingPrinter = true;
		const id = toast.loading(localize('Αναζήτηση εκτυπωτών...', 'Searching for printers...'));
		scheduleAction(id, 2000, () => {
			addingPrinter = false;
			printerConnected = true;
			toast.success(localize('Ο εκτυπωτής HP LaserJet προστέθηκε!', 'HP LaserJet printer added!'));
			onAction('add-printer', { model: 'HP LaserJet' });
		});
	}

	function toggleWifi(checked: boolean) {
		osState.toggleWifi(checked);
		onAction('toggle-wifi', { enabled: checked });
	}

	function uninstallApp(appId: string) {
		if (removing) return;
		pendingUninstall = null;
		removing = appId;
		const id = toast.loading(localize('Απεγκατάσταση...', 'Uninstalling...'));
		scheduleAction(id, 2000, () => {
			removing = null;
			const appName = installedApps.find((a) => a.id === appId)?.name;
			installedApps = installedApps.filter((a) => a.id !== appId);
			toast.success(
				localize(`${appName} απεγκαταστάθηκε επιτυχώς`, `${appName} was uninstalled successfully`)
			);
			onAction('uninstall-app', { appId });
		});
	}

	/** The shared switch is 18px high; here it is as big as in Windows at 150%. */
	const bigSwitch =
		'h-7 w-12 border-slate-500 data-[state=checked]:bg-[#0067c0] data-[state=unchecked]:bg-slate-400 [&>span]:size-6 [&>span]:data-[state=checked]:translate-x-5 before:absolute before:-inset-2 relative';
</script>

<div class="@container h-full bg-[#f3f6fb] text-base text-[#1b1b1b]">
	<div class="flex h-full flex-col overflow-hidden @2xl:flex-row">
		<!-- Sidebar -->
		<!-- In a narrow window the sections become a row on top, so the page keeps its width. -->
		<div
			class="max-h-[42%] shrink-0 overflow-y-auto border-b border-slate-300 p-2 @2xl:max-h-none @2xl:w-64 @2xl:border-0 @2xl:p-3"
		>
			<h2 class="hidden px-3 pt-1 pb-3 text-lg font-semibold @2xl:block">
				{localize('Ρυθμίσεις', 'Settings')}
			</h2>
			<div class="mb-3 hidden items-center gap-3 px-3 @2xl:flex">
				<span
					class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0067c0] text-lg font-semibold text-white"
					aria-hidden="true">{localize('Μ', 'S')}</span
				>
				<div class="min-w-0">
					<div class="truncate font-medium">{localize('Μαθητής', 'Student')}</div>
					<div class="truncate text-sm text-slate-600">
						{localize('Τοπικός λογαριασμός', 'Local account')}
					</div>
				</div>
			</div>
			<nav
				class="flex flex-wrap gap-1 @2xl:block @2xl:space-y-1"
				aria-label={localize('Ενότητες ρυθμίσεων', 'Settings sections')}
			>
				{#each SECTIONS as section (section.id)}
					{@const current = activeSection === section.id}
					<button
						data-guide={`settings-${section.id}`}
						data-coach={needed === section.id && (!current || goal?.startsWith('open-'))
							? localize(`Πατήστε «${section.label}».`, `Select “${section.label}”.`)
							: undefined}
						class="relative flex min-h-11 items-center gap-2 rounded-md px-3 text-left text-sm focus-visible:ring-2 focus-visible:ring-[#0067c0] focus-visible:outline-none @2xl:w-full @2xl:gap-3 @2xl:text-base {current
							? 'bg-[#dfe7f1] font-medium'
							: 'hover:bg-[#e8eef6]'}"
						aria-current={current ? 'page' : undefined}
						onclick={() => {
							activeSection = section.id;
							if (needed === section.id) feedback.progress();
							section.onOpen?.();
						}}
					>
						{#if current}
							<span
								class="absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-full bg-[#0067c0]"
								aria-hidden="true"
							></span>
						{/if}
						<section.icon class="h-5 w-5 shrink-0 {section.color}" />
						{section.label}
					</button>
				{/each}
			</nav>
		</div>

		<!-- Content -->
		<div class="min-w-0 flex-1 overflow-y-auto px-4 py-5 @2xl:px-6">
			{#if activeSection === 'system'}
				<div class="space-y-6">
					<h3 class="text-2xl font-semibold">{localize('Οθόνη & Ήχος', 'Display & Sound')}</h3>

					<div class="rounded-lg border border-slate-300 bg-white p-4">
						<label class="flex min-h-11 cursor-pointer items-center justify-between">
							<div class="flex items-center gap-3">
								<Moon class="h-5 w-5 text-slate-700" />
								<span>{localize('Σκοτεινή λειτουργία', 'Dark mode')}</span>
							</div>
							<Switch
								class={bigSwitch}
								aria-label={localize('Σκοτεινή λειτουργία', 'Dark mode')}
								checked={osState.darkMode}
								onCheckedChange={(v) => (osState.darkMode = v)}
							/>
						</label>
					</div>

					<div class="rounded-lg border border-slate-300 bg-white p-4">
						<div class="mb-2 flex items-center gap-3">
							<Volume2 class="h-5 w-5 text-slate-700" />
							<span>{localize('Ένταση ήχου', 'Volume')}</span>
						</div>
						<input
							type="range"
							min="0"
							max="100"
							bind:value={osState.volume}
							aria-label={localize('Ένταση ήχου', 'Volume')}
							class="h-11 w-full accent-[#0067c0]"
							oninput={() => onAction('change-volume', { value: osState.volume })}
						/>
						<div class="text-right text-sm text-slate-700">{osState.volume}%</div>
					</div>
				</div>
			{:else if activeSection === 'network'}
				<div class="space-y-6">
					<h3 class="text-2xl font-semibold">Wi-Fi</h3>

					<div class="rounded-lg border border-slate-300 bg-white p-4">
						<div class="flex items-center justify-between">
							<div class="flex items-center gap-3">
								<Wifi class="h-5 w-5 text-slate-700" />
								<div>
									<div class="font-medium">Wi-Fi</div>
									<div class="text-sm text-slate-700">
										{osState.wifiEnabled
											? osState.connectedNetwork
												? localize(
														`Συνδεδεμένο: ${osState.connectedNetwork}`,
														`Connected: ${osState.connectedNetwork}`
													)
												: localize('Διαθέσιμα δίκτυα', 'Available networks')
											: localize('Απενεργοποιημένο', 'Disabled')}
									</div>
								</div>
							</div>
							<Switch
								class={bigSwitch}
								data-coach={wifiGoal && !osState.wifiEnabled
									? localize('Ανοίξτε το Wi-Fi.', 'Turn on Wi-Fi.')
									: undefined}
								aria-label="Wi-Fi"
								checked={osState.wifiEnabled}
								onCheckedChange={toggleWifi}
							/>
						</div>

						{#if osState.wifiEnabled}
							<div class="mt-4 space-y-2 border-t pt-4">
								{#each osState.availableNetworks as net, i (i)}
									<div
										class="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-slate-200 py-1 last:border-0"
									>
										<span class="flex items-center gap-2">
											<Wifi class="h-4 w-4 text-slate-600" />
											{net}
										</span>
										{#if osState.connectedNetwork === net && !(wifiGoal && net === config.targetSsid)}
											<span class="text-sm font-medium text-green-800"
												>{localize('Συνδέθηκε', 'Connected')}</span
											>
										{:else}
											<Button
												class="h-11 text-base"
												variant="outline"
												disabled={connecting !== null}
												aria-label={localize(`Σύνδεση στο ${net}`, `Connect to ${net}`)}
												data-coach={wifiGoal &&
												!showWifiDialog &&
												net ===
													(config.targetSsid ??
														osState.availableNetworks.find(
															(ssid) => ssid !== osState.connectedNetwork
														))
													? localize(`Πατήστε «Σύνδεση» δίπλα στο ${net}.`, `Connect to ${net}.`)
													: undefined}
												onclick={() => connectWifi(net)}
												>{connecting === net
													? localize('Σύνδεση…', 'Connecting…')
													: localize('Σύνδεση', 'Connect')}</Button
											>
										{/if}
									</div>
								{/each}
							</div>
						{/if}
					</div>
				</div>
			{:else if activeSection === 'devices'}
				<div class="space-y-6">
					<h3 class="text-2xl font-semibold">
						{localize('Εκτυπωτές & Scanners', 'Printers & Scanners')}
					</h3>

					<div class="rounded-lg border border-slate-300 bg-white p-4">
						<Button
							class="h-12 w-full gap-2 text-base"
							variant="outline"
							data-coach={goal === 'add-printer' && !addingPrinter
								? localize('Πατήστε για να προσθέσετε εκτυπωτή.', 'Add the printer.')
								: undefined}
							onclick={addPrinter}
							disabled={printerConnected || addingPrinter}
						>
							<Printer class="h-4 w-4" />
							{printerConnected
								? localize('Ο εκτυπωτής προστέθηκε', 'Printer added')
								: localize('Προσθήκη εκτυπωτή', 'Add printer')}
						</Button>

						{#if printerConnected}
							<div
								class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-300 pt-4"
							>
								<div class="flex items-center gap-3">
									<Printer class="h-5 w-5 text-blue-600" />
									<div>
										<div class="font-medium">HP LaserJet Pro</div>
										<div class="text-sm text-green-800" role="status">
											{testPagePrinted
												? localize('Η δοκιμαστική σελίδα τυπώθηκε', 'The test page was printed')
												: localize('Έτοιμος', 'Ready')}
										</div>
									</div>
								</div>
								<Button
									class="h-11 text-base"
									variant="outline"
									onclick={() => (testPagePrinted = true)}
									>{localize('Δοκιμαστική σελίδα', 'Test page')}</Button
								>
							</div>
						{/if}
					</div>
				</div>
			{:else if activeSection === 'apps'}
				<div class="space-y-6">
					<h3 class="text-2xl font-semibold">
						{localize('Εφαρμογές & Δυνατότητες', 'Apps & features')}
					</h3>

					<div class="space-y-2">
						{#each installedApps as app (app.id)}
							<div
								class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white p-4"
							>
								<div class="flex items-center gap-3">
									<div
										class="flex h-10 w-10 items-center justify-center rounded bg-blue-100 text-blue-600"
									>
										<Box class="h-6 w-6" />
									</div>
									<div>
										<div class="font-medium">{app.name}</div>
										<div class="text-sm text-slate-700">{app.version} • {app.size}</div>
									</div>
								</div>
								<div class="flex flex-wrap gap-2">
									{#if config.goal === 'update-app' && (!config.targetAppId || config.targetAppId === app.id)}
										<Button
											variant="outline"
											class="h-11 border-green-700 text-base text-green-800 hover:bg-green-50"
											data-coach={goal === 'update-app' &&
											app ===
												installedApps.find(
													(item: { id: string }) =>
														!updatedApps.includes(item.id) &&
														(!config.targetAppId || config.targetAppId === item.id)
												)
												? localize(`Πατήστε «Ενημέρωση» στο ${app.name}.`, `Update ${app.name}.`)
												: undefined}
											disabled={updatedApps.includes(app.id)}
											onclick={() => {
												updatedApps.push(app.id);
												onAction('update-app', { appId: app.id });
											}}
										>
											<RefreshCw class="mr-2 h-4 w-4" />
											{updatedApps.includes(app.id)
												? localize('Ενημερώθηκε', 'Updated')
												: localize('Ενημέρωση', 'Update')}
										</Button>
									{/if}
									<Button
										variant="outline"
										class="h-11 border-slate-400 text-base text-red-700 hover:bg-red-50 hover:text-red-800"
										aria-label={localize(`Απεγκατάσταση ${app.name}`, `Uninstall ${app.name}`)}
										data-coach={goal === 'uninstall-app' &&
										!removing &&
										!pendingUninstall &&
										app.id === (config.uninstallId ?? installedApps[0]?.id)
											? localize(
													`Πατήστε «Απεγκατάσταση» στο ${app.name}.`,
													`Uninstall ${app.name}.`
												)
											: undefined}
										disabled={!!removing}
										onclick={() => {
											pendingUninstall = app;
											if (goal === 'uninstall-app' && app.id === config.uninstallId)
												feedback.progress();
										}}
									>
										<Trash2 class="mr-2 h-4 w-4" />
										{localize('Απεγκατάσταση', 'Uninstall')}
									</Button>
								</div>
							</div>
						{/each}
					</div>
				</div>
			{:else if activeSection === 'bluetooth'}
				<div class="space-y-6">
					<h3 class="text-2xl font-semibold">Bluetooth</h3>
					<div class="rounded-lg border border-slate-300 bg-white p-4">
						<div class="mb-4 flex items-center justify-between">
							<div class="flex items-center gap-3">
								<Bluetooth class="h-5 w-5 text-slate-700" />
								<span>Bluetooth</span>
							</div>
							<Switch
								class={bigSwitch}
								data-coach={bluetoothGoal && !osState.bluetoothEnabled
									? localize('Ανοίξτε το Bluetooth.', 'Turn on Bluetooth.')
									: undefined}
								aria-label="Bluetooth"
								checked={osState.bluetoothEnabled}
								onCheckedChange={(v) => {
									osState.bluetoothEnabled = v;
									if (bluetoothGoal && v) feedback.progress();
									if (!v) connectedBtDevice = null;
								}}
							/>
						</div>
						{#if osState.bluetoothEnabled}
							<div class="mt-4 space-y-2 border-t pt-4">
								<p class="mb-2 text-sm text-slate-700">
									{localize('Διαθέσιμες συσκευές', 'Available devices')}
								</p>
								{#each bluetoothDevices as device (device.id)}
									<div
										class="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-slate-200 py-1 last:border-0"
									>
										<div>
											<div class="font-medium">{device.name}</div>
											<div class="text-sm text-slate-700">{device.type}</div>
										</div>
										{#if connectedBtDevice === device.id}
											<span class="text-sm font-medium text-green-800"
												>{localize('Συνδέθηκε', 'Connected')}</span
											>
										{:else}
											<Button
												class="h-11 text-base"
												variant="outline"
												disabled={connecting !== null}
												aria-label={localize(`Σύνδεση: ${device.name}`, `Connect: ${device.name}`)}
												data-coach={bluetoothGoal && device === bluetoothDevices[0]
													? localize(
															`Πατήστε «Σύνδεση» δίπλα στο ${device.name}.`,
															`Connect to ${device.name}.`
														)
													: undefined}
												onclick={() => connectBluetooth(device.id)}
												>{connecting === device.id
													? localize('Σύνδεση…', 'Connecting…')
													: localize('Σύνδεση', 'Connect')}</Button
											>
										{/if}
									</div>
								{/each}
							</div>
						{:else}
							<p class="text-slate-700">
								{localize(
									'Ανοίξτε τον διακόπτη για να δείτε τις συσκευές κοντά σας.',
									'Turn the switch on to see the devices near you.'
								)}
							</p>
						{/if}
					</div>
				</div>
			{:else if activeSection === 'display'}
				<div class="space-y-6">
					<h3 class="text-2xl font-semibold">{localize('Οθόνη', 'Display')}</h3>
					<div class="space-y-4 rounded-lg border border-slate-300 bg-white p-4">
						<div class="flex items-center justify-between">
							<span class="text-sm font-medium">{localize('Φωτεινότητα', 'Brightness')}</span>
							<span class="text-sm text-slate-600">{osState.brightness}%</span>
						</div>
						<input
							type="range"
							min="10"
							max="100"
							aria-label={localize('Φωτεινότητα', 'Brightness')}
							value={osState.brightness}
							oninput={(e) => osState.setBrightness(Number(e.currentTarget.value))}
							class="h-11 w-full accent-[#0067c0]"
						/>
						<div class="flex items-center justify-between border-t pt-4">
							<span class="text-sm font-medium">{localize('Ανάλυση', 'Resolution')}</span>
							<span class="text-sm text-slate-700">1920 × 1080</span>
						</div>
					</div>
				</div>
			{:else if activeSection === 'accessibility'}
				<div class="space-y-6">
					<h3 class="text-2xl font-semibold">{localize('Προσβασιμότητα', 'Accessibility')}</h3>
					<div
						data-testid="accessibility-panel"
						class="space-y-4 rounded-lg border p-4 {accessibilityOn['larger-text']
							? 'text-lg'
							: ''} {accessibilityOn['high-contrast'] ? 'bg-black text-white' : 'bg-white'}"
					>
						{#each accessibilitySettings as s (s.id)}
							<label class="flex min-h-12 cursor-pointer items-center justify-between gap-4">
								<span id="a11y-{s.id}" class="font-medium">{s.label}</span>
								<Switch
									class={bigSwitch}
									data-coach={goal === 'toggle-accessibility' && s.id === config.targetSetting
										? localize(`Ανοίξτε τον διακόπτη «${s.label}».`, `Turn on “${s.label}”.`)
										: undefined}
									aria-labelledby="a11y-{s.id}"
									checked={accessibilityOn[s.id] ?? false}
									onCheckedChange={(v) => toggleAccessibility(s.id, v)}
								/>
							</label>
						{/each}
					</div>
				</div>
			{:else if activeSection === 'sound'}
				<div class="space-y-6">
					<h3 class="text-2xl font-semibold">{localize('Ήχος', 'Sound')}</h3>
					<div class="space-y-4 rounded-lg border border-slate-300 bg-white p-4">
						<div class="mb-2 flex items-center gap-3">
							<Volume2 class="h-5 w-5 text-slate-700" />
							<span>{localize('Ένταση εξόδου', 'Output volume')}</span>
						</div>
						<input
							type="range"
							min="0"
							max="100"
							bind:value={osState.volume}
							aria-label={localize('Ένταση ήχου', 'Volume')}
							class="h-11 w-full accent-[#0067c0]"
							oninput={() => onAction('change-volume', { value: osState.volume })}
						/>
						<div class="text-right text-sm text-slate-700">{osState.volume}%</div>
					</div>
				</div>
			{/if}
		</div>
	</div>

	<Dialog.Root
		open={!!pendingUninstall}
		onOpenChange={(open) => {
			if (!open) pendingUninstall = null;
		}}
	>
		<Dialog.Content>
			{#if pendingUninstall}
				{@const app = pendingUninstall}
				{@const other =
					goal === 'uninstall-app' && !!config.uninstallId && app.id !== config.uninstallId}
				<Dialog.Header>
					<Dialog.Title
						>{localize(`Απεγκατάσταση του ${app.name};`, `Uninstall ${app.name}?`)}</Dialog.Title
					>
					<Dialog.Description class="text-base"
						>{other
							? localize(
									'Η άσκηση ζητά το Spotify. Πατήστε Άκυρο για να επιστρέψετε.',
									'The exercise asks for Spotify. Press Cancel to return.'
								)
							: localize(
									'Η εφαρμογή θα αφαιρεθεί μόνο από την εξάσκηση.',
									'This app will only be removed in the simulation.'
								)}</Dialog.Description
					>
				</Dialog.Header>
				<Dialog.Footer>
					<Button
						class="min-h-12 text-base"
						variant="outline"
						data-coach={other ? localize('Πατήστε «Άκυρο».', 'Press Cancel.') : undefined}
						onclick={() => (pendingUninstall = null)}>{localize('Άκυρο', 'Cancel')}</Button
					>
					<Button
						class="min-h-12 text-base"
						disabled={other}
						data-coach={!other && goal === 'uninstall-app'
							? localize('Ελέγξτε το όνομα και επιβεβαιώστε.', 'Check the name and confirm.')
							: undefined}
						data-coach-clip="common.coach.check"
						onclick={() => uninstallApp(app.id)}>{localize('Απεγκατάσταση', 'Uninstall')}</Button
					>
				</Dialog.Footer>
			{/if}
		</Dialog.Content>
	</Dialog.Root>
	<!-- WiFi Password Dialog -->
	<Dialog.Root bind:open={showWifiDialog}>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>
					{localize(`Σύνδεση στο ${selectedNetwork}`, `Connect to ${selectedNetwork}`)}
				</Dialog.Title>
				<Dialog.Description class="text-base text-slate-800"
					>{wrongNetwork
						? localize(
								'Στην άσκηση επιλέγουμε το Home_WiFi.',
								'Choose Home_WiFi for this exercise.'
							)
						: config.requiredPassword
							? localize(
									`Χρησιμοποιήστε μόνο τον δοκιμαστικό κωδικό ${config.requiredPassword}`,
									`Use only the practice password ${config.requiredPassword}`
								)
							: localize(
									'Χρησιμοποιήστε έναν φανταστικό κωδικό.',
									'Use a made-up password.'
								)}</Dialog.Description
				>
			</Dialog.Header>
			<div class="py-4">
				<Input
					type={showPassword ? 'text' : 'password'}
					class="h-12 text-base"
					aria-label={localize('Κωδικός πρόσβασης', 'Password')}
					placeholder={localize('Κωδικός πρόσβασης', 'Password')}
					autocomplete="off"
					data-coach={wifiGoal && !wrongNetwork && !canConnect
						? localize(
								`Γράψτε τον δοκιμαστικό κωδικό ${config.requiredPassword}.`,
								`Enter practice password ${config.requiredPassword}.`
							)
						: undefined}
					data-coach-action="type"
					data-coach-clip="common.coach.example"
					bind:value={wifiPassword}
					oninput={() => (wifiError = '')}
					onkeydown={(e) => e.key === 'Enter' && handleWifiLogin()}
				/>
				{#if wifiError}
					<p class="mt-2 text-base text-red-800" role="alert">{wifiError}</p>
				{/if}
				<label class="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-base">
					<input
						type="checkbox"
						class="h-6 w-6 rounded border-slate-500 text-[#0067c0]"
						bind:checked={showPassword}
					/>
					{localize('Εμφάνιση κωδικού', 'Show password')}
				</label>
			</div>
			<Dialog.Footer>
				<Button
					variant="outline"
					class="h-11 text-base"
					data-coach={wrongNetwork
						? localize('Πατήστε «Άκυρο» και επιλέξτε το Home_WiFi.', 'Cancel and select Home_WiFi.')
						: undefined}
					onclick={() => (showWifiDialog = false)}>{localize('Άκυρο', 'Cancel')}</Button
				>
				<Button
					class="h-11 text-base"
					data-coach={wifiGoal && !wrongNetwork && canConnect
						? localize('Πατήστε «Σύνδεση».', 'Press Connect.')
						: undefined}
					onclick={handleWifiLogin}
					disabled={!wifiPassword}>{localize('Σύνδεση', 'Connect')}</Button
				>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
</div>
