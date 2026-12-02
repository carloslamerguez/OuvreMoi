/**
 * ULID : 48 bits de temps (ms) + 80 bits aléatoires, en base32 Crockford.
 * Triable dans le temps, sans collision lors de la fusion d'une sauvegarde.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export type RandomBytes = (n: number) => Uint8Array;

export const mathRandomBytes: RandomBytes = (n) => {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256);
  return out;
};

export function encodeTime(ms: number): string {
  if (!Number.isInteger(ms) || ms < 0 || ms > 2 ** 48 - 1) throw new Error(`ULID: temps invalide ${ms}`);
  let out = '';
  let t = ms;
  for (let i = 0; i < 10; i++) {
    out = ALPHABET[t % 32] + out;
    t = Math.floor(t / 32);
  }
  return out;
}

export function encodeRandom(bytes: Uint8Array): string {
  // 80 bits -> 16 caractères de 5 bits
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
    value &= (1 << bits) - 1;
  }
  return out;
}

export function ulid(now: number = Date.now(), random: RandomBytes = mathRandomBytes): string {
  return encodeTime(now) + encodeRandom(random(10));
}

export function ulidTime(id: string): number {
  let t = 0;
  for (const c of id.slice(0, 10)) {
    const v = ALPHABET.indexOf(c);
    if (v < 0) throw new Error(`ULID invalide : ${id}`);
    t = t * 32 + v;
  }
  return t;
}
