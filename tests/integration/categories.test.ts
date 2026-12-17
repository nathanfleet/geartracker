import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NAME_LENGTH_MESSAGE } from '#lib/server/category-name.ts';
import { findOrCreateUser, type User } from '#lib/server/users.ts';
import { actions, load as loadHome } from '../../src/routes/+page.server';
import { load as loadCategory } from '../../src/routes/c/[categoryId]/+page.server';
import { createTestDb } from '../helpers/d1';
import { requestEvent } from '../helpers/events';

describe('categories', () => {
	let env: Awaited<ReturnType<typeof createTestDb>>;
	let owner: User;

	beforeEach(async () => {
		env = await createTestDb();
		owner = await findOrCreateUser(env.db, 'owner@gmail.com');
	});
	afterEach(() => env?.dispose());

	const home = (user: User) =>
		loadHome(requestEvent({ db: env.db, locals: { user } }) as never) as Promise<{
			categories: { id: string; name: string }[];
		}>;
	const create = (user: User, name: string) =>
		actions.createCategory(
			requestEvent({
				db: env.db,
				path: '/?/createCategory',
				form: { name },
				locals: { user }
			}) as never
		);
	const open = (user: User, categoryId: string) =>
		loadCategory(
			requestEvent({
				db: env.db,
				path: `/c/${categoryId}`,
				routeId: '/c/[categoryId]',
				params: { categoryId },
				locals: { user }
			}) as never
		) as Promise<{ category: { id: string; name: string } }>;
	const categoryCount = () =>
		env.db.prepare('SELECT COUNT(*) AS n FROM categories').first<number>('n');

	// CQ-01 AC-1
	it('lists no categories for a new user, so / shows the empty state', async () => {
		expect((await home(owner)).categories).toEqual([]);
	});

	// CQ-01 AC-2
	it('creates "  Rain shell " as "Rain shell" and lists it on later loads', async () => {
		await create(owner, '  Rain shell ');

		expect((await home(owner)).categories).toEqual([
			{ id: expect.any(String), name: 'Rain shell' }
		]);
	});

	// CQ-01 AC-2: another device signed in as the same user sees the same server data
	it('shows the category to the same user signing in again from another device', async () => {
		await create(owner, 'Rain shell');
		const sameUserElsewhere = await findOrCreateUser(env.db, 'owner@gmail.com');

		expect((await home(sameUserElsewhere)).categories.map((c) => c.name)).toEqual(['Rain shell']);
	});

	// CQ-01 scope: duplicate name_key returns the existing category (FR-2, spec §9)
	it('reuses the existing category when "rain shell " differs only in case and whitespace', async () => {
		await create(owner, 'Rain shell');
		await create(owner, 'rain shell ');

		expect((await home(owner)).categories.map((c) => c.name)).toEqual(['Rain shell']);
		expect(await categoryCount()).toBe(1);
	});

	// CQ-01 AC-3
	it('opens a category by id with its name', async () => {
		await create(owner, 'Rain shell');
		const [created] = (await home(owner)).categories;

		expect((await open(owner, created.id)).category).toEqual({
			id: created.id,
			name: 'Rain shell'
		});
	});

	// CQ-01 AC-4 (error)
	it.each([
		['an empty name', ''],
		['a 61-character name', 'x'.repeat(61)]
	])('rejects %s with 422 and "Name must be 1–60 characters", saving nothing', async (_l, name) => {
		const result = await create(owner, name);

		expect(result).toMatchObject({ status: 422, data: { name, error: NAME_LENGTH_MESSAGE } });
		expect(await categoryCount()).toBe(0);
	});

	// CQ-01 AC-6 (error)
	it("answers 404 for another user's category id, exactly as for an unknown id", async () => {
		const other = await findOrCreateUser(env.db, 'other@gmail.com');
		await create(other, 'Tent');
		const [othersCategory] = (await home(other)).categories;

		const foreign = await open(owner, othersCategory.id).catch((e: unknown) => e);
		const unknown = await open(owner, crypto.randomUUID()).catch((e: unknown) => e);

		expect(foreign).toMatchObject({ status: 404 });
		expect(unknown).toEqual(foreign);
		expect((await home(owner)).categories).toEqual([]);
	});
});
