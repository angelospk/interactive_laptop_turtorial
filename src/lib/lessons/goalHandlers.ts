import { samePracticeSite } from './practiceSite';
import type { GoalId } from './goals';
import { evaluateLink } from '$lib/utils/mobileLink';

type GoalHandler = (
	action: string,
	data: Record<string, unknown>,
	config: Record<string, unknown>
) => boolean;

/** A draft, an unrelated message or a different recipient must not earn credit. */
function emailTask(action: string): GoalHandler {
	return (event, data, config) =>
		event === action &&
		(!config.targetEmailId || data.id === config.targetEmailId) &&
		(!config.targetRecipient ||
			(typeof data.to === 'string' &&
				data.to.trim().toLowerCase() === String(config.targetRecipient).toLowerCase()));
}

/** Lower-case and strip accents, so «Καιρός» and «καιρος» compare equal. */
function foldGreek(text: string): string {
	return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Meeting codes are read out as «845 220 193» or «845-220-193» — compare digits/letters only. */
export function normalizeMeetingCode(code: string): string {
	return code.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
}

/**
 * One handler per GoalId.
 *
 * Each handler receives:
 *   action — the event fired by the simulation
 *   data   — event payload (appId, url, value, etc.)
 *   config — lesson config from the database
 *
 * Returns true when the goal is satisfied.
 */
const goalHandlers: Record<GoalId, GoalHandler> = {
	// ── Window management ──────────────────────────────────────────────────
	'open-app': (action, data, config) => action === 'open-app' && data.appId === config.targetAppId,

	'minimize-app': (action, data, config) =>
		action === 'minimize-app' && data.appId === config.targetAppId,

	'restore-app': (action, data, config) =>
		action === 'restore-app' && data.appId === config.targetAppId,

	'maximize-app': (action, data, config) =>
		action === 'maximize-app' && data.appId === config.targetAppId,

	'close-app': (action, data, config) =>
		action === 'close-app' && data.appId === config.targetAppId,

	// ── Desktop UI ─────────────────────────────────────────────────────────
	'open-start-menu': (action) => action === 'open-start-menu',
	'open-quick-settings': (action) => action === 'open-quick-settings',
	'open-task-view': (action) => action === 'open-task-view',

	// ── File Explorer ──────────────────────────────────────────────────────
	'create-folder': (action) => action === 'create-folder',
	'select-file': (action) => action === 'select-file',
	'paste-copy': (action) => action === 'paste-copy',
	'paste-cut-file': (action) => action === 'paste-cut',
	'rename-file': (action) => action === 'rename',
	'delete-file': (action, data, config) =>
		action === 'delete' && (!config.targetFileId || data.id === config.targetFileId),
	'drag-drop-file': (action) => action === 'drag-drop',

	// ── Browser ────────────────────────────────────────────────────────────
	'new-tab': (action) => action === 'new-tab',

	navigate: (action, data, config) =>
		action === 'navigate' &&
		typeof data.url === 'string' &&
		(!config.targetUrl || data.url.includes(config.targetUrl as string)),

	'navigate-site': (action, data, config) =>
		action === 'navigate' &&
		typeof data.url === 'string' &&
		typeof config.targetUrl === 'string' &&
		samePracticeSite(data.url, config.targetUrl),

	search: (action) => action === 'search',
	'search-query': (action, data, config) => {
		if (action !== 'search' || typeof data.query !== 'string') return false;
		const terms = config.targetQueryTerms;
		if (!Array.isArray(terms) || terms.length === 0) return false;
		const query = foldGreek(data.query);
		return terms.every((term) => typeof term === 'string' && query.includes(foldGreek(term)));
	},
	'switch-tab': (action) => action === 'switch-tab' || action === 'switch-tabs',
	'close-tab': (action) => action === 'close-tab',
	'open-history': (action) => action === 'open-history',
	// Forward only counts once the learner has gone back: that round trip is the lesson.
	'back-forward': (action, data) => action === 'forward' && data.afterBack === true,

	bookmark: (action, data, config) => {
		if (action !== 'bookmark') return false;
		const target = (config.targetSite ?? config.targetUrl) as string | undefined;
		return !target || (typeof data.url === 'string' && data.url.includes(target));
	},

	'download-file': (action) => action === 'download-file',
	'zoom-page': (action) => action === 'zoom-page',
	'find-on-page': (action) => action === 'find-on-page',
	'open-privacy-settings': (action) => action === 'open-privacy-settings',
	'type-ai-question': (action) => action === 'type-ai-question',

	// ── Email ──────────────────────────────────────────────────────────────
	'read-all-unread': (action) => action === 'read-all-unread-complete',
	'reply-email': emailTask('reply-email'),
	'forward-email': emailTask('forward-email'),
	'delete-email': emailTask('delete-email'),
	'attach-file': (action) => action === 'attach-file',
	'email-attachment': (action) => action === 'attach-file',
	'download-attachment': (action, data) => action === 'download-attachment' && data.safe !== false,
	'send-email': (action, data, config) => {
		if (action !== 'send-email') return false;
		if (typeof data.subject !== 'string' || !data.subject.trim()) return false;
		const target = config.targetRecipient;
		if (typeof target !== 'string' || !target) return true;
		return typeof data.to === 'string' && data.to.trim().toLowerCase() === target.toLowerCase();
	},

	// ── Spreadsheet ────────────────────────────────────────────────────────
	'update-cell': (action, data, config) => {
		if (action !== 'update-cell') return false;
		const cellOk = !config.targetCell || data.cellId === config.targetCell;
		const valueOk =
			!config.targetValue ||
			(typeof data.value === 'string' &&
				typeof config.targetValue === 'string' &&
				data.value.trim() === config.targetValue.trim());
		return cellOk && valueOk;
	},
	'format-cell': (action) => action === 'format-cell',
	'enter-formula': (action) => action === 'formula-success',

	// ── Settings ───────────────────────────────────────────────────────────
	'connect-wifi': (action, data, config) =>
		action === 'connect-wifi' && (!config.targetSsid || data.ssid === config.targetSsid),
	'add-printer': (action) => action === 'add-printer',
	'install-app': (action) => action === 'install-complete',
	'uninstall-app': (action, data, config) =>
		action === 'uninstall-app' && (!config.uninstallId || data.appId === config.uninstallId),
	'update-app': (action) => action === 'update-app',
	'connect-bluetooth': (action) => action === 'connect-bluetooth',
	'open-display-settings': (action) => action === 'open-display-settings',
	'open-accessibility': (action) => action === 'open-accessibility',
	'end-task': (action, data, config) =>
		action === 'end-task' && (!config.targetTaskId || data.appId === config.targetTaskId),
	'toggle-accessibility': (action, data, config) =>
		action === 'toggle-accessibility' &&
		data.on === true &&
		(!config.targetSetting || data.setting === config.targetSetting),
	'open-sound-settings': (action) => action === 'open-sound-settings',

	// ── Security / Online services ─────────────────────────────────────────
	'identify-phishing': (action, data) => action === 'report-phishing' && !!data.correct,

	'handle-cookies': (action, data, config) =>
		action === 'cookie-choice' && data.choice === config.targetChoice,

	'secure-login': (action, data) =>
		action === 'bank-login' && !!data.success && data.strength === 'strong',

	'make-transfer': (action) => action === 'bank-transfer',
	'gov-service': (action) => action === 'gov-submit',

	// ── Video call ─────────────────────────────────────────────────────────
	'start-videocall': (action, data) => action === 'start-videocall' && data.intended === true,
	'mute-call': (action) => action === 'mute-call',
	'end-call': (action) => action === 'end-call',
	'join-meeting': (action, data, config) => {
		if (action !== 'join-meeting' || typeof data.code !== 'string') return false;
		if (typeof config.meetingCode !== 'string' || !config.meetingCode) return false;
		return normalizeMeetingCode(data.code) === normalizeMeetingCode(config.meetingCode);
	},

	// ── Mobile simulation ──────────────────────────────────────────────────
	'mobile-open-app': (action, data, config) =>
		action === 'mobile-app-opened' && data.appId === config.targetAppId,

	'mobile-dial-number': (action, data, config) => {
		if (action !== 'mobile-call-placed') return false;
		if (!config.targetNumber) return true;
		// Compare digits only, so «210 123 4567» matches «2101234567».
		const digits = (v: unknown) => String(v ?? '').replace(/\D/g, '');
		return digits(data.number) === digits(config.targetNumber);
	},

	'mobile-call-contact': (action, data, config) =>
		action === 'mobile-call-placed' &&
		data.contactId != null &&
		(!config.targetContactId || data.contactId === config.targetContactId),

	'mobile-send-sms': (action, data, config) =>
		action === 'mobile-message-sent' &&
		data.channel === 'sms' &&
		(!config.targetConversationId || data.conversationId === config.targetConversationId),

	'mobile-send-chat': (action, data, config) =>
		(config.targetPhotoId
			? action === 'mobile-photo-sent' && data.photoId === config.targetPhotoId
			: action === 'mobile-message-sent') &&
		data.channel === 'viber' &&
		(!config.targetConversationId || data.conversationId === config.targetConversationId),

	'mobile-change-font-size': (action, data, config) =>
		action === 'mobile-font-size-set' && (!config.targetSize || data.size === config.targetSize),

	'mobile-connect-wifi': (action, data, config) =>
		action === 'mobile-wifi-connected' && (!config.targetSsid || data.ssid === config.targetSsid),

	'mobile-start-videocall': (action, data, config) =>
		action === 'mobile-videocall-started' &&
		(!config.targetConversationId || data.conversationId === config.targetConversationId),

	// System control: the screenshot chord already matched the platform (the
	// component only emits this event for the correct button combination).
	'mobile-screenshot': (action) => action === 'mobile-screenshot-taken',

	// Close a frozen app from the recents layer — appId is carried here by design.
	'mobile-force-close': (action, data, config) =>
		action === 'mobile-app-force-closed' &&
		(!config.targetAppId || data.appId === config.targetAppId),

	// QR scan is only satisfied by OPENING a link whose host is the official
	// domain over https — scanning alone (mobile-qr-scanned) never completes, so
	// the domain-check UI is not dead (codex plan review). The host is re-derived
	// from the url the learner opened, not trusted from the event payload.
	'mobile-scan-qr': (action, data, config) => {
		if (action !== 'mobile-qr-link-opened' || !data.confirmed) return false;
		const domain = config.targetHost;
		if (typeof domain !== 'string' || typeof data.url !== 'string') return false;
		// Evaluate the full url the learner opened (keeps scheme — http is unsafe).
		return evaluateLink(data.url, domain).official;
	},

	// Toggle goals: only the requested state (default ON) completes — flipping it
	// off again must not count (codex adversarial test).
	'mobile-night-mode': (action, data, config) =>
		action === 'mobile-night-mode-set' && data.on === (config.targetOn ?? true),

	'mobile-find-device': (action, data, config) =>
		action === 'mobile-find-device-set' && data.on === (config.targetOn ?? true),

	'mobile-update-app': (action, data, config) =>
		action === 'mobile-app-updated' &&
		(!config.targetUpdateId || data.appId === config.targetUpdateId),
	'mobile-quick-toggle': (action, data, config) =>
		action === 'mobile-quick-toggle' &&
		data.tile === config.targetTile &&
		data.on === (config.targetOn ?? true),
	'mobile-install-app': (action, data, config) =>
		action === 'mobile-app-installed' &&
		(!config.targetInstallId || data.appId === config.targetInstallId),

	// Digital assistant: the learner picked the well-formed phrase for the intent.
	'mobile-assistant-task': (action, data, config) =>
		action === 'mobile-assistant-command' &&
		data.correct === true &&
		(!config.intent || data.intent === config.intent),

	// Spot the scam SMS: the verdict must match the truth (default: it IS a scam),
	// and be about the target conversation. Merely opening the message never counts.
	'mobile-spot-scam-sms': (action, data, config) =>
		action === 'mobile-sms-verdict' &&
		data.isScam === (config.smsIsScam ?? true) &&
		(!config.targetConversationId || data.conversationId === config.targetConversationId),

	// 2FA: the submitted one-time code must match the code that "arrived by SMS".
	'mobile-enter-2fa': (action, data, config) =>
		action === 'mobile-2fa-submitted' && data.code === config.twofaCode,

	// ── Mac simulation ─────────────────────────────────────────────────────
	// Open the target app FROM THE DOCK (not Spotlight/menu): the source
	// disambiguates, so a Spotlight launch never satisfies a Dock lesson.
	'mac-open-from-dock': (action, data, config) =>
		action === 'mac-app-opened' && data.source === 'dock' && data.appId === config.targetAppId,

	// Close the window with the red traffic light. The app KEEPS running (dot in
	// the Dock) — this is the whole point of the "3 buttons" lesson. Minimise/zoom
	// emit `mac-window-control-used`, so they read as a miss here, never a pass.
	'mac-close-window': (action, data, config) =>
		action === 'mac-window-closed' && data.appId === config.targetAppId,

	// Quit the app entirely (⌘Q or menu «Quit») — only then does the Dock dot go
	// away. Closing the window first (above) must NOT satisfy this.
	'mac-quit-app': (action, data, config) =>
		action === 'mac-app-quit' && data.appId === config.targetAppId,

	// Finder: open the target folder (or any folder when no target is set).
	'mac-finder-open-folder': (action, data, config) =>
		action === 'mac-folder-opened' &&
		(!config.targetFolderId || data.folderId === config.targetFolderId),

	// Spotlight: the learner must ACTIVATE the searched result, not just type.
	// Reuses `mac-app-opened` with source 'spotlight' so the app really opens.
	'mac-spotlight-search': (action, data, config) =>
		action === 'mac-app-opened' && data.source === 'spotlight' && data.appId === config.targetAppId,

	// Accessibility: increase a specific setting (default: text) to the target
	// size. The setting id is explicit so text vs pointer sizing never collide.
	'mac-increase-size': (action, data, config) =>
		action === 'mac-size-changed' &&
		data.setting === (config.targetSetting ?? 'text') &&
		(!config.targetSize || data.size === config.targetSize),

	// ── gov.gr track ───────────────────────────────────────────────────────
	'gov-login': (action, data) => action === 'gov-login' && data.success === true,

	'gov-find-service': (action, data, config) =>
		action === 'gov-service-selected' &&
		(!config.targetServiceId || data.serviceId === config.targetServiceId),

	'gov-authorize': (action) => action === 'gov-authorize',

	// ── Health services track ──────────────────────────────────────────────
	'health-read-eprescription-code': (action, data) =>
		action === 'health-code-revealed' && data.confirmed === true,

	'health-view-prescriptions': (action) => action === 'health-prescriptions-viewed',

	'health-book-appointment': (action, data, config) =>
		action === 'health-appointment-booked' &&
		(!config.targetSlotId || data.slotId === config.targetSlotId),

	// ── Word Processor ─────────────────────────────────────────────────────
	'update-text': (action, data, config) => {
		if (action !== 'update-text') return false;
		if (!config.targetText) return true;
		return typeof data.text === 'string' && data.text.includes(config.targetText as string);
	},
	'format-text-bold': (action) => action === 'format-bold',
	'format-text-italic': (action) => action === 'format-italic',
	'format-text-underline': (action) => action === 'format-underline',
	'format-text-align': (action, data, config) =>
		action === 'format-align' && data.align === config.targetAlign,
	'format-font-size': (action, data, config) =>
		action === 'format-font-size' && String(data.size) === String(config.targetSize),
	'insert-bullet-list': (action) => action === 'insert-bullet-list',
	'save-document': (action) => action === 'save-document'
};

/**
 * Public API: returns true when the given action satisfies the given goal.
 *
 * If the goal is not registered, logs a warning and returns false.
 */
export function checkGoalMatch(
	goal: GoalId,
	action: string,
	data: Record<string, unknown>,
	config: Record<string, unknown>
): boolean {
	const handler = goalHandlers[goal];
	if (!handler) {
		console.warn(`[goalHandlers] Unknown goal: "${goal}"`);
		return false;
	}
	return handler(action, data, config);
}
