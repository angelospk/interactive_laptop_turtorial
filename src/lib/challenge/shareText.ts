import { localize } from '$lib/i18n/ui';

/** «45 δευτερόλεπτα», «3 λεπτά». Null when unknown or over ten minutes: then nothing is said. */
export function shareDuration(sec: number): string | null {
	if (sec <= 0 || sec > 600) return null;
	if (sec === 1) return localize('1 δευτερόλεπτο', '1 second');
	if (sec < 60) return localize(`${sec} δευτερόλεπτα`, `${sec} seconds`);
	const min = Math.round(sec / 60);
	return min === 1 ? localize('1 λεπτό', '1 minute') : localize(`${min} λεπτά`, `${min} minutes`);
}

export function shareText(lessonTitle: string, durationSec: number): string {
	const time = shareDuration(durationSec);
	return time
		? localize(
				`Έκανα το μάθημα «${lessonTitle}» σε ${time} — δοκίμασέ το κι εσύ!`,
				`I did the lesson "${lessonTitle}" in ${time} — try it too!`
			)
		: localize(
				`Έκανα το μάθημα «${lessonTitle}» — δοκίμασέ το κι εσύ!`,
				`I did the lesson "${lessonTitle}" — try it too!`
			);
}
