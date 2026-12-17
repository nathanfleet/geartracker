import { dev } from '$app/env';
import { env } from 'cloudflare:workers';
import { sequence } from '@sveltejs/kit/hooks';
import { createAuthHandle } from '#lib/server/auth-handle.ts';
import { handleServerError, logErrorResponses } from '#lib/server/logging.ts';

export const handle = sequence(logErrorResponses, createAuthHandle({ dev, env: () => env }));
export const handleError = handleServerError;
