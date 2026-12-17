import { expect, signedInPage, test, uniqueEmail } from './fixtures';

async function hasNoHorizontalScroll(page: import('@playwright/test').Page) {
	return page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
}

test.describe('CQ-01 sign in and create my first category', () => {
	// CQ-01 AC-1
	test('a first-time user sees the empty state', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByText('Create your first category')).toBeVisible();
	});

	// CQ-01 AC-2, AC-3, AC-7
	test('creates "Rain shell", keeps it after reload and opens it', async ({ page }) => {
		await page.goto('/');
		await page.getByLabel('New category').fill('  Rain shell ');
		await page.getByRole('button', { name: 'Create' }).click();

		const link = page.getByRole('link', { name: 'Rain shell', exact: true });
		await expect(link).toBeVisible();
		await expect(page.getByText('Create your first category')).toHaveCount(0);
		expect(await hasNoHorizontalScroll(page)).toBe(true);

		await page.reload();
		await expect(link).toBeVisible();

		await link.click();
		await expect(page).toHaveURL(/\/c\/[0-9a-f-]{36}$/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rain shell');
		await expect(page.getByText('No products yet')).toBeVisible();
		expect(await hasNoHorizontalScroll(page)).toBe(true);
	});

	// CQ-01 AC-2: another device signed in as the same user
	test('shows the category on another device signed in as the same user', async ({
		page,
		email,
		browser
	}) => {
		await page.goto('/');
		await page.getByLabel('New category').fill('Rain shell');
		await page.getByRole('button', { name: 'Create' }).click();
		await expect(page.getByRole('link', { name: 'Rain shell', exact: true })).toBeVisible();

		const otherDevice = await signedInPage(browser, email, { width: 375, height: 812 });
		await otherDevice.goto('/');
		await expect(otherDevice.getByRole('link', { name: 'Rain shell', exact: true })).toBeVisible();
		await otherDevice.context().close();
	});

	// CQ-01 AC-4 (error)
	for (const [label, name] of [
		['an empty name', ''],
		['a 61-character name', 'x'.repeat(61)]
	] as const) {
		test(`rejects ${label} inline with 422 and saves nothing`, async ({ page }) => {
			await page.goto('/');
			await page.getByLabel('New category').fill(name);
			const response = page.waitForResponse((r) => r.request().method() === 'POST');
			await page.getByRole('button', { name: 'Create' }).click();

			expect((await response).status()).toBe(422);
			await expect(page.getByRole('alert')).toHaveText('Name must be 1–60 characters');
			await expect(page.getByLabel('New category')).toHaveAttribute('aria-invalid', 'true');

			await page.reload();
			await expect(page.getByText('Create your first category')).toBeVisible();
		});
	}

	// CQ-01 AC-4 (error), without JavaScript: the plain form post also answers 422
	test('answers 422 to a plain form post with an empty name', async ({ request, email }) => {
		const response = await request.post('/?/createCategory', {
			headers: { 'X-Dev-User-Email': email, origin: 'http://localhost:5174' },
			form: { name: '   ' }
		});
		expect(response.status()).toBe(422);
	});

	// CQ-01 AC-5 (error)
	test('answers 401 to a request with no identity', async ({ playwright, baseURL }) => {
		const anonymous = await playwright.request.newContext({ baseURL });
		expect((await anonymous.get('/')).status()).toBe(401);
		expect(
			(
				await anonymous.post('/?/createCategory', {
					form: { name: 'Rain shell' },
					headers: { origin: baseURL! }
				})
			).status()
		).toBe(401);
		await anonymous.dispose();
	});

	// CQ-01 AC-6 (error)
	test("shows the 404 page for another user's category, as for an unknown id", async ({
		page,
		browser
	}) => {
		const other = await signedInPage(browser, uniqueEmail('other'));
		await other.goto('/');
		await other.getByLabel('New category').fill('Tent');
		await other.getByRole('button', { name: 'Create' }).click();
		await other.getByRole('link', { name: 'Tent' }).click();
		await expect(other.getByRole('heading', { level: 1 })).toHaveText('Tent');
		const othersPath = new URL(other.url()).pathname;
		await other.context().close();

		for (const path of [othersPath, `/c/${crypto.randomUUID()}`]) {
			const response = await page.goto(path);
			expect(response?.status()).toBe(404);
			await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
			await expect(page.getByText('Tent')).toHaveCount(0);
		}
		await page.getByRole('link', { name: 'Back to your categories' }).click();
		await expect(page).toHaveURL(/\/$/);
	});
});
