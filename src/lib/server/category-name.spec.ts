import { describe, expect, it } from 'vitest';
import { NAME_LENGTH_MESSAGE, validateCategoryName } from './category-name';

describe('validateCategoryName', () => {
	// CQ-01 AC-2
	it('trims surrounding whitespace and derives a lower-case name_key', () => {
		expect(validateCategoryName('  Rain shell ')).toEqual({
			ok: true,
			name: 'Rain shell',
			nameKey: 'rain shell'
		});
	});

	// CQ-01 AC-4
	it.each([
		['1 character', 'a'],
		['60 characters', 'x'.repeat(60)],
		['60 characters once trimmed', `  ${'x'.repeat(60)}  `]
	])('accepts a name of %s', (_label, raw) => {
		expect(validateCategoryName(raw).ok).toBe(true);
	});

	// CQ-01 AC-4 (error)
	it.each([
		['an empty name', ''],
		['a whitespace-only name', '   '],
		['a 61-character name', 'x'.repeat(61)]
	])('rejects %s with "Name must be 1–60 characters"', (_label, raw) => {
		expect(validateCategoryName(raw)).toEqual({ ok: false, message: NAME_LENGTH_MESSAGE });
		expect(NAME_LENGTH_MESSAGE).toBe('Name must be 1–60 characters');
	});
});
