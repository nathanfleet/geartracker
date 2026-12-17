export type User = { id: string; email: string };

/** Spec §7: a users row is created on the first request for an email. Only the email is stored (PRD §8.2). */
export async function findOrCreateUser(db: D1Database, email: string): Promise<User> {
	const now = new Date().toISOString();
	const [, found] = await db.batch<User>([
		db
			.prepare(
				'INSERT INTO users (id, email, created_at, updated_at) VALUES (?1, ?2, ?3, ?3) ON CONFLICT (email) DO NOTHING'
			)
			.bind(crypto.randomUUID(), email, now),
		db.prepare('SELECT id, email FROM users WHERE email = ?1').bind(email)
	]);
	const user = found.results[0];
	if (!user) throw new Error('users row missing after upsert');
	return user;
}
