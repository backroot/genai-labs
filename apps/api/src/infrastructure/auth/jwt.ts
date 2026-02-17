import { SignJWT, jwtVerify } from 'jose';

const encoder = new TextEncoder();

/** JWT を発行する */
export const signJwt = async (payload: Record<string, unknown>, secret: string, expiresIn = '1h') => {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(encoder.encode(secret));
};

/** JWT を検証する */
export const verifyJwt = async <T>(token: string, secret: string): Promise<T> => {
  const { payload } = await jwtVerify(token, encoder.encode(secret));
  return payload as T;
};
