import { encodeTime, ulid, ulidTime } from '../ulid';

describe('ulid', () => {
  it('fait 26 caractères Crockford', () => {
    expect(ulid()).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
  });

  it('encode et décode le temps', () => {
    const t = Date.UTC(2026, 11, 2, 14, 32, 5, 123);
    expect(ulidTime(ulid(t))).toBe(t);
    expect(encodeTime(0)).toBe('0000000000');
  });

  it('est triable dans le temps', () => {
    const ids = [3, 1, 2].map((s) => ulid(1_700_000_000_000 + s * 1000));
    expect([...ids].sort()).toEqual([ids[1], ids[2], ids[0]]);
  });

  it('partie aléatoire déterministe avec un générateur fixe', () => {
    const zeros = () => new Uint8Array(10);
    const ff = () => new Uint8Array(10).fill(255);
    expect(ulid(0, zeros).slice(10)).toBe('0000000000000000');
    expect(ulid(0, ff).slice(10)).toBe('ZZZZZZZZZZZZZZZZ');
  });

  it('refuse un temps invalide', () => {
    expect(() => encodeTime(-1)).toThrow();
  });
});
