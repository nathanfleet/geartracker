import { test as base, expect, type Browser } from '@playwright/test';

export const DEV_IDENTITY_HEADER = 'X-Dev-User-Email';

export function uniqueEmail(label: string) {
	return `${label}-${crypto.randomUUID().slice(0, 8)}@gmail.com`;
}

/** A browser context signed in as `email`, standing in for one device. */
export async function signedInPage(
	browser: Browser,
	email: string,
	viewport?: { width: number; height: number } | null
) {
	const context = await browser.newContext({
		extraHTTPHeaders: { [DEV_IDENTITY_HEADER]: email },
		...(viewport ? { viewport } : {})
	});
	return context.newPage();
}

export const test = base.extend<{ email: string }>({
	// eslint-disable-next-line no-empty-pattern
	email: async ({}, use, testInfo) => use(uniqueEmail(`owner-${testInfo.project.name}`)),
	page: async ({ page, email }, use) => {
		await page.context().setExtraHTTPHeaders({ [DEV_IDENTITY_HEADER]: email });
		await use(page);
	}
});

export { expect };
