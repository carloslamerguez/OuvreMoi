import { getRandomBytes } from 'expo-crypto';

import { ulid } from '@/domain/ulid';

export const newId = (now: number = Date.now()) => ulid(now, getRandomBytes);

export const deviceTimeZone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris';
  } catch {
    return 'Europe/Paris';
  }
};
