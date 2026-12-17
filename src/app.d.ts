// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface Locals {
			/** The signed-in user, set by hooks.server.ts after the Access JWT (or dev header) is verified. */
			user: { id: string; email: string };
			/** The D1 binding, put here by hooks.server.ts so routes never read `cloudflare:workers` directly. */
			db: D1Database;
		}
	}
}

export {};
