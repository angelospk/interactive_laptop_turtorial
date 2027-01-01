/**
 * The simulated phone's state, owned by the lesson host (MobileSimLesson
 * creates one per lesson) and shared by the frame (status bar icons, dim
 * layer), the quick-settings / Control Center panel and the Settings app. One
 * owner means a toggle survives closing the panel or switching apps, and the
 * status bar always tells the truth about Wi-Fi / airplane mode / brightness.
 */
export type PhoneFontSize = 'small' | 'medium' | 'large';
export type RingMode = 'sound' | 'vibrate' | 'silent';
export type LocationAccess = 'using' | 'always' | 'never';

/** How much bigger or smaller reading text gets in every app. */
const TEXT_SCALE: Record<PhoneFontSize, number> = { small: 0.9, medium: 1, large: 1.2 };

export class PhoneState {
	wifiOn = $state(true);
	connectedSsid = $state<string | null>(null);
	bluetoothOn = $state(false);
	torchOn = $state(false);
	airplaneMode = $state(false);
	rotationLock = $state(true);
	batterySaver = $state(false);
	doNotDisturb = $state(false);
	brightness = $state(100);
	volume = $state(70);
	fontSize = $state<PhoneFontSize>('medium');
	nightMode = $state(false);
	findDevice = $state(false);

	// Connections
	mobileData = $state(true);
	roaming = $state(false);
	/** Id of the connected accessory in the Bluetooth page. */
	bluetoothDevice = $state<string | null>(null);

	// Display and reading
	darkMode = $state(false);
	/** Strength of the night-mode tint, 10–100. */
	warmth = $state(50);
	nightAuto = $state(false);
	/** Seconds until the screen switches off by itself. */
	sleepAfter = $state(60);
	boldText = $state(false);
	highContrast = $state(false);
	reduceMotion = $state(false);
	/** Samsung «Εύκολη λειτουργία» / Xiaomi «Απλή λειτουργία»: bigger home screen. */
	easyMode = $state(false);

	// Sound and notifications
	ringMode = $state<RingMode>('sound');
	ringVolume = $state(80);
	ringtone = $state('classic');
	flashAlerts = $state(false);
	lockScreenPreview = $state(true);
	alerts = $state({ phone: true, messages: true, viber: true, store: false });

	// Security, location, system
	screenLock = $state<'pin' | 'pattern' | 'none'>('pin');
	biometrics = $state(true);
	locationOn = $state(true);
	locationAccess = $state<Record<'maps' | 'camera' | 'store', LocationAccess>>({
		maps: 'using',
		camera: 'never',
		store: 'never'
	});
	lastLocation = $state(true);
	emergencyInfo = $state(false);
	backup = $state(true);
	batteryPercentShown = $state(true);
	autoUpdate = $state(true);
	tempFilesCleared = $state(false);

	/** Display only; never drains during a lesson. */
	readonly batteryPercent = 82;

	get textScale(): number {
		return Math.max(TEXT_SCALE[this.fontSize], this.easyMode ? TEXT_SCALE.large : 0);
	}

	/**
	 * Every setting back to how a new phone has it. Copies each `$state` field
	 * (a getter/setter pair on the class), so a field added later is reset too.
	 */
	reset() {
		const fresh = new PhoneState();
		for (const [key, d] of Object.entries(Object.getOwnPropertyDescriptors(PhoneState.prototype)))
			if (d.get && d.set) Reflect.set(this, key, Reflect.get(fresh, key));
	}

	setBluetooth(on: boolean) {
		this.bluetoothOn = on;
		if (!on) this.bluetoothDevice = null;
	}

	setWifi(on: boolean) {
		this.wifiOn = on;
		if (!on) this.connectedSsid = null;
	}

	setAirplane(on: boolean) {
		this.airplaneMode = on;
		if (on) {
			this.setWifi(false);
			this.setBluetooth(false);
		}
	}

	/** Choosing a network also turns Wi-Fi back on. */
	connect(ssid: string) {
		if (!this.wifiOn) this.wifiOn = true;
		this.connectedSsid = ssid;
	}

	/** Quick-settings tiles by id; returns the new value. */
	toggleTile(id: string): boolean {
		switch (id) {
			case 'wifi':
				this.setWifi(!this.wifiOn);
				return this.wifiOn;
			case 'bluetooth':
				this.setBluetooth(!this.bluetoothOn);
				return this.bluetoothOn;
			case 'torch':
				this.torchOn = !this.torchOn;
				return this.torchOn;
			case 'airplane':
				this.setAirplane(!this.airplaneMode);
				return this.airplaneMode;
			case 'rotation':
				this.rotationLock = !this.rotationLock;
				return this.rotationLock;
			case 'saver':
				this.batterySaver = !this.batterySaver;
				return this.batterySaver;
			case 'dnd':
				this.doNotDisturb = !this.doNotDisturb;
				return this.doNotDisturb;
			default:
				return false;
		}
	}
}
