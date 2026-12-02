/**
 * Adaptateur web minimal reproduisant le sous-ensemble de l'API expo-sqlite utilisé par l'appli
 * (execAsync, runAsync, getFirstAsync, getAllAsync, withTransactionAsync, withExclusiveTransactionAsync).
 * Uniquement pour l'aperçu navigateur.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import type { BindParams, Database, SqlValue } from 'sql.js';

const STORAGE_KEY = 'carnet-peche-db-v1';

type Param = string | number | null | boolean | Uint8Array | ArrayBuffer;

function normalize(args: unknown[]): BindParams | undefined {
  if (args.length === 0) return undefined;
  const raw = args.length === 1 && (Array.isArray(args[0]) || (args[0] !== null && typeof args[0] === 'object' && !(args[0] instanceof Uint8Array)))
    ? (args[0] as Param[] | Record<string, Param>)
    : (args as Param[]);
  const conv = (v: Param): SqlValue =>
    typeof v === 'boolean' ? (v ? 1 : 0) : v instanceof ArrayBuffer ? new Uint8Array(v) : (v as SqlValue);
  if (Array.isArray(raw)) return raw.map(conv);
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, conv(v)]));
}

function toB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromB64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

class WebDatabase {
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  constructor(private readonly sql: Database) {}

  private dirty() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, toB64(this.sql.export()));
      } catch {
        // stockage plein ou bloqué (navigation privée) : la base reste en mémoire
      }
    }, 400);
  }

  private all<T>(source: string, args: unknown[]): T[] {
    const stmt = this.sql.prepare(source);
    try {
      const p = normalize(args);
      if (p) stmt.bind(p);
      const rows: T[] = [];
      while (stmt.step()) rows.push(stmt.getAsObject() as T);
      return rows;
    } finally {
      stmt.free();
    }
  }

  async execAsync(source: string): Promise<void> {
    this.sql.exec(source);
    this.dirty();
  }

  async runAsync(source: string, ...args: unknown[]) {
    this.all(source, args);
    const changes = this.sql.getRowsModified();
    const last = this.sql.exec('SELECT last_insert_rowid() AS id')[0]?.values[0]?.[0];
    this.dirty();
    return { changes, lastInsertRowId: Number(last ?? 0) };
  }

  async getFirstAsync<T>(source: string, ...args: unknown[]): Promise<T | null> {
    return this.all<T>(source, args)[0] ?? null;
  }

  async getAllAsync<T>(source: string, ...args: unknown[]): Promise<T[]> {
    return this.all<T>(source, args);
  }

  private inTx = false;
  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    if (this.inTx) return task(); // pas de transactions imbriquées dans sql.js
    this.inTx = true;
    this.sql.exec('BEGIN');
    try {
      await task();
      this.sql.exec('COMMIT');
    } catch (e) {
      this.sql.exec('ROLLBACK');
      throw e;
    } finally {
      this.inTx = false;
      this.dirty();
    }
  }

  async withExclusiveTransactionAsync(task: (txn: WebDatabase) => Promise<void>): Promise<void> {
    return this.withTransactionAsync(() => task(this));
  }
}

export async function openWebDb(): Promise<SQLiteDatabase> {
  // Build « inline » : le WebAssembly est embarqué dans le JS (aucun fichier .wasm à servir).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const initSqlJs = require('sql.js/dist/sql-wasm-inline.js') as typeof import('sql.js').default;
  const SQL = await initSqlJs();
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    saved = null;
  }
  const sql = saved ? new SQL.Database(fromB64(saved)) : new SQL.Database();
  return new WebDatabase(sql) as unknown as SQLiteDatabase;
}

export function resetWebDb(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
