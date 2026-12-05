import { randomInt } from 'node:crypto';

// Sin O/0 ni I/1 para que no se confundan al dictarlo.
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateCode(): string {
  return Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
}

export function normalizeCode(s: string): string {
  return s.replace(/\s+/g, '').toUpperCase();
}
