import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Miniflare } from 'miniflare';

const MIGRATIONS_DIR = join(import.meta.dirname, '../../migrations');

/** Splits a migration file into statements (no semicolons inside string literals in our migrations). */
function statements(sql: string): string[] {
	return sql
		.split('\n')
		.filter((line) => !line.trim().startsWith('--'))
		.join('\n')
		.split(';')
		.map((s) => s.trim())
		.filter(Boolean);
}

/** A fresh in-memory D1 (Miniflare/workerd) with every migration in `migrations/` applied. */
export async function createTestDb() {
	const mf = new Miniflare({
		workers: [
			{
				config: {
					name: 'test',
					compatibilityDate: '2026-12-01',
					env: { DB: { type: 'd1', id: crypto.randomUUID() } }
				},
				legacy: {
					serviceWorkerScript:
						'addEventListener("fetch", (e) => e.respondWith(new Response(null)));'
				}
			}
		]
	});
	const db = await mf.getD1Database('DB');
	for (const file of readdirSync(MIGRATIONS_DIR)
		.filter((f) => f.endsWith('.sql'))
		.sort()) {
		const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
		await db.batch(statements(sql).map((s) => db.prepare(s)));
	}
	return { db, dispose: () => mf.dispose() };
}

/** Wraps a D1 database and counts every statement prepared or executed through it. */
export function countingDb(db: D1Database) {
	const counter = { calls: 0 };
	const wrapped = new Proxy(db, {
		get(target, prop, receiver) {
			const value: unknown = Reflect.get(target, prop, receiver);
			if (typeof value !== 'function') return value;
			return (...args: unknown[]) => {
				if (prop === 'prepare' || prop === 'exec' || prop === 'batch') counter.calls++;
				return (value as (...a: unknown[]) => unknown).apply(target, args);
			};
		}
	});
	return { db: wrapped, counter };
}
