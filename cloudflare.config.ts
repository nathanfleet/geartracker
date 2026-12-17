import { bindings, defineConfig } from 'cf/config';

// Cloudflare Worker config (AD-1). Access team domain and AUD tag are config, not secrets (CQ-01 tech notes).
// They are filled in once the Access application exists; until then every request without a dev identity gets 401.
export const D1_DATABASE_ID = '00000000-0000-4000-8000-000000000000';

export default defineConfig({
	worker: {
		name: 'gear-tracker',
		compatibilityDate: '2026-12-01',
		observability: { enabled: true },
		env: {
			// TODO(owner): replace with the production D1 id from `cf d1 create gear-tracker` (README → Deploy).
			DB: bindings.d1({ name: 'gear-tracker', id: D1_DATABASE_ID }),
			ACCESS_TEAM_DOMAIN: bindings.text(''),
			ACCESS_AUD: bindings.text('')
		}
	}
});
