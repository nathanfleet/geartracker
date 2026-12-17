import { beforeAll, describe, expect, it } from 'vitest';
import { verifyAccessJwt } from './access-jwt';
import { createAccessSigner, TEST_ACCESS } from '../../../tests/helpers/access-jwt';

describe('verifyAccessJwt', () => {
	let signer: Awaited<ReturnType<typeof createAccessSigner>>;
	beforeAll(async () => {
		signer = await createAccessSigner();
	});

	// CQ-01 AC-1
	it('returns the email of a valid Access JWT for this team and audience', async () => {
		const token = await signer.sign('owner@gmail.com');
		await expect(verifyAccessJwt(token, TEST_ACCESS, signer.keys)).resolves.toBe('owner@gmail.com');
	});

	// CQ-01 AC-5: fail safe when Access is not configured yet
	it('rejects every token while the team domain or audience is not configured', async () => {
		const token = await signer.sign('owner@gmail.com');
		await expect(
			verifyAccessJwt(token, { teamDomain: '', aud: '' }, signer.keys)
		).resolves.toBeNull();
	});
});
