// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			user?: import('$lib/types').UserSession;
			admin?: boolean;
		}
		interface PageData {
			/** Exists only in Greek: the layout shows a notice instead of the page. */
			untranslated?: boolean;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
