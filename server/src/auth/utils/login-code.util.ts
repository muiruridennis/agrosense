// auth/login-code.util.ts

import { randomBytes, createHash } from 'crypto';

/**
 * Alphabet chosen to avoid confusable characters:
 *   no 0/O, no 1/I/L, no 5/S, no 8/B
 * 32 characters. 6 chars = 32^6 = ~1 billion combinations.
 */
const ALPHABET = 'ACDEFGHJKMNPQRTUVWXY234679';

const CODE_LENGTH = 6;

/** Generates a plaintext code like "A7K9XM" plus its hash. */
export function generateLoginCode(): { plaintext: string; hash: string } {
  const bytes = randomBytes(CODE_LENGTH);
  let plaintext = '';

  for (let i = 0; i < CODE_LENGTH; i++) {
    plaintext += ALPHABET[bytes[i] % ALPHABET.length];
  }

  return {
    plaintext,
    hash: hashLoginCode(plaintext),
  };
}

/** Hash must be deterministic and match on both generation and verification. */
export function hashLoginCode(plaintext: string): string {
  const normalized = normalizeLoginCode(plaintext);
  return createHash('sha256').update(normalized).digest('hex');
}

/** Strips formatting so "A7K-9XM" and "a7k9xm" hash to the same value. */
export function normalizeLoginCode(input: string): string {
  return input.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

/** For display: "A7K9XM" → "A7K-9XM" */
export function formatLoginCode(plaintext: string): string {
  const normalized = normalizeLoginCode(plaintext);
  if (normalized.length !== 6) return normalized;
  return `${normalized.slice(0, 3)}-${normalized.slice(3)}`;
}