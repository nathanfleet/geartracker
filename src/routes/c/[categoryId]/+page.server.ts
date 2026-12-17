import { error } from '@sveltejs/kit';
import { getCategory } from '#lib/server/categories.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const category = await getCategory(locals.db, locals.user.id, params.categoryId);
	// Spec §8: another user's id and an unknown id are indistinguishable.
	if (!category) error(404, 'Not found');
	return { category };
};
