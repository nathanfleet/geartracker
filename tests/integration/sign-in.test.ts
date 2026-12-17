import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAuthHandle } from '#lib/server/auth-handle.ts';
import { createAccessSigner } from '../helpers/access-jwt';
import { countingDb, createTestDb } from '../helpers/d1';
import { requestEvent, testEnv } from '../helpers/events';

describe('sign-in through the Access JWT', () => {
	let env: Awaited<ReturnType<typeof createTestDb>>;
	let signer: Awaited<ReturnType<typeof createAccessSigner>>;

	beforeEach(async () => {
		env = await createTestDb();
		signer = await createAccessSigner();
	});
	afterEach(() => env?.dispose());

	async function signedInRequest(email: string) {
		const handle = createAuthHandle({ dev: false, keys: signer.keys, env: testEnv(env.db) });
		const event = requestEvent({
			db: env.db,
			headers: { 'Cf-Access-Jwt-Assertion': await signer.sign(email) }
		});
		const resolve = vi.fn(() => Promise.resolve(new Response('ok')));
		const response = await handle({ event, resolve });
		return { event, resolve, response };
	}

	// CQ-01 AC-1
	it('creates a users row for a first-time email and puts the user on locals', async () => {
		const { event, response } = await signedInRequest('owner@gmail.com');

		expect(response.status).toBe(200);
		const rows = await env.db
			.prepare('SELECT id, email FROM users')
			.all<{ id: string; email: string }>();
		expect(rows.results).toEqual([{ id: expect.any(String), email: 'owner@gmail.com' }]);
		expect(event.locals.user).toEqual(rows.results[0]);
	});

	// CQ-01 AC-1 / AC-2: a second request (or a second device) finds the same user
	it('reuses the existing users row on later requests', async () => {
		const first = await signedInRequest('owner@gmail.com');
		const second = await signedInRequest('owner@gmail.com');

		const count = await env.db.prepare('SELECT COUNT(*) AS n FROM users').first<number>('n');
		expect(count).toBe(1);
		expect(second.event.locals.user).toEqual(first.event.locals.user);
	});

	// CQ-01 AC-5 (error)
	it.each([
		['loads /', { path: '/' }],
		['calls the create action', { path: '/?/createCategory', form: { name: 'Rain shell' } }]
	])(
		'answers 401 without touching the database when a request with no JWT %s',
		async (_label, shape) => {
			const { db, counter } = countingDb(env.db);
			const handle = createAuthHandle({ dev: false, keys: signer.keys, env: testEnv(db) });
			const resolve = vi.fn(() => Promise.resolve(new Response('ok')));

			const response = await handle({ event: requestEvent({ db, ...shape }), resolve });

			expect(response.status).toBe(401);
			expect(resolve).not.toHaveBeenCalled();
			expect(counter.calls).toBe(0);
		}
	);

	// CQ-01 AC-5 (error): the dev header only stands in for Access in dev builds
	it('ignores the dev identity header outside a dev build', async () => {
		const { db, counter } = countingDb(env.db);
		const handle = createAuthHandle({ dev: false, keys: signer.keys, env: testEnv(db) });
		const resolve = vi.fn(() => Promise.resolve(new Response('ok')));
		const event = requestEvent({ db, headers: { 'X-Dev-User-Email': 'owner@gmail.com' } });

		const response = await handle({ event, resolve });

		expect(response.status).toBe(401);
		expect(counter.calls).toBe(0);
	});

	// CQ-01 scope: dev-only identity header for local development
	it('accepts the dev identity header in a dev build', async () => {
		const handle = createAuthHandle({ dev: true, env: testEnv(env.db) });
		const event = requestEvent({ db: env.db, headers: { 'X-Dev-User-Email': 'owner@gmail.com' } });

		const response = await handle({ event, resolve: () => Promise.resolve(new Response('ok')) });

		expect(response.status).toBe(200);
		expect(event.locals.user.email).toBe('owner@gmail.com');
	});
});
