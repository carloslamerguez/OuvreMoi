import * as m0001 from './0001_init';

/** Migrations ordonnées. Ne jamais modifier une migration publiée : en ajouter une nouvelle. */
export const MIGRATIONS: readonly { version: number; name: string; up: string }[] = [
  { version: 1, name: 'init', up: m0001.up },
];

export const SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1]!.version;
