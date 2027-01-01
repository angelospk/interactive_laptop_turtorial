import { IS_STATIC_SITE } from '$lib/runtimeConfig';

// Only the public, account-free site can serve the same lesson pages to everyone.
// Server routes need the current learner's session and redirect URL at request time.
export const prerender = IS_STATIC_SITE;
