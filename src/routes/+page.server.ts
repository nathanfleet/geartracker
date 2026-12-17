import { fail } from '@sveltejs/kit';
import { createCategory, listCategories } from '#lib/server/categories.ts';
import { validateCategoryName } from '#lib/server/category-name.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({
	categories: await listCategories(locals.db, locals.user.id)
});

export const actions: Actions = {
	createCategory: async ({ request, locals }) => {
		const raw = (await request.formData()).get('name');
		const name = typeof raw === 'string' ? raw : '';
		const result = validateCategoryName(name);
		if (!result.ok) {
			return fail(422, { name, error: result.message });
		}
		const category = await createCategory(locals.db, locals.user.id, result.name, result.nameKey);
		return { created: category };
	}
};
