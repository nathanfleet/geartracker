/**
 * PRD §8.2 / NFR Security: all SQL is parameterised. Every `.prepare(...)` / `.exec(...)` call must
 * take a single string literal (no `${}` interpolation, no `+` concatenation, no variables);
 * values go through `.bind()`. Run: `node scripts/check-sql.ts [dir]` (exit 1 on findings).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SQL_CALL = /\.(prepare|exec)\s*\(/g;

/** Returns the text of the call's arguments, from just after `(` to the matching `)`. */
function callArguments(source: string, start: number): string {
	let depth = 1;
	let quote: string | null = null;
	for (let i = start; i < source.length; i++) {
		const ch = source[i];
		if (quote) {
			if (ch === '\\') i++;
			else if (ch === quote) quote = null;
		} else if (ch === "'" || ch === '"' || ch === '`') quote = ch;
		else if (ch === '(') depth++;
		else if (ch === ')' && --depth === 0) return source.slice(start, i);
	}
	return source.slice(start);
}

const SINGLE_LITERAL =
	/^\s*(?:'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\$]|\\.|\$(?!\{))*`)\s*,?\s*$/;

export function findUnsafeSql(source: string, file: string): string[] {
	const findings: string[] = [];
	for (const match of source.matchAll(SQL_CALL)) {
		const args = callArguments(source, match.index + match[0].length);
		if (!SINGLE_LITERAL.test(args)) {
			const line = source.slice(0, match.index).split('\n').length;
			findings.push(
				`${file}:${line}: .${match[1]}() must take one SQL string literal; bind values with .bind()`
			);
		}
	}
	return findings;
}

export function scanDirectory(dir: string): string[] {
	const findings: string[] = [];
	for (const entry of readdirSync(dir, { withFileTypes: true, recursive: true })) {
		if (
			!entry.isFile() ||
			!/\.(ts|js|svelte)$/.test(entry.name) ||
			/\.(spec|test)\.ts$/.test(entry.name)
		) {
			continue;
		}
		const path = join(entry.parentPath, entry.name);
		findings.push(...findUnsafeSql(readFileSync(path, 'utf8'), path));
	}
	return findings;
}

if (import.meta.main) {
	const findings = scanDirectory(process.argv[2] ?? 'src');
	for (const finding of findings) console.error(finding);
	if (findings.length > 0) process.exit(1);
	console.log('check-sql: all SQL is parameterised');
}
