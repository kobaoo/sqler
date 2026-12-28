// Сравнение результата SELECT с эталоном. Без зависимостей от UI — используется и в scripts/verify.ts.
import type { PGlite } from '@electric-sql/pglite';

export type Table = { columns: string[]; rows: unknown[][] };
export type Mismatch = 'columns' | 'names' | 'rows' | 'order';
export type Compare = {
  yours: Table;
  expected: Table;
  match: boolean;
  reason?: Mismatch;
  /** Индексы строк, которых нет в другой таблице (при ordered — стоящих не на своём месте). */
  extra: number[];
  missing: number[];
};

export function formatCell(v: unknown): string {
  if (v instanceof Date) {
    const iso = v.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.slice(0, 19).replace('T', ' ');
  }
  return typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v);
}

const rowKey = (r: unknown[]) => JSON.stringify(r.map((v) => (v === null ? null : formatCell(v))));

/** Индексы строк a, которым не нашлось пары в b (мультимножества). */
function unmatched(a: string[], b: string[]): number[] {
  const left = new Map<string, number>();
  for (const k of b) left.set(k, (left.get(k) ?? 0) + 1);
  return a.flatMap((k, i) => {
    const n = left.get(k) ?? 0;
    if (n > 0) left.set(k, n - 1);
    return n > 0 ? [] : [i];
  });
}

export function compareTables(yours: Table, expected: Table, opts: { ordered?: boolean; compareColumns?: 'count' | 'names' } = {}): Compare {
  const a = yours.rows.map(rowKey);
  const b = expected.rows.map(rowKey);
  let extra = unmatched(a, b);
  let missing = unmatched(b, a);
  let reason: Mismatch | undefined;
  if (yours.columns.length !== expected.columns.length) {
    reason = 'columns';
    extra = missing = []; // отличаются все строки — подсветка ничего не скажет
  }
  else if (extra.length || missing.length) reason = 'rows';
  else if (opts.ordered && a.some((k, i) => k !== b[i])) {
    reason = 'order';
    extra = a.flatMap((k, i) => (k !== b[i] ? [i] : []));
    missing = extra;
  } else if (opts.compareColumns === 'names' && yours.columns.some((c, i) => c.toLowerCase() !== expected.columns[i].toLowerCase())) reason = 'names';
  return { yours, expected, match: !reason, reason, extra, missing };
}

export const isReadQuery = (sql: string) =>
  /^\(*\s*(select|with)\b/i.test(sql.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--.*$/gm, '').trim());

/** Один запрос в READ ONLY транзакции: данные изменить нельзя (даже через WITH … DELETE). */
export async function readTable(db: PGlite, sql: string): Promise<Table> {
  return db.transaction(async (tx) => {
    await tx.exec('SET TRANSACTION READ ONLY');
    const r = await tx.query<unknown[]>(sql, [], { rowMode: 'array' });
    return { columns: r.fields.map((f) => f.name), rows: r.rows };
  });
}
