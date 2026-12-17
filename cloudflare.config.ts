import { bindings, defineConfig } from 'cf/config';

// Cloudflare Worker config (AD-1). Access team domain and AUD tag are config, not secrets (CQ-01 tech notes).
// They are filled in once the Access application exists; until then every request without a dev identity gets 401.
export const D1_DATABASE_ID = '4957392b-35b7-4a01-893c-5efaed30c578';

export default defineConfig({
	worker: {
		name: 'gear-tracker',
		compatibilityDate: '2026-12-01',
		observability: { enabled: true },
		// One hostname only (workers.dev), so one Access application covers every way in (PRD §8.2).
		previewUrls: false,
		env: {
			DB: bindings.d1({ name: 'gear-tracker', id: D1_DATABASE_ID }),
			ACCESS_TEAM_DOMAIN: bindings.text(''),
			ACCESS_AUD: bindings.text('')
		}
	}
});
