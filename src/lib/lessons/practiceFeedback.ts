import { getContext, setContext } from 'svelte';

/** A lesson reports only meaningful actions. Never pass typed values or the target of a click. */
export interface PracticeFeedback {
	miss(): void;
	progress(): void;
	guide(open: boolean, automatic?: boolean): void;
	register(show: () => void): () => void;
}

const key = Symbol('practice-feedback');
const standalone: PracticeFeedback = {
	miss() {},
	progress() {},
	guide() {},
	register() {
		return () => {};
	}
};

export function providePracticeFeedback(feedback: PracticeFeedback) {
	setContext(key, feedback);
}

/** Standalone demos and the playground have no lesson record. */
export function getPracticeFeedback(): PracticeFeedback {
	return getContext<PracticeFeedback | undefined>(key) ?? standalone;
}
