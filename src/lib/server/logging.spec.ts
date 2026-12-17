import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';
import { handleServerError, logErrorResponses } from './logging';

const SECRET_BODY = 'name=Very+private+tent';

function event(): RequestEvent {
	return {
		request: new Request('https://gear.test/?/createCategory', {
			method: 'POST',
			body: SECRET_BODY
		}),
		url: new URL('https://gear.test/?/createCategory'),
		route: { id: '/' }
	} as unknown as RequestEvent;
}

describe('server error logging (PRD §8.3)', () => {
	const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {});
	afterEach(() => errorLog.mockClear());

	const logged = () => errorLog.mock.calls.map((args) => args.join(' ')).join('\n');

	// CQ-01 PRD §8.3
	it('logs a 5xx response with its route and status, without the body', async () => {
		await logErrorResponses({
			event: event(),
			resolve: () => Promise.resolve(new Response('boom: private details', { status: 503 }))
		});

		expect(JSON.parse(String(errorLog.mock.calls[0][0]))).toMatchObject({
			route: '/',
			status: 503
		});
		expect(logged()).not.toContain('private');
	});

	// CQ-01 PRD §8.3
	it('does not log successful or client-error responses', async () => {
		for (const status of [200, 401, 404, 422]) {
			await logErrorResponses({
				event: event(),
				resolve: () => Promise.resolve(new Response(null, { status }))
			});
		}
		expect(errorLog).not.toHaveBeenCalled();
	});

	// CQ-01 PRD §8.3
	it('logs an unexpected error with its route and status, without the request body', async () => {
		await handleServerError({
			kind: 'unknown',
			error: new Error('D1_ERROR: database is locked'),
			event: event()
		});

		expect(JSON.parse(String(errorLog.mock.calls[0][0]))).toMatchObject({
			route: '/',
			status: 500,
			error: 'D1_ERROR: database is locked'
		});
		expect(logged()).not.toContain('private');
	});

	// CQ-01 PRD §8.3: a 404 for a foreign or unknown id is expected, not a server error
	it('does not log app or framework errors below 500', async () => {
		await handleServerError({
			kind: 'app',
			error: { message: 'Not found', status: 404 },
			event: event()
		});
		await handleServerError({
			kind: 'framework',
			error: { message: 'Not found', status: 404 },
			event: event()
		});

		expect(errorLog).not.toHaveBeenCalled();
	});
});
