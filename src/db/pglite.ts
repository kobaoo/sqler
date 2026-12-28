import { PGlite } from '@electric-sql/pglite';
import { compareTables, readTable, type Compare } from './compare';

let db: PGlite | null = null;
let ready: Promise<PGlite> | null = null;

export function getDb(): Promise<PGlite> {
  if (!ready) {
    ready = (async () => {
      const d = new PGlite();
      await d.waitReady;
      db = d;
      return d;
    })();
  }
  return ready;
}

export type RunResult =
  | { ok: true; command: string; columns: string[]; rows: Record<string, unknown>[]; rowCount: number; isSelect: boolean; ms: number; compare?: Compare }
  | { ok: false; code: string; message: string };

function errInfo(e: unknown): { code: string; message: string } {
  const err = e as { code?: string; message?: string };
  let code = err.code ?? '';
  const message = err.message ?? String(e);
  if (!code) {
    // запасной вариант: определяем по тексту
    if (/duplicate key value/i.test(message)) code = '23505';
    else if (/violates not-null/i.test(message)) code = '23502';
    else if (/violates foreign key/i.test(message)) code = '23503';
    else if (/violates check constraint/i.test(message)) code = '23514';
    else if (/already exists/i.test(message)) code = '42P07';
  }
  return { code, message };
}

/** Выполняет один или несколько запросов. Показывается результат последнего. */
export async function run(sql: string): Promise<RunResult> {
  const d = await getDb();
  try {
    const t0 = performance.now();
    const results = await d.exec(sql);
    const ms = performance.now() - t0;
    const last = results[results.length - 1];
    if (!last) return { ok: true, command: '', columns: [], rows: [], rowCount: 0, isSelect: false, ms };
    const columns = last.fields.map((f) => f.name);
    const isSelect = columns.length > 0;
    return {
      ok: true,
      command: guessCommand(sql),
      columns,
      rows: last.rows as Record<string, unknown>[],
      rowCount: isSelect ? last.rows.length : (last.affectedRows ?? 0),
      isSelect,
      ms,
    };
  } catch (e) {
    return { ok: false, ...errInfo(e) };
  }
}

/** SELECT-задача: выполняет запрос только на чтение и сравнивает с результатом solution. */
export async function runQuery(
  sql: string,
  step: { solution: string; ordered?: boolean; compareColumns?: 'count' | 'names' },
): Promise<RunResult> {
  const d = await getDb();
  try {
    const expected = await readTable(d, step.solution);
    const t0 = performance.now();
    const yours = await readTable(d, sql);
    const ms = performance.now() - t0;
    return { ok: true, command: 'SELECT', columns: yours.columns, rows: [], rowCount: yours.rows.length, isSelect: true, ms, compare: compareTables(yours, expected, step) };
  } catch (e) {
    return { ok: false, ...errInfo(e) };
  }
}

function guessCommand(sql: string): string {
  const stmts = sql
    .replace(/--.*$/gm, '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  const s = stmts[stmts.length - 1] ?? '';
  const verb = /^(insert|update|delete|select)\b/i.exec(s);
  if (verb) return verb[1].toUpperCase();
  return s.split(/\s+/).slice(0, 2).join(' ').toUpperCase();
}

/** Полный сброс: удаляем всё в public и выполняем setup. */
export async function reset(setup: string): Promise<void> {
  const d = await getDb();
  await d.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  if (setup.trim()) await d.exec(setup);
}

/** Проверка: SQL должен вернуть одну ячейку true. */
export async function check(sql: string): Promise<boolean> {
  const d = await getDb();
  try {
    const r = await d.query<Record<string, unknown>>(sql);
    const row = r.rows[0];
    if (!row) return false;
    return Object.values(row)[0] === true;
  } catch {
    return false;
  }
}

export type SchemaColumn = { name: string; type: string; pk: boolean; fk: boolean; unique: boolean; notNull: boolean };
export type SchemaTable = { name: string; columns: SchemaColumn[] };
export type SchemaEdge = { from: string; fromCol: string; to: string; toCol: string };
export type Schema = { tables: SchemaTable[]; edges: SchemaEdge[] };

export async function introspect(): Promise<Schema> {
  const d = await getDb();
  const cols = await d.query<{ t: string; c: string; type: string; nn: boolean }>(`
    SELECT c.relname AS t, a.attname AS c, format_type(a.atttypid, a.atttypmod) AS type, a.attnotnull AS nn
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r' AND a.attnum > 0 AND NOT a.attisdropped
    ORDER BY c.relname, a.attnum`);
  const cons = await d.query<{ t: string; kind: string; cols: string[]; ft: string | null; fcols: string[] | null }>(`
    SELECT c.relname AS t, k.contype AS kind,
      ARRAY(SELECT a.attname FROM unnest(k.conkey) WITH ORDINALITY u(n, o) JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = u.n ORDER BY u.o) AS cols,
      f.relname AS ft,
      ARRAY(SELECT a.attname FROM unnest(k.confkey) WITH ORDINALITY u(n, o) JOIN pg_attribute a ON a.attrelid = k.confrelid AND a.attnum = u.n ORDER BY u.o) AS fcols
    FROM pg_constraint k
    JOIN pg_class c ON c.oid = k.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    LEFT JOIN pg_class f ON f.oid = k.confrelid
    WHERE n.nspname = 'public' AND k.contype IN ('p','u','f')`);

  const tables = new Map<string, SchemaTable>();
  for (const r of cols.rows) {
    if (!tables.has(r.t)) tables.set(r.t, { name: r.t, columns: [] });
    tables.get(r.t)!.columns.push({ name: r.c, type: r.type, pk: false, fk: false, unique: false, notNull: r.nn });
  }
  const edges: SchemaEdge[] = [];
  for (const k of cons.rows) {
    const t = tables.get(k.t);
    if (!t) continue;
    for (const cn of k.cols) {
      const col = t.columns.find((c) => c.name === cn);
      if (!col) continue;
      if (k.kind === 'p') col.pk = true;
      if (k.kind === 'u' && k.cols.length === 1) col.unique = true;
      if (k.kind === 'f') col.fk = true;
    }
    if (k.kind === 'f' && k.ft) {
      edges.push({ from: k.t, fromCol: k.cols[0], to: k.ft, toCol: (k.fcols ?? [])[0] });
    }
  }
  return { tables: [...tables.values()], edges };
}
