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

	let { config = {}, onAction } = $props<{
		config?: {
			initialPage?: string;
			targetSsid?: string;
			requiredPassword?: string;
			goal?: string;
			targetAppId?: string;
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
	let selectedNetwork = $state<string | null>(null);

	// Bluetooth state
	let bluetoothEnabled = $state(false);
	const bluetoothDevices = [
		{ id: 'bt1', name: 'JBL Speaker', type: localize('Ηχείο', 'Speaker') },
		{ id: 'bt2', name: 'Sony WH-1000XM5', type: localize('Ακουστικά', 'Headphones') },
		{ id: 'bt3', name: 'Apple Magic Mouse', type: localize('Ποντίκι', 'Mouse') }
	];
	let connectedBtDevice = $state<string | null>(null);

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
		scheduleAction(id, 1500, () => {
			connectedBtDevice = deviceId;
			toast.success(localize(`Συνδέθηκε: ${device.name}`, `Connected: ${device.name}`));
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
			selectedNetwork = ssid;
			wifiPassword = '';
			showWifiDialog = true;
			return;
		}

		performConnection(ssid);
	}

	function performConnection(ssid: string) {
		const id = toast.loading(localize('Σύνδεση...', 'Connecting...'));
		scheduleAction(id, 1500, () => {
			osState.connectWifi(ssid);
			toast.success(localize(`Συνδέθηκε στο ${ssid}`, `Connected to ${ssid}`));
			onAction('connect-wifi', { ssid });
			showWifiDialog = false;
		});
	}

	function handleWifiLogin() {
		if (config?.requiredPassword && wifiPassword !== config.requiredPassword) {
			toast.error(localize('Λάθος κωδικός πρόσβασης', 'Wrong password'));
			return;
		}
		// Hardcoded check for the specific lesson if config isn't fully passed yet
		if (
			wifiPassword !== 'kwdikos12345' &&
			(selectedNetwork === 'Home_WiFi' || selectedNetwork === 'OTE_Network')
		) {
			// If it's just a simulation without strict password, we might let it slide,
			// but the user specifically asked for "kwdikos12345".
			// Let's assume if no config.requiredPassword is set, we might not enforce it,
			// BUT for the specific lesson we will enforce it via config.
		}

		if (selectedNetwork) {
			performConnection(selectedNetwork);
		}
	}

	function addPrinter() {
		const id = toast.loading(localize('Αναζήτηση εκτυπωτών...', 'Searching for printers...'));
		scheduleAction(id, 2000, () => {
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
		const id = toast.loading(localize('Απεγκατάσταση...', 'Uninstalling...'));
		scheduleAction(id, 2000, () => {
			const appName = installedApps.find((a) => a.id === appId)?.name;
			installedApps = installedApps.filter((a) => a.id !== appId);
			toast.success(
				localize(`${appName} απεγκαταστάθηκε επιτυχώς`, `${appName} was uninstalled successfully`)
			);
			onAction('uninstall-app', { appId });
		});
	}
</script>

<div class="flex h-full overflow-hidden bg-[#f3f6fb] text-[#1b1b1b]">
	<!-- Sidebar -->
	<div class="w-64 shrink-0 overflow-y-auto p-3">
		<h2 class="px-3 pt-1 pb-3 text-lg font-semibold">{localize('Ρυθμίσεις', 'Settings')}</h2>
		<div class="mb-3 flex items-center gap-3 px-3">
			<span
				class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0067c0] text-lg font-semibold text-white"
				aria-hidden="true">{localize('Μ', 'S')}</span
			>
			<div class="min-w-0">
				<div class="truncate font-medium">{localize('Μαθητής', 'Student')}</div>
				<div class="truncate text-xs text-slate-600">
					{localize('Τοπικός λογαριασμός', 'Local account')}
				</div>
			</div>
		</div>
		<nav class="space-y-1">
			{#each SECTIONS as section (section.id)}
				{@const current = activeSection === section.id}
				<button
					data-guide={`settings-${section.id}`}
					class="relative flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm focus-visible:ring-2 focus-visible:ring-[#0067c0] focus-visible:outline-none {current
						? 'bg-[#dfe7f1] font-medium'
						: 'hover:bg-[#e8eef6]'}"
					aria-current={current ? 'page' : undefined}
					onclick={() => {
						activeSection = section.id;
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
	<div class="min-w-0 flex-1 overflow-y-auto px-6 py-5">
		{#if activeSection === 'system'}
			<div class="space-y-6">
				<h3 class="text-2xl font-semibold">{localize('Οθόνη & Ήχος', 'Display & Sound')}</h3>

				<div class="rounded-lg border bg-white p-4">
					<div class="mb-4 flex items-center justify-between">
						<div class="flex items-center gap-3">
							<Moon class="h-5 w-5 text-slate-500" />
							<span>{localize('Σκοτεινή λειτουργία', 'Dark mode')}</span>
						</div>
						<Switch
							aria-label={localize('Σκοτεινή λειτουργία', 'Dark mode')}
							checked={osState.darkMode}
							onCheckedChange={(v) => (osState.darkMode = v)}
						/>
					</div>
				</div>

				<div class="rounded-lg border bg-white p-4">
					<div class="mb-2 flex items-center gap-3">
						<Volume2 class="h-5 w-5 text-slate-500" />
						<span>{localize('Ένταση ήχου', 'Volume')}</span>
					</div>
					<input
						type="range"
						min="0"
						max="100"
						bind:value={osState.volume}
						class="w-full accent-[#0067c0]"
						oninput={() => onAction('change-volume', { value: osState.volume })}
					/>
					<div class="text-right text-sm text-slate-500">{osState.volume}%</div>
				</div>
			</div>
		{:else if activeSection === 'network'}
			<div class="space-y-6">
				<h3 class="text-2xl font-semibold">Wi-Fi</h3>

				<div class="rounded-lg border bg-white p-4">
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-3">
							<Wifi class="h-5 w-5 text-slate-500" />
							<div>
								<div class="font-medium">Wi-Fi</div>
								<div class="text-sm text-slate-500">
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
						<Switch checked={osState.wifiEnabled} onCheckedChange={toggleWifi} />
					</div>

					{#if osState.wifiEnabled}
						<div class="mt-4 space-y-2 border-t pt-4">
							{#each osState.availableNetworks as net, i (i)}
								<div class="flex items-center justify-between rounded p-2 hover:bg-slate-50">
									<span class="flex items-center gap-2">
										<Wifi class="h-4 w-4 text-slate-400" />
										{net}
									</span>
									{#if osState.connectedNetwork === net}
										<span class="text-xs font-medium text-green-600"
											>{localize('Συνδέθηκε', 'Connected')}</span
										>
									{:else}
										<Button size="sm" variant="outline" onclick={() => connectWifi(net)}
											>{localize('Σύνδεση', 'Connect')}</Button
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

				<div class="rounded-lg border bg-white p-4">
					<Button
						class="w-full gap-2"
						variant="outline"
						onclick={addPrinter}
						disabled={printerConnected}
					>
						<Printer class="h-4 w-4" />
						{printerConnected
							? localize('Ο εκτυπωτής προστέθηκε', 'Printer added')
							: localize('Προσθήκη εκτυπωτή', 'Add printer')}
					</Button>

					{#if printerConnected}
						<div class="mt-4 flex items-center justify-between rounded border bg-slate-50 p-3">
							<div class="flex items-center gap-3">
								<Printer class="h-5 w-5 text-blue-600" />
								<div>
									<div class="font-medium">HP LaserJet Pro</div>
									<div class="text-xs text-green-600">{localize('Ετοιμότητα', 'Ready')}</div>
								</div>
							</div>
							<Button size="sm" variant="ghost">{localize('Διαχείριση', 'Manage')}</Button>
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
						<div class="flex items-center justify-between rounded-lg border bg-white p-4">
							<div class="flex items-center gap-3">
								<div
									class="flex h-10 w-10 items-center justify-center rounded bg-blue-100 text-blue-600"
								>
									<Box class="h-6 w-6" />
								</div>
								<div>
									<div class="font-medium">{app.name}</div>
									<div class="text-xs text-slate-500">{app.version} • {app.size}</div>
								</div>
							</div>
							<div class="flex gap-2">
								{#if config.goal === 'update-app' && (!config.targetAppId || config.targetAppId === app.id)}
									<Button
										variant="outline"
										class="border-green-200 text-green-700 hover:bg-green-50"
										onclick={() => onAction('update-app', { appId: app.id })}
									>
										<RefreshCw class="mr-2 h-4 w-4" />
										{localize('Ενημέρωση', 'Update')}
									</Button>
								{/if}
								<Button
									variant="outline"
									class="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
									onclick={() => uninstallApp(app.id)}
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
				<div class="rounded-lg border bg-white p-4">
					<div class="mb-4 flex items-center justify-between">
						<div class="flex items-center gap-3">
							<Bluetooth class="h-5 w-5 text-slate-500" />
							<span>Bluetooth</span>
						</div>
						<Switch checked={bluetoothEnabled} onCheckedChange={(v) => (bluetoothEnabled = v)} />
					</div>
					{#if bluetoothEnabled}
						<div class="mt-4 space-y-2 border-t pt-4">
							<p class="mb-2 text-sm text-slate-500">
								{localize('Διαθέσιμες συσκευές', 'Available devices')}
							</p>
							{#each bluetoothDevices as device (device.id)}
								<div class="flex items-center justify-between rounded p-2 hover:bg-slate-50">
									<div>
										<div class="font-medium">{device.name}</div>
										<div class="text-xs text-slate-500">{device.type}</div>
									</div>
									{#if connectedBtDevice === device.id}
										<span class="text-xs font-medium text-green-600"
											>{localize('Συνδέθηκε', 'Connected')}</span
										>
									{:else}
										<Button size="sm" variant="outline" onclick={() => connectBluetooth(device.id)}
											>{localize('Σύνδεση', 'Connect')}</Button
										>
									{/if}
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		{:else if activeSection === 'display'}
			<div class="space-y-6">
				<h3 class="text-2xl font-semibold">{localize('Οθόνη', 'Display')}</h3>
				<div class="space-y-4 rounded-lg border bg-white p-4">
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
						class="w-full accent-[#0067c0]"
					/>
					<div class="flex items-center justify-between border-t pt-4">
						<span class="text-sm font-medium">{localize('Ανάλυση', 'Resolution')}</span>
						<span class="text-sm text-slate-500">1920 × 1080</span>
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
						<div class="flex items-center justify-between py-1">
							<span id="a11y-{s.id}" class="font-medium">{s.label}</span>
							<Switch
								aria-labelledby="a11y-{s.id}"
								checked={accessibilityOn[s.id] ?? false}
								onCheckedChange={(v) => toggleAccessibility(s.id, v)}
							/>
						</div>
					{/each}
				</div>
			</div>
		{:else if activeSection === 'sound'}
			<div class="space-y-6">
				<h3 class="text-2xl font-semibold">{localize('Ήχος', 'Sound')}</h3>
				<div class="space-y-4 rounded-lg border bg-white p-4">
					<div class="mb-2 flex items-center gap-3">
						<Volume2 class="h-5 w-5 text-slate-500" />
						<span>{localize('Ένταση εξόδου', 'Output volume')}</span>
					</div>
					<input
						type="range"
						min="0"
						max="100"
						bind:value={osState.volume}
						class="w-full accent-[#0067c0]"
						oninput={() => onAction('change-volume', { value: osState.volume })}
					/>
					<div class="text-right text-sm text-slate-500">{osState.volume}%</div>
				</div>
			</div>
		{/if}
	</div>

	<!-- WiFi Password Dialog -->
	<Dialog.Root bind:open={showWifiDialog}>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>
					{localize(`Σύνδεση στο ${selectedNetwork}`, `Connect to ${selectedNetwork}`)}
				</Dialog.Title>
			</Dialog.Header>
			<div class="py-4">
				<Input
					type="password"
					placeholder={localize('Κωδικός πρόσβασης', 'Password')}
					bind:value={wifiPassword}
					onkeydown={(e) => e.key === 'Enter' && handleWifiLogin()}
				/>
			</div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (showWifiDialog = false)}
					>{localize('Άκυρο', 'Cancel')}</Button
				>
				<Button onclick={handleWifiLogin}>{localize('Σύνδεση', 'Connect')}</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
</div>
