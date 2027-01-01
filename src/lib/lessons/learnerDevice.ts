import { page } from '$app/state';
import { localProgress } from '$lib/localProgress.svelte';
import { IS_STATIC_SITE } from '$lib/runtimeConfig';
import type { LearnerDevice } from './shortcuts';

// A local learner has no account. Prefer the device they chose over the
// computer they happen to be using to practise today.
export function learnerDevice(): LearnerDevice {
	return IS_STATIC_SITE
		? localProgress.preferredDevice
		: (page.data?.user?.preferredDevice ?? null);
}
