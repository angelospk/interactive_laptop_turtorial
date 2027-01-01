import { onMount } from 'svelte';
import { learnerDevice } from './learnerDevice';
import { phoneInHand } from './phoneLearning';

// Defer the physical-device check until hydration, even on the static site.
// A mouse user can still narrow the window without losing the full practice.
export function phoneSurface() {
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});
	return {
		get ready() {
			return mounted;
		},
		get platform() {
			if (!mounted) return null;
			const preferred = learnerDevice() ?? null;
			const phone = phoneInHand(
				navigator,
				window.matchMedia('(pointer: coarse) and (hover: none)').matches,
				preferred
			);
			// A phone course may be changed explicitly, e.g. to follow a relative’s iPhone.
			return phone && (preferred === 'android' || preferred === 'iphone') ? preferred : phone;
		}
	};
}
