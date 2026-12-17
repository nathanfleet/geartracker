import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

/** Access team domain (e.g. `myteam.cloudflareaccess.com`) and the application's AUD tag. Config, not secrets. */
export type AccessConfig = { teamDomain: string; aud: string };

const remoteKeySets = new Map<string, JWTVerifyGetKey>();

function accessKeys(teamDomain: string): JWTVerifyGetKey {
	let keys = remoteKeySets.get(teamDomain);
	if (!keys) {
		keys = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`));
		remoteKeySets.set(teamDomain, keys);
	}
	return keys;
}

/**
 * AD-2: trust the identity only after verifying the `Cf-Access-Jwt-Assertion` JWT against the
 * Access team's public keys. Returns the verified email, or null for any token that does not verify.
 */
export async function verifyAccessJwt(
	token: string,
	config: AccessConfig,
	keys?: JWTVerifyGetKey
): Promise<string | null> {
	if (!config.teamDomain || !config.aud) return null;
	try {
		const { payload } = await jwtVerify(token, keys ?? accessKeys(config.teamDomain), {
			issuer: `https://${config.teamDomain}`,
			audience: config.aud,
			algorithms: ['RS256']
		});
		return typeof payload.email === 'string' && payload.email ? payload.email : null;
	} catch {
		return null;
	}
}
