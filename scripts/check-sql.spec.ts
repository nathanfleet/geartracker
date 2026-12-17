import { describe, expect, it } from 'vitest';
import { findUnsafeSql, scanDirectory } from './check-sql';

describe('SQL parameterisation check (PRD §8.2)', () => {
	// CQ-01 PRD §8.2
	it.each([
		['template interpolation', 'db.prepare(`SELECT * FROM users WHERE email = ${email}`)'],
		['string concatenation', "db.prepare('SELECT * FROM users WHERE email = ' + email)"],
		['a variable holding built SQL', 'db.prepare(sql)'],
		['exec with interpolation', 'db.exec(`DELETE FROM categories WHERE id = ${id}`)']
	])('flags %s', (_label, source) => {
		expect(findUnsafeSql(source, 'example.ts')).toHaveLength(1);
	});

	// CQ-01 PRD §8.2
	it.each([
		[
			'a single-quoted literal with bind',
			"db.prepare('SELECT id FROM users WHERE email = ?1').bind(email)"
		],
		[
			'a multi-line template literal without ${}',
			'db\n\t.prepare(\n\t\t`SELECT id\n\t\t FROM users`\n\t)'
		]
	])('allows %s', (_label, source) => {
		expect(findUnsafeSql(source, 'example.ts')).toEqual([]);
	});

	// CQ-01 PRD §8.2
	it('finds no unsafe SQL in src/', () => {
		expect(scanDirectory('src')).toEqual([]);
	});
});
