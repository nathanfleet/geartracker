import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTVerifyGetKey } from 'jose';

export const TEST_ACCESS = { teamDomain: 'gear-test.cloudflareaccess.com', aud: 'test-aud-tag' };

/** A signing key and the matching JWKS, standing in for https://<team>/cdn-cgi/access/certs. */
export async function createAccessSigner() {
	const { privateKey, publicKey } = await generateKeyPair('RS256');
	const jwk = { ...(await exportJWK(publicKey)), kid: 'test-key', alg: 'RS256' };
	const keys: JWTVerifyGetKey = createLocalJWKSet({ keys: [jwk] });

	async function sign(email: string, overrides: { iss?: string; aud?: string } = {}) {
		return new SignJWT({ email })
			.setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
			.setIssuer(overrides.iss ?? `https://${TEST_ACCESS.teamDomain}`)
			.setAudience(overrides.aud ?? TEST_ACCESS.aud)
			.setSubject(crypto.randomUUID())
			.setIssuedAt()
			.setExpirationTime('5m')
			.sign(privateKey);
	}

	return { keys, sign };
}
