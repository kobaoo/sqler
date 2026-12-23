// Прогон всех глав на настоящем PGlite: npm run verify
import { PGlite } from '@electric-sql/pglite';
import { chapters, q } from '../src/content/chapters.ts';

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

for (const ch of chapters) {
  console.log(`Глава ${ch.id}: ${ch.title.en}`);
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
console.log(fails ? `\n${fails} ОШИБОК` : '\nВсё зелёное ✅');
process.exit(fails ? 1 : 0);
