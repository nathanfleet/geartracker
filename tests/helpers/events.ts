import type { RequestEvent } from '@sveltejs/kit';
import { TEST_ACCESS } from './access-jwt';

type EventOptions = {
	db: D1Database;
	path?: string;
	routeId?: string;
	method?: string;
	headers?: Record<string, string>;
	form?: Record<string, string>;
	params?: Record<string, string>;
	locals?: Partial<App.Locals>;
};

/** A SvelteKit RequestEvent wired to a real (Miniflare) D1, as the Cloudflare adapter would build it. */
export function requestEvent(options: EventOptions): RequestEvent {
	const url = new URL(options.path ?? '/', 'https://gear.test');
	const body = options.form ? new URLSearchParams(options.form) : undefined;
	const request = new Request(url, {
		method: options.method ?? (body ? 'POST' : 'GET'),
		headers: options.headers,
		body
	});
	return {
		request,
		url,
		params: options.params ?? {},
		route: { id: options.routeId ?? '/' },
		locals: { db: options.db, ...options.locals } as App.Locals,
		cookies: { get: () => undefined, getAll: () => [], set() {}, delete() {}, serialize: () => '' },
		fetch,
		getClientAddress: () => '127.0.0.1',
		setHeaders() {},
		isDataRequest: false,
		isSubRequest: false,
		isRemoteRequest: false,
		tracing: {} as never
	} as unknown as RequestEvent;
}

/** The bindings the auth handle reads, pointing at a test D1 and the test Access team. */
export function testEnv(db: D1Database) {
	return () => ({
		DB: db,
		ACCESS_TEAM_DOMAIN: TEST_ACCESS.teamDomain,
		ACCESS_AUD: TEST_ACCESS.aud
	});
}
