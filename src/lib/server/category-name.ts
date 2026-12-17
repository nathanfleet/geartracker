export const NAME_LENGTH_MESSAGE = 'Name must be 1–60 characters';
const MAX_NAME_LENGTH = 60;

export type NameResult =
	{ ok: true; name: string; nameKey: string } | { ok: false; message: string };

/** FR-2: names are 1–60 characters after trimming; uniqueness ignores case and surrounding whitespace. */
export function validateCategoryName(raw: string): NameResult {
	const name = raw.trim();
	if (name.length < 1 || name.length > MAX_NAME_LENGTH) {
		return { ok: false, message: NAME_LENGTH_MESSAGE };
	}
	return { ok: true, name, nameKey: name.toLowerCase() };
}
