/**
 * Applies D1 migrations from `migrations/` with the Cloudflare CLI (spec §7: schema changes only via migrations).
 *   node scripts/migrate.ts --local    local D1 used by `npm run dev` and the e2e tests
 *   node scripts/migrate.ts --remote   production D1 (needs `npx cf auth login` and the real id in cloudflare.config.ts)
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PLACEHOLDER_ID = '00000000-0000-4000-8000-000000000000';
const config = readFileSync(new URL('../cloudflare.config.ts', import.meta.url), 'utf8');
const id = /export const D1_DATABASE_ID = '([0-9a-f-]{36})'/.exec(config)?.[1];
if (!id) throw new Error('D1_DATABASE_ID not found in cloudflare.config.ts');

const remote = process.argv.includes('--remote');
if (remote && id === PLACEHOLDER_ID) {
	console.error(
		'Set D1_DATABASE_ID in cloudflare.config.ts to the production database id first (README → Deploy).'
	);
	process.exit(1);
}

const cf = fileURLToPath(new URL('../node_modules/cf/bin/cf', import.meta.url));
execFileSync(
	process.execPath,
	[cf, 'd1', 'migrations', 'apply', id, ...(remote ? [] : ['--local'])],
	{
		stdio: 'inherit'
	}
);
