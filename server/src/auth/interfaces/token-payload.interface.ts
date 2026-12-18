export interface TokenPayload {
  sub: string; // user UUID
  phone: string | null; // stable identifier when present
  role: string;
  requiresPasswordSetup?: boolean;
}

export interface RefreshTokenPayload extends TokenPayload {
  tokenFamily: string; // rotation family — detects refresh token reuse
}
