import type { RequestEvent } from '@sveltejs/kit';
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';

/**
 * PRD §8.3: server errors go to Workers logs as one JSON line with the route and status.
 * Request and response bodies are never logged.
 */
function logServerError(event: RequestEvent, status: number, error?: unknown) {
	const entry: Record<string, unknown> = {
		level: 'error',
		method: event.request.method,
		route: event.route.id,
		status
	};
	if (error !== undefined)
		entry.error = error instanceof Error ? error.message : JSON.stringify(error);
	console.error(JSON.stringify(entry));
}

export const logErrorResponses: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	if (response.status >= 500) logServerError(event, response.status);
	return response;
};

export const handleServerError: HandleServerError = ({ kind, error, event }) => {
	const status =
		kind === 'unknown' ? 500 : ((error as { status?: number } | undefined)?.status ?? 500);
	if (status >= 500) logServerError(event, status, kind === 'unknown' ? error : undefined);
};
