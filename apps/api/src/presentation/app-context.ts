export interface AuthClaims {
  sub: string;
  email: string;
  role: 'admin' | 'editor' | 'viewer';
  tenantId: string;
}

export type AppEnv = {
  Variables: {
    requestId: string;
    auth: AuthClaims;
  };
};
