export type Category = { id: string; name: string };

/** AD-3: every query filters on user_id. */
export async function listCategories(db: D1Database, userId: string): Promise<Category[]> {
	const { results } = await db
		.prepare(
			'SELECT id, name FROM categories WHERE user_id = ?1 ORDER BY sort_order, created_at, name'
		)
		.bind(userId)
		.all<Category>();
	return results;
}

export async function getCategory(
	db: D1Database,
	userId: string,
	id: string
): Promise<Category | null> {
	return db
		.prepare('SELECT id, name FROM categories WHERE id = ?1 AND user_id = ?2')
		.bind(id, userId)
		.first<Category>();
}

/**
 * FR-2 / spec §9: a name whose name_key already exists for this user resolves to the existing
 * category instead of failing. Expects a name already validated by validateCategoryName.
 */
export async function createCategory(
	db: D1Database,
	userId: string,
	name: string,
	nameKey: string
): Promise<Category> {
	const now = new Date().toISOString();
	const [, found] = await db.batch<Category>([
		db
			.prepare(
				`INSERT INTO categories (id, user_id, name, name_key, sort_order, created_at, updated_at)
				 VALUES (?1, ?2, ?3, ?4, 0, ?5, ?5)
				 ON CONFLICT (user_id, name_key) DO NOTHING`
			)
			.bind(crypto.randomUUID(), userId, name, nameKey, now),
		db
			.prepare('SELECT id, name FROM categories WHERE user_id = ?1 AND name_key = ?2')
			.bind(userId, nameKey)
	]);
	const category = found.results[0];
	if (!category) throw new Error('category missing after upsert');
	return category;
}
