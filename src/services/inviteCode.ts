import { randomInt } from 'crypto';

/** 32 symbols: no 0/O/1/I, so codes survive being read aloud or retyped. */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const LENGTH = 10; // 32^10 ≈ 1.1e15 (~50 bits); joins are also rate-limited.

export function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < LENGTH; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

/** Accepts what people paste: "k7qx-29md xy", spaces, dashes, lowercase. */
export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[^0-9A-Z]/g, '');
}
