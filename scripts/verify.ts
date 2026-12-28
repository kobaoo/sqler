// Прогон всех глав на настоящем PGlite: npm run verify
import { PGlite } from '@electric-sql/pglite';
import { chapters } from '../src/content/chapters.ts';
import { chapters4 } from '../src/content/week4.ts';
import { compareTables, isReadQuery, readTable } from '../src/db/compare.ts';

const db = new PGlite();
let fails = 0;
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? '  ✓' : '  ✗'} ${msg}`); if (!cond) fails++; };

async function reset(setup: string) {
  await db.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  if (setup.trim()) await db.exec(setup);
}
async function check(sql: string) {
  try { const r = await db.query<Record<string, unknown>>(sql); return Object.values(r.rows[0] ?? {})[0] === true; } catch (e) { return false; }
}
async function tryRun(sql: string): Promise<{ ok: boolean; code?: string; msg?: string }> {
  try { await db.exec(sql); return { ok: true }; } catch (e: any) { return { ok: false, code: e.code, msg: e.message }; }
}

for (const [week, ch] of [...chapters.map((c) => [3, c] as const), ...chapters4.map((c) => [4, c] as const)]) {
  console.log(`Неделя ${week}, глава ${ch.id}: ${ch.title.en}`);
  await reset(ch.setup);
  for (const s of ch.steps) {
    if (s.kind === 'chat' && s.sql) { const r = await tryRun(s.sql); ok(r.ok, `chat sql: ${s.text.en} ${r.msg ?? ''}`); }
    if (s.kind === 'task') {
      ok(!(await check(s.check)), `до решения не засчитано: ${s.title.en}`);
      const r = await tryRun(s.solution); ok(r.ok, `решение выполняется: ${s.title.en} ${r.msg ?? ''}`);
      ok(await check(s.check), `решение засчитано: ${s.title.en}`);
    }
    if (s.kind === 'break') { const r = await tryRun(s.solution); ok(r.code === s.expectCode, `break ${s.expectCode}: получен ${r.code}`); }
    if (s.kind === 'predict') { const r = await tryRun(s.sql); ok((r.ok ? 'pass' : 'fail') === s.answer, `predict ${s.answer}: ${s.sql.split('\n')[0]} → ${r.code ?? 'ok'}`); }
    if (s.kind === 'quiz') {
      const r = (await db.exec(s.sql)).at(-1)!;
      const n = r.fields.length ? r.rows.length : r.affectedRows;
      ok(n === s.rows, `quiz ${s.options[s.answer].en}: строк ${n}`);
    }
    if (s.kind === 'query') {
      const e = await readTable(db, s.solution);
      ok(isReadQuery(s.solution) && e.rows.length > 0 && compareTables(e, e, s).match, `query: ${s.title.en} — строк ${e.rows.length}`);
    }
  }
  // состояние после решений главы должно совпасть с setup следующей
  if (week === 4 && ch.id < chapters4.length) {
    const dump = async () => JSON.stringify([await readTable(db, 'SELECT * FROM articles ORDER BY id'), await readTable(db, 'SELECT * FROM authors ORDER BY id')]);
    const after = await dump();
    await reset(chapters4[ch.id].setup);
    ok(after === (await dump()), 'состояние = setup следующей главы');
  }
}

console.log('Альтернативные решения');
const alt = async (setupCh: number, pre: string, sql: string, chk: string, name: string) => {
  await reset(chapters[setupCh].setup); if (pre) await db.exec(pre);
  const r = await tryRun(sql); ok(r.ok && (await check(chk)), `${name} ${r.msg ?? ''}`);
};
const step = (c: number, title: string) => (chapters[c].steps.find((s: any) => s.title?.en === title) as any).check;
await alt(0, '', 'create table authors (email varchar(100), id serial, full_name varchar(200));', step(0, 'Create the authors table'), 'гл.1: другой порядок и типы');
await alt(1, "UPDATE authors SET id = 2 WHERE full_name = 'Erlan T.';", 'ALTER TABLE authors ADD CONSTRAINT authors_pk PRIMARY KEY (id);', step(1, 'Add a primary key on id'), 'гл.2: именованный PK');
await alt(3, 'DELETE FROM authors WHERE id = 3;', 'CREATE UNIQUE INDEX ON authors(email); ALTER TABLE authors ALTER email SET NOT NULL;', step(3, 'email: unique and required'), 'гл.4: уникальный индекс');
await alt(4, '', 'ALTER TABLE articles ADD author_id INT; ALTER TABLE articles ADD FOREIGN KEY (author_id) REFERENCES authors;', step(4, 'Link articles to authors'), 'гл.5: FK отдельной командой');
await alt(5, '', 'ALTER TABLE articles ADD COLUMN views INT NOT NULL DEFAULT 0; ALTER TABLE articles ADD CONSTRAINT v CHECK (views >= 0);', step(5, 'Add a views column'), 'гл.6: CHECK отдельно');
await alt(6, '', 'DELETE FROM articles; DELETE FROM authors;', step(6, 'Empty authors and articles'), 'гл.7: через DELETE');
await alt(6, '', 'TRUNCATE authors CASCADE;', step(6, 'Empty authors and articles'), 'гл.7: CASCADE');
await alt(7, '', 'CREATE TABLE categories (id INT PRIMARY KEY, name TEXT NOT NULL, CONSTRAINT u UNIQUE (name)); ALTER TABLE articles ADD category_id INT REFERENCES categories(id);', step(7, 'Sections'), 'гл.8: табличные ограничения');

console.log('Неделя 4: альтернативы и неверные ответы');
const cmp = async (c: number, title: string, sql: string, want: string) => {
  await reset(chapters4[c - 1].setup);
  const s = chapters4[c - 1].steps.find((x) => 'title' in x && x.kind === 'query' && x.title.en === title);
  if (s?.kind !== 'query') throw new Error(title);
  const r = compareTables(await readTable(db, sql), await readTable(db, s.solution), s);
  ok((r.reason ?? 'match') === want, `гл.${c} ${want}: ${sql}`);
};
await cmp(4, 'List headline and views', 'select title headline, views from articles order by id desc', 'match');
await cmp(4, 'List headline and views', 'SELECT title, views FROM articles', 'names');
await cmp(4, 'List headline and views', 'SELECT title AS headline FROM articles', 'columns');
await cmp(4, 'Top 3 by views', 'SELECT title AS t, views FROM articles ORDER BY 2 DESC FETCH FIRST 3 ROWS ONLY;', 'match');
await cmp(4, 'Top 3 by views', 'SELECT * FROM (SELECT title, views FROM articles ORDER BY views DESC LIMIT 3) x ORDER BY views', 'order');
await cmp(5, 'From 100 to 500 views, Culture or City', 'SELECT title, views FROM articles WHERE views >= 100 AND views <= 500 AND (category_id = 3 OR category_id = 4)', 'match');
await cmp(5, 'From 100 to 500 views, Culture or City', 'SELECT title, views FROM articles WHERE views > 100 AND views < 500 AND category_id IN (3, 4)', 'rows');
await cmp(5, 'Search: titles that start with “How”', "SELECT title FROM articles WHERE LEFT(title, 3) = 'How'", 'match');
await cmp(7, 'The newsletter', 'SELECT upper(title), views FROM articles WHERE content IS NOT NULL AND is_premium = false ORDER BY views DESC OFFSET 1 LIMIT 5', 'match');
const step4 = (c: number, i: number) => (chapters4[c - 1].steps.filter((s) => s.kind === 'task')[i] as { check: string }).check;
await reset(chapters4[2].setup);
await db.exec('UPDATE articles SET is_premium = true; UPDATE articles SET is_premium = (id = 5);');
ok(await check(step4(3, 0)), 'гл.3: premium одним выражением');
await db.exec('DELETE FROM articles WHERE id = 6');
ok(await check(step4(3, 1)), 'гл.3: удаление по id');
ok(!isReadQuery('DELETE FROM articles') && isReadQuery('-- x\nSELECT 1') && isReadQuery('WITH a AS (SELECT 1) SELECT * FROM a'), 'isReadQuery');
const wr = await readTable(db, 'WITH d AS (DELETE FROM articles RETURNING id) SELECT * FROM d').then(() => 'прошло', (e) => e.code);
ok(wr === '25006', `запись внутри SELECT-задачи отклонена: ${wr}`);
const count = (chs: typeof chapters) => { const s = chs.flatMap((c) => c.steps); return [s.length, s.filter((x) => ['task', 'break', 'query', 'predict', 'quiz'].includes(x.kind)).length]; };
console.log('Объём (шагов, заданий): неделя 3 —', count(chapters).join(', '), '· неделя 4 —', count(chapters4).join(', '));
console.log(fails ? `\n${fails} ОШИБОК` : '\nВсё зелёное ✅');
process.exit(fails ? 1 : 0);
