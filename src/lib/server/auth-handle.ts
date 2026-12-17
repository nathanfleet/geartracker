import type { Handle } from '@sveltejs/kit/hooks';
import type { JWTVerifyGetKey } from 'jose';
import { verifyAccessJwt } from './access-jwt';
import { findOrCreateUser } from './users';

export const ACCESS_JWT_HEADER = 'Cf-Access-Jwt-Assertion';
/** Dev-only stand-in for Access during `vite dev` (AD-2). Ignored unless `dev` is true. */
export const DEV_IDENTITY_HEADER = 'X-Dev-User-Email';

export type AuthHandleOptions = {
	/** True only in local development builds (`$app/env` `dev`). */
	dev: boolean;
	/** The Worker's bindings (`env` from `cloudflare:workers`; injected so tests can pass their own D1). */
	env: () => { DB: D1Database; ACCESS_TEAM_DOMAIN: string; ACCESS_AUD: string };
	/** Override the Access public keys (tests). Defaults to the team's /cdn-cgi/access/certs. */
	keys?: JWTVerifyGetKey;
};

async function identify(
	request: Request,
	env: ReturnType<AuthHandleOptions['env']>,
	options: AuthHandleOptions
) {
	if (options.dev) {
		const devEmail = request.headers.get(DEV_IDENTITY_HEADER)?.trim();
		if (devEmail) return devEmail;
	}
	const token = request.headers.get(ACCESS_JWT_HEADER);
	if (!token) return null;
	return verifyAccessJwt(
		token,
		{ teamDomain: env.ACCESS_TEAM_DOMAIN, aud: env.ACCESS_AUD },
		options.keys
	);
}

/**
 * FR-1 / AD-2: every request must carry a verified identity. Without one the app answers 401
 * before any route runs, so no row is read or written. The user is then found or created by email.
 */
export function createAuthHandle(options: AuthHandleOptions): Handle {
	return async ({ event, resolve }) => {
		const env = options.env();
		const email = await identify(event.request, env, options);
		if (!email) {
			return new Response('Unauthorized', { status: 401 });
		}
		event.locals.db = env.DB;
		event.locals.user = await findOrCreateUser(env.DB, email.toLowerCase());
		return resolve(event);
	};
}
