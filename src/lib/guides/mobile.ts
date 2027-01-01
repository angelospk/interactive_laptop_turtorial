import type { GuideDefinition } from './types';
import { mobileGuideConfig, type MobileVariant } from '$lib/db/seeds/mobile-track';

/**
 * «Android» and «iPhone»: one walk around the phone for both. The learner
 * opens an app, makes a call, goes home, sends a message, changes the text
 * size, joins WiFi and uses the pull-down panel. The rest is told, not tried.
 * The two guides share the steps; each has its own clips (`android.*`, `iphone.*`).
 */
function mobileGuide(variant: MobileVariant): GuideDefinition {
	const mod = variant === 'ios' ? 'iphone' : 'android';
	const ids = (...keys: string[]) => keys.map((k) => `${mod}-${k}`);
	return {
		id: mod,
		moduleId: mod,
		sim: 'phone',
		simConfig: mobileGuideConfig(variant),
		steps: [
			{
				id: 'home',
				target: 'phone-screen',
				lessonIds: [],
				discussionOnly: ids(variant === 'ios' ? 'open-facetime' : 'open-viber', 'call-number')
			},
			{
				id: 'open',
				target: 'app-phone',
				lessonIds: [],
				task: { type: 'mobile-app-opened', where: { appId: 'phone' } }
			},
			{
				id: 'call',
				target: 'phone-screen',
				lessonIds: ids('call-contact'),
				task: { type: 'mobile-call-placed', where: { contactId: 'eleni' } }
			},
			{
				id: 'home-button',
				target: 'phone-home',
				lessonIds: [],
				task: { type: 'mobile-home' }
			},
			{
				id: 'message',
				target: 'app-messages',
				lessonIds: ids('send-sms'),
				task: { type: 'mobile-message-sent', where: { channel: 'sms', conversationId: 'eleni' } }
			},
			{
				id: 'viber',
				target: 'phone-screen',
				lessonIds: ids('send-viber'),
				task: { type: 'mobile-message-sent', where: { channel: 'viber', conversationId: 'eleni' } }
			},
			{
				id: 'photo',
				target: 'phone-screen',
				lessonIds: ids('viber-photo'),
				task: {
					type: 'mobile-photo-sent',
					where: { channel: 'viber', conversationId: 'family', photoId: 'sea' }
				}
			},
			{
				id: 'videocall',
				target: 'phone-home',
				lessonIds: [],
				discussionOnly: ids('videocall-viber', 'viber-group')
			},
			{
				id: 'font-size',
				target: 'phone-home',
				lessonIds: ids('font-size'),
				task: { type: 'mobile-font-size-set', where: { size: 'large' } }
			},
			{
				id: 'wifi',
				target: 'phone-screen',
				lessonIds: ids('connect-wifi'),
				task: { type: 'mobile-wifi-connected', where: { ssid: 'SPITI-WIFI' } }
			},
			{
				id: 'quick',
				target: 'phone-statusbar',
				lessonIds: ids('quick-torch'),
				task: { type: 'mobile-quick-toggle', where: { tile: 'torch', on: true } }
			},
			{
				id: 'screenshot',
				target: 'phone-screen',
				lessonIds: [],
				discussionOnly: ids('screenshot')
			},
			{ id: 'camera', target: 'phone-home', lessonIds: [], discussionOnly: ids('scan-qr') },
			{
				id: 'apps',
				target: 'phone-home',
				lessonIds: [],
				discussionOnly: ids('update-app', 'install-app', 'force-close', 'night-mode')
			},
			{
				id: 'mail-reply',
				target: 'phone-screen',
				lessonIds: [],
				discussionOnly: ids('mail-reply')
			},
			{
				id: 'assistant',
				target: 'phone-home',
				lessonIds: [],
				discussionOnly: ids('assistant-alarm', 'assistant-reminder', 'assistant-ask')
			},
			{
				id: 'safety',
				target: 'phone-screen',
				lessonIds: [],
				discussionOnly: ids('scam-sms', 'two-factor', 'find-device')
			}
		]
	};
}

export const androidGuide = mobileGuide('android');
export const iphoneGuide = mobileGuide('ios');
