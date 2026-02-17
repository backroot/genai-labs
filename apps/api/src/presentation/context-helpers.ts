import type { Context } from 'hono';
import type { AuthClaims } from './app-context';

type ContextWithVars = Context & {
  get(key: 'requestId'): string;
  get(key: 'auth'): AuthClaims;
};

export const getRequestId = (c: Context): string => (c as ContextWithVars).get('requestId');

export const getAuth = (c: Context): AuthClaims => (c as ContextWithVars).get('auth');
