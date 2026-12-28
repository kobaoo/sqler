// All lecture texts (EN + RU). Edit here — components never hardcode content.

export type T = { en: string; ru: string };
export type Lang = keyof T;
export type Who = 'aigerim' | 'erlan' | 'system' | 'you';

export type Step =
  /** Chat message. If sql is set, it runs when the message appears (e.g. "Erlan ran a command"). */
  | { kind: 'chat'; from: Who; text: T; time?: string; sql?: string }
  /** Task: done when check (SQL → boolean) returns true. */
  | { kind: 'task'; title: T; text?: T; hint: T[]; solution: string; check: string; doneText?: T }
  /** "Break it": done when PostgreSQL returns expectCode. */
  | { kind: 'break'; title: T; text?: T; hint: T[]; solution: string; expectCode: string }
  /** "Guess what happens": pass or fail. */
  | { kind: 'predict'; question: T; sql: string; answer: 'pass' | 'fail'; explain: T }
  /** "Guess": two custom answers. rows — rows returned/changed (checked by npm run verify). */
  | { kind: 'quiz'; question: T; sql: string; options: [T, T]; answer: 0 | 1; rows: number; explain: T }
  /** SELECT task: the result is compared with the result of solution. */
  | {
      kind: 'query';
      title: T;
      text?: T;
      hint: T[];
      solution: string;
      ordered?: boolean;
      compareColumns?: 'count' | 'names';
      doneText?: T;
    }
  /** Takeaway card. rows — for a comparison table. */
  | { kind: 'takeaway'; title: T; text: T; example?: string; rows?: { name: string; tag: string; text: T }[] }
  /** "Site is live" animation. */
  | { kind: 'launch'; title: T; text: T }
  /** Challenge mode: timer, editor hidden. */
  | { kind: 'challenge'; title: T; text: T; minutes: number }
  /** Final screen. */
  | { kind: 'finale'; title: T; commands: string[]; kicker?: T; next?: T };

export type Chapter = { id: number; time: string; title: T; topic: string; setup: string; steps: Step[] };

export const people: Record<Who, { name: T; role: T; avatar: string; color: string }> = {
  aigerim: { name: { en: 'Aigerim', ru: 'Айгерим' }, role: { en: 'editor-in-chief', ru: 'главред' }, avatar: 'A', color: '#F0643C' },
  erlan: { name: { en: 'Erlan', ru: 'Ерлан' }, role: { en: 'intern', ru: 'стажёр' }, avatar: 'E', color: '#0EA5A4' },
  system: { name: { en: 'System', ru: 'Система' }, role: { en: '', ru: '' }, avatar: '⚙', color: '#6B6577' },
  you: { name: { en: 'IT team', ru: 'IT-отдел' }, role: { en: 'you', ru: 'вы' }, avatar: 'IT', color: '#5B3DF5' },
};

// ---------- Check helpers (SQL → boolean) ----------

const rel = (t: string) =>
  `(SELECT c.oid FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = '${t}' AND c.relkind = 'r')`;
const att = (t: string, c: string) =>
  `(SELECT a.attnum FROM pg_attribute a WHERE a.attrelid = ${rel(t)} AND a.attname = '${c}' AND NOT a.attisdropped)`;
const col = (t: string, c: string, extra = '') =>
  `EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '${t}' AND column_name = '${c}'${extra})`;

export const q = {
  table: (t: string) => `EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = '${t}')`,
  noTable: (t: string) => `NOT ${q.table(t)}`,
  column: (t: string, c: string) => col(t, c),
  noColumn: (t: string, c: string) => `NOT ${col(t, c)}`,
  notNull: (t: string, c: string) => col(t, c, ` AND is_nullable = 'NO'`),
  default: (t: string, c: string, v: string) => col(t, c, ` AND column_default = '${v}'`),
  pk: (t: string, c: string) =>
    `EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conrelid = ${rel(t)} AND k.contype = 'p' AND k.conkey = ARRAY[${att(t, c)}]::int2[])`,
  // UNIQUE constraint or a unique index on a single column
  unique: (t: string, c: string) =>
    `EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid = ${rel(t)} AND i.indisunique AND i.indpred IS NULL AND i.indnkeyatts = 1 AND i.indkey[0] = ${att(t, c)})`,
  fk: (t: string, c: string, rt: string, rc: string) =>
    `EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conrelid = ${rel(t)} AND k.contype = 'f' AND k.conkey = ARRAY[${att(t, c)}]::int2[] AND k.confrelid = ${rel(rt)} AND k.confkey = ARRAY[${att(rt, rc)}]::int2[])`,
  check: (t: string, c: string) =>
    `EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conrelid = ${rel(t)} AND k.contype = 'c' AND ${att(t, c)} = ANY (k.conkey))`,
  empty: (t: string) => `(SELECT count(*) FROM public.${t}) = 0`,
};
const all = (...e: string[]) => `SELECT ${e.map((x) => `(${x})`).join('\n  AND ')}`;

// ---------- Setup scripts: database state at the start of each chapter ----------

const AUTHORS_PK = `
CREATE TABLE authors (id INT PRIMARY KEY, full_name TEXT, email TEXT);
INSERT INTO authors VALUES (1, 'Aigerim S.', 'aigerim@news.kz'), (2, 'Erlan T.', 'erlan@news.kz');`;

const ARTICLES_V1 = `
CREATE TABLE articles (id SERIAL PRIMARY KEY, title TEXT NOT NULL, body TEXT);`;

const AUTHORS_UNIQUE = `
CREATE TABLE authors (id INT PRIMARY KEY, full_name TEXT, email TEXT UNIQUE NOT NULL);
INSERT INTO authors VALUES (1, 'Aigerim S.', 'aigerim@news.kz'), (2, 'Erlan T.', 'erlan@news.kz');`;

const ARTICLES_FK = `
CREATE TABLE articles (id SERIAL PRIMARY KEY, title TEXT NOT NULL, body TEXT, author_id INT REFERENCES authors(id));
INSERT INTO articles (title, body, author_id) VALUES ('We are launching!', 'Today at 10:00 we go live.', 1);`;

const ARTICLES_FINAL = `
CREATE TABLE articles (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT,
  author_id INT REFERENCES authors(id),
  views INT DEFAULT 0 CHECK (views >= 0)
);`;

// ---------- Chapters ----------

export const chapters: Chapter[] = [
  {
    id: 1,
    time: '09:10',
    title: { en: 'The first desk', ru: 'Первый стол' },
    topic: 'CREATE TABLE',
    setup: '',
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '09:10',
        text: {
          en: 'Good morning! We launch at 10:00 and there is no database at all 😅 Let’s start with authors: id, full name and email.',
          ru: 'Доброе утро! Запуск в 10:00, а базы нет вообще 😅 Начнём с авторов: id, полное имя и email.',
        },
      },
      {
        kind: 'chat',
        from: 'erlan',
        time: '09:11',
        text: { en: 'I opened the editor! Uh… how do you even create a table? 🤔', ru: 'Я открыл редактор! А… как вообще создают таблицу? 🤔' },
      },
      {
        kind: 'task',
        title: { en: 'Create the authors table', ru: 'Создайте таблицу authors' },
        text: { en: 'Columns: id (INT), full_name (TEXT), email (TEXT)', ru: 'Колонки: id (INT), full_name (TEXT), email (TEXT)' },
        hint: [
          { en: 'CREATE TABLE name (column type, …);', ru: 'CREATE TABLE имя (колонка тип, …);' },
          { en: 'Numbers — INT, strings — TEXT. Separate columns with commas.', ru: 'Числа — INT, строки — TEXT. Колонки через запятую.' },
        ],
        solution: `CREATE TABLE authors (
  id INT,
  full_name TEXT,
  email TEXT
);`,
        check: all(q.table('authors'), q.column('authors', 'id'), q.column('authors', 'full_name'), q.column('authors', 'email')),
        doneText: { en: 'Table authors created — see the schema on the right 👉', ru: 'Таблица authors создана — смотрите справа на схеме 👉' },
      },
      {
        kind: 'chat',
        from: 'aigerim',
        time: '09:14',
        text: { en: 'Great! The desk is in place. It’s still empty though — no authors yet.', ru: 'Отлично! Стол поставили. Правда, он пока пустой — авторов в нём нет.' },
      },
      {
        kind: 'takeaway',
        title: { en: 'CREATE TABLE', ru: 'CREATE TABLE' },
        text: {
          en: 'CREATE TABLE builds structure. There is no data in it yet — that’s DDL.',
          ru: 'CREATE TABLE создаёт структуру. Данных в ней пока нет — это DDL.',
        },
        example: 'CREATE TABLE authors (id INT, full_name TEXT, email TEXT);',
      },
    ],
  },

  {
    id: 2,
    time: '09:20',
    title: { en: 'Doppelgängers', ru: 'Двойники' },
    topic: 'PRIMARY KEY',
    setup: `
CREATE TABLE authors (id INT, full_name TEXT, email TEXT);
INSERT INTO authors VALUES (1, 'Aigerim S.', 'aigerim@news.kz'), (1, 'Erlan T.', 'erlan@news.kz');`,
    steps: [
      {
        kind: 'chat',
        from: 'erlan',
        time: '09:20',
        text: { en: 'I added myself… looks like we now have two authors with id = 1 🙈', ru: 'Я добавил себя… кажется, у нас два автора с id = 1 🙈' },
      },
      { kind: 'chat', from: 'system', text: { en: 'Erlan ran a command', ru: 'Ерлан выполнил команду' }, sql: 'SELECT * FROM authors;' },
      {
        kind: 'chat',
        from: 'aigerim',
        time: '09:21',
        text: {
          en: 'Erlan!! How do we tell who is who now? We need a primary key so this never happens again.',
          ru: 'Ерлан!! Как теперь понять, кто есть кто? Нужен первичный ключ, чтобы такого больше не было.',
        },
      },
      {
        kind: 'predict',
        question: { en: 'Let’s add the primary key right now. Pass or fail?', ru: 'Повесим первичный ключ прямо сейчас. Пройдёт или упадёт?' },
        sql: 'ALTER TABLE authors ADD PRIMARY KEY (id);',
        answer: 'fail',
        explain: {
          en: 'You can’t add a PK while the data has duplicates: two rows with id = 1.',
          ru: 'PK нельзя повесить, пока в данных есть дубликаты: два id = 1.',
        },
      },
      {
        kind: 'chat',
        from: 'system',
        text: { en: 'Erlan changed his id to 2', ru: 'Ерлан исправил свой id на 2' },
        sql: "UPDATE authors SET id = 2 WHERE full_name = 'Erlan T.';",
      },
      {
        kind: 'task',
        title: { en: 'Add a primary key on id', ru: 'Добавьте первичный ключ на id' },
        text: { en: 'No more duplicates — now it’s possible.', ru: 'Дубликатов больше нет — теперь можно.' },
        hint: [
          { en: 'ALTER TABLE … ADD …', ru: 'ALTER TABLE … ADD …' },
          { en: 'ALTER TABLE name ADD PRIMARY KEY (column);', ru: 'ALTER TABLE имя ADD PRIMARY KEY (колонка);' },
        ],
        solution: 'ALTER TABLE authors ADD PRIMARY KEY (id);',
        check: all(q.pk('authors', 'id')),
        doneText: { en: 'authors now has a 🔑 PRIMARY KEY', ru: 'У authors появился 🔑 PRIMARY KEY' },
      },
      {
        kind: 'break',
        title: { en: 'Break it: add an author with an existing id', ru: 'Сломайте: добавьте автора с уже существующим id' },
        text: { en: 'We want error 23505 (unique_violation)', ru: 'Нужна ошибка 23505 (unique_violation)' },
        hint: [
          { en: 'INSERT INTO authors VALUES (…);', ru: 'INSERT INTO authors VALUES (…);' },
          { en: 'Use id = 1 — it’s already taken.', ru: 'Возьмите id = 1 — он уже занят.' },
        ],
        solution: "INSERT INTO authors VALUES (1, 'Clone', 'clone@news.kz');",
        expectCode: '23505',
      },
      {
        kind: 'takeaway',
        title: { en: 'PRIMARY KEY', ru: 'PRIMARY KEY' },
        text: {
          en: 'PRIMARY KEY = UNIQUE + NOT NULL. Every row is identified unambiguously.',
          ru: 'PRIMARY KEY = UNIQUE + NOT NULL. Каждая строка однозначно определяется.',
        },
        example: 'ALTER TABLE authors ADD PRIMARY KEY (id);',
      },
    ],
  },

  {
    id: 3,
    time: '09:25',
    title: { en: 'A headline-less story', ru: 'Статья без заголовка' },
    topic: 'NOT NULL',
    setup: AUTHORS_PK,
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '09:25',
        text: {
          en: 'Now the articles table: id, title, body. The title is mandatory! A story without a headline is not a story 📰',
          ru: 'Делаем таблицу статей: id, заголовок, текст. Заголовок обязателен! Статья без заголовка — это не статья 📰',
        },
      },
      {
        kind: 'task',
        title: { en: 'Create the articles table', ru: 'Создайте таблицу articles' },
        text: { en: 'id — SERIAL PRIMARY KEY, title — TEXT NOT NULL, body — TEXT', ru: 'id — SERIAL PRIMARY KEY, title — TEXT NOT NULL, body — TEXT' },
        hint: [
          { en: 'SERIAL is an INT that counts up by itself: 1, 2, 3…', ru: 'SERIAL — это INT, который сам растёт: 1, 2, 3…' },
          { en: 'Constraints go after the type: title TEXT NOT NULL', ru: 'Ограничение пишется после типа: title TEXT NOT NULL' },
        ],
        solution: `CREATE TABLE articles (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT
);`,
        check: all(q.table('articles'), q.pk('articles', 'id'), q.notNull('articles', 'title'), q.column('articles', 'body')),
        doneText: { en: 'articles is ready, title is required ❗', ru: 'Таблица articles готова, title обязателен ❗' },
      },
      {
        kind: 'predict',
        question: { en: 'Erlan inserts a story with no title. Pass or fail?', ru: 'Ерлан вставляет статью без заголовка. Пройдёт или упадёт?' },
        sql: "INSERT INTO articles (body) VALUES ('Text without a title');",
        answer: 'fail',
        explain: {
          en: 'title is NOT NULL, and we didn’t pass it — so it would be NULL. Error 23502.',
          ru: 'title объявлен NOT NULL, а мы его не передали — значит, там NULL. Ошибка 23502.',
        },
      },
      {
        kind: 'break',
        title: { en: 'Break it: get 23502 with your own INSERT', ru: 'Сломайте: получите 23502 своим INSERT' },
        text: { en: 'Any INSERT where title ends up empty', ru: 'Любой INSERT, где title окажется пустым' },
        hint: [
          { en: 'You can leave title out entirely…', ru: 'Можно не указывать title вовсе…' },
          { en: '…or pass NULL explicitly', ru: '…или явно передать NULL' },
        ],
        solution: "INSERT INTO articles (title, body) VALUES (NULL, 'No title again');",
        expectCode: '23502',
      },
      {
        kind: 'takeaway',
        title: { en: 'NOT NULL and SERIAL', ru: 'NOT NULL и SERIAL' },
        text: { en: 'NOT NULL forbids empty values. SERIAL generates the id for you.', ru: 'NOT NULL запрещает пустое значение. SERIAL сам генерирует id.' },
        example: 'title TEXT NOT NULL',
      },
    ],
  },

  {
    id: 4,
    time: '09:30',
    title: { en: 'The impostor', ru: 'Самозванец' },
    topic: 'UNIQUE',
    setup:
      AUTHORS_PK +
      `
INSERT INTO authors VALUES (3, 'Fake', 'aigerim@news.kz');` +
      ARTICLES_V1,
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '09:30',
        text: { en: 'Someone signed up with MY email 😡 That must never happen!', ru: 'Кто-то зарегистрировался с МОИМ email 😡 Такого быть не должно!' },
      },
      { kind: 'chat', from: 'system', text: { en: 'Erlan checked the authors', ru: 'Ерлан проверил авторов' }, sql: 'SELECT * FROM authors;' },
      { kind: 'chat', from: 'system', text: { en: 'Erlan deleted the fake', ru: 'Ерлан удалил фейк' }, sql: 'DELETE FROM authors WHERE id = 3;' },
      {
        kind: 'chat',
        from: 'aigerim',
        time: '09:32',
        text: { en: 'Thanks. Now make email unique and required.', ru: 'Спасибо. А теперь сделайте так, чтобы email был уникальным и обязательным.' },
      },
      {
        kind: 'task',
        title: { en: 'email: unique and required', ru: 'email: уникальный и обязательный' },
        text: { en: 'Two changes: UNIQUE on email and NOT NULL on email', ru: 'Два изменения: UNIQUE на email и NOT NULL на email' },
        hint: [
          { en: 'ALTER TABLE authors ADD CONSTRAINT name UNIQUE (email);', ru: 'ALTER TABLE authors ADD CONSTRAINT имя UNIQUE (email);' },
          { en: 'ALTER TABLE authors ALTER COLUMN email SET NOT NULL;', ru: 'ALTER TABLE authors ALTER COLUMN email SET NOT NULL;' },
        ],
        solution: `ALTER TABLE authors ADD CONSTRAINT authors_email_key UNIQUE (email);
ALTER TABLE authors ALTER COLUMN email SET NOT NULL;`,
        check: all(q.unique('authors', 'email'), q.notNull('authors', 'email')),
        doneText: { en: 'email is now U + ! — impostors shall not pass', ru: 'email теперь U + ! — самозванцы не пройдут' },
      },
      {
        kind: 'break',
        title: { en: 'Break it: register aigerim@news.kz a second time', ru: 'Сломайте: зарегистрируйте второй aigerim@news.kz' },
        text: { en: 'We want error 23505', ru: 'Нужна ошибка 23505' },
        hint: [{ en: 'INSERT with a new id but the old email', ru: 'INSERT с новым id, но старым email' }],
        solution: "INSERT INTO authors VALUES (5, 'Fake 2', 'aigerim@news.kz');",
        expectCode: '23505',
      },
      {
        kind: 'predict',
        question: { en: 'An author without an email. Pass or fail?', ru: 'Автор без почты. Пройдёт или упадёт?' },
        sql: "INSERT INTO authors VALUES (4, 'No email', NULL);",
        answer: 'fail',
        explain: {
          en: 'Fails because of NOT NULL (23502). And with UNIQUE only? It would pass: UNIQUE allows NULL.',
          ru: 'Упадёт из-за NOT NULL (23502). А если бы был только UNIQUE? Прошло бы: UNIQUE допускает NULL.',
        },
      },
      {
        kind: 'takeaway',
        title: { en: 'UNIQUE', ru: 'UNIQUE' },
        text: {
          en: 'UNIQUE — no repeats (but NULL is allowed). A required unique field needs both.',
          ru: 'UNIQUE — без повторов (но NULL можно). Для обязательного уникального поля нужны оба.',
        },
        example: 'email TEXT UNIQUE NOT NULL',
      },
    ],
  },

  {
    id: 5,
    time: '09:40',
    title: { en: 'The ghost article', ru: 'Статья-призрак' },
    topic: 'FOREIGN KEY',
    setup: AUTHORS_UNIQUE + ARTICLES_V1,
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '09:40',
        text: {
          en: 'Every article needs an author. And only one who actually exists in authors!',
          ru: 'У статьи должен быть автор. И только тот, который реально есть в authors!',
        },
      },
      {
        kind: 'task',
        title: { en: 'Link articles to authors', ru: 'Свяжите статьи с авторами' },
        text: { en: 'New column articles.author_id → authors.id', ru: 'Новая колонка articles.author_id → authors.id' },
        hint: [
          { en: 'ALTER TABLE articles ADD COLUMN …', ru: 'ALTER TABLE articles ADD COLUMN …' },
          { en: 'After the type: REFERENCES table(column)', ru: 'После типа: REFERENCES таблица(колонка)' },
        ],
        solution: 'ALTER TABLE articles ADD COLUMN author_id INT REFERENCES authors(id);',
        check: all(q.fk('articles', 'author_id', 'authors', 'id')),
        doneText: { en: 'A 🔗 link appeared — look at the arrow on the schema', ru: 'Появилась 🔗 связь — смотрите стрелку на схеме' },
      },
      {
        kind: 'break',
        title: { en: 'Break it: an article by author id = 999', ru: 'Сломайте: статья от автора с id = 999' },
        text: { en: 'That author doesn’t exist. We want error 23503', ru: 'Такого автора нет. Нужна ошибка 23503' },
        hint: [{ en: 'INSERT INTO articles (title, author_id) VALUES (…);', ru: 'INSERT INTO articles (title, author_id) VALUES (…);' }],
        solution: "INSERT INTO articles (title, author_id) VALUES ('Ghost article', 999);",
        expectCode: '23503',
      },
      {
        kind: 'chat',
        from: 'system',
        text: { en: 'Erlan published Aigerim’s first article', ru: 'Ерлан опубликовал первую статью Айгерим' },
        sql: "INSERT INTO articles (title, body, author_id) VALUES ('We are launching!', 'Today at 10:00 we go live.', 1)\nRETURNING id, title, author_id;",
      },
      {
        kind: 'predict',
        question: { en: 'Let’s delete author id = 1. Pass or fail?', ru: 'Удалим автора с id = 1. Пройдёт или упадёт?' },
        sql: 'DELETE FROM authors WHERE id = 1;',
        answer: 'fail',
        explain: {
          en: 'An article references author 1. The FK won’t leave an article without its author (23503).',
          ru: 'На автора 1 ссылается статья. FK не даст оставить статью без автора (23503).',
        },
      },
      {
        kind: 'takeaway',
        title: { en: 'FOREIGN KEY', ru: 'FOREIGN KEY' },
        text: {
          en: 'A FOREIGN KEY won’t let you reference something that doesn’t exist — or delete something that is referenced.',
          ru: 'FOREIGN KEY не даёт сослаться на несуществующее и удалить то, на что ссылаются.',
        },
        example: 'author_id INT REFERENCES authors(id)',
      },
    ],
  },

  {
    id: 6,
    time: '09:45',
    title: { en: 'Marketing changed its mind', ru: 'Маркетинг передумал' },
    topic: 'ALTER TABLE',
    setup: AUTHORS_UNIQUE + ARTICLES_FK,
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '09:45',
        text: {
          en: 'Marketing wants a view counter (never below 0, default 0). And let’s give body a proper name — content.',
          ru: 'Маркетинг хочет счётчик просмотров (не меньше 0, по умолчанию 0). И давайте назовём body нормально — content.',
        },
      },
      {
        kind: 'task',
        title: { en: 'Add a views column', ru: 'Добавьте колонку views' },
        text: { en: 'INT, default 0, never below 0', ru: 'INT, по умолчанию 0, не меньше 0' },
        hint: [
          { en: 'ALTER TABLE articles ADD COLUMN views INT …', ru: 'ALTER TABLE articles ADD COLUMN views INT …' },
          { en: 'DEFAULT 0 and CHECK (views >= 0)', ru: 'DEFAULT 0 и CHECK (views >= 0)' },
        ],
        solution: 'ALTER TABLE articles ADD COLUMN views INT DEFAULT 0 CHECK (views >= 0);',
        check: all(q.column('articles', 'views'), q.check('articles', 'views'), q.default('articles', 'views', '0')),
        doneText: { en: 'views is in place, CHECK is on guard', ru: 'Колонка views на месте, CHECK стоит на страже' },
      },
      {
        kind: 'predict',
        question: { en: 'A new article without views. Pass or fail?', ru: 'Новая статья без указания views. Пройдёт или упадёт?' },
        sql: "INSERT INTO articles (title, author_id) VALUES ('Weather tomorrow', 2)\nRETURNING id, title, views;",
        answer: 'pass',
        explain: {
          en: 'Passes: we didn’t set views, so DEFAULT 0 kicked in. CHECK (0 >= 0) holds.',
          ru: 'Пройдёт: views не указали — сработал DEFAULT 0. CHECK (0 >= 0) не нарушен.',
        },
      },
      {
        kind: 'task',
        title: { en: 'Rename body to content', ru: 'Переименуйте body в content' },
        hint: [
          { en: 'ALTER TABLE … RENAME COLUMN …', ru: 'ALTER TABLE … RENAME COLUMN …' },
          { en: 'RENAME COLUMN old TO new', ru: 'RENAME COLUMN старое TO новое' },
        ],
        solution: 'ALTER TABLE articles RENAME COLUMN body TO content;',
        check: all(q.column('articles', 'content'), q.noColumn('articles', 'body')),
        doneText: { en: 'body → content. The data is still there!', ru: 'body → content. Данные на месте!' },
      },
      {
        kind: 'break',
        title: { en: 'Break it: make the views negative', ru: 'Сломайте: сделайте просмотры отрицательными' },
        text: { en: 'We want error 23514 (check_violation)', ru: 'Нужна ошибка 23514 (check_violation)' },
        hint: [{ en: 'UPDATE articles SET views = …', ru: 'UPDATE articles SET views = …' }],
        solution: 'UPDATE articles SET views = -5;',
        expectCode: '23514',
      },
      {
        kind: 'takeaway',
        title: { en: 'ALTER TABLE', ru: 'ALTER TABLE' },
        text: {
          en: 'ALTER changes structure without recreating the table: ADD, DROP, RENAME, ADD CONSTRAINT.',
          ru: 'ALTER меняет структуру без пересоздания таблицы: ADD, DROP, RENAME, ADD CONSTRAINT.',
        },
        example: 'ALTER TABLE articles RENAME COLUMN body TO content;',
      },
    ],
  },

  {
    id: 7,
    time: '09:55',
    title: { en: 'Spring cleaning', ru: 'Генеральная уборка' },
    topic: 'TRUNCATE · DROP',
    setup:
      AUTHORS_UNIQUE +
      `
INSERT INTO authors VALUES (3, 'Test Testov', 'test@news.kz');` +
      ARTICLES_FINAL +
      `
INSERT INTO articles (title, content, author_id, views) VALUES
  ('Test 1', 'testing', 3, 5),
  ('Test 2', 'more testing', 3, 12),
  ('asdfgh', 'qwerty', 2, 0);
CREATE TABLE test_temp (id INT, note TEXT);
INSERT INTO test_temp VALUES (1, 'temporary'), (2, 'delete later');`,
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '09:55',
        text: {
          en: 'Before launch, wipe the test data. Do NOT delete the tables! But remove test_temp completely 🧹',
          ru: 'Перед запуском почисти тестовые данные. Таблицы НЕ удаляй! А test_temp убери совсем 🧹',
        },
      },
      { kind: 'chat', from: 'erlan', time: '09:56', text: { en: 'I got this! Cleaning it all up real quick 💪', ru: 'Я знаю! Сейчас всё быстро почищу 💪' } },
      {
        kind: 'predict',
        question: { en: 'Erlan empties authors. Pass or fail?', ru: 'Ерлан очищает авторов. Пройдёт или упадёт?' },
        sql: 'TRUNCATE authors;',
        answer: 'fail',
        explain: {
          en: 'articles references authors. Empty both at once: TRUNCATE articles, authors; — or add CASCADE.',
          ru: 'На authors ссылается articles. Нужно чистить обе сразу: TRUNCATE articles, authors; — или добавить CASCADE.',
        },
      },
      {
        kind: 'task',
        title: { en: 'Empty authors and articles', ru: 'Очистите authors и articles' },
        text: { en: 'All rows go, the tables stay', ru: 'Все строки — прочь, таблицы остаются' },
        hint: [
          { en: 'TRUNCATE can take several tables at once', ru: 'TRUNCATE можно сделать сразу для нескольких таблиц' },
          { en: 'TRUNCATE table1, table2;', ru: 'TRUNCATE таблица1, таблица2;' },
        ],
        solution: 'TRUNCATE articles, authors;',
        check: all(q.table('authors'), q.table('articles'), q.empty('authors'), q.empty('articles')),
        doneText: { en: 'Tables are empty and intact ✨', ru: 'Таблицы пустые и целые ✨' },
      },
      {
        kind: 'task',
        title: { en: 'Drop the test_temp table', ru: 'Удалите таблицу test_temp' },
        text: { en: 'Entirely, structure included', ru: 'Целиком, вместе со структурой' },
        hint: [
          { en: 'This is not TRUNCATE…', ru: 'Это не TRUNCATE…' },
          { en: 'DROP TABLE name;', ru: 'DROP TABLE имя;' },
        ],
        solution: 'DROP TABLE test_temp;',
        check: all(q.noTable('test_temp'), q.table('authors'), q.table('articles')),
        doneText: { en: 'test_temp vanished from the schema 👋', ru: 'test_temp исчезла со схемы 👋' },
      },
      {
        kind: 'takeaway',
        title: { en: 'DELETE vs TRUNCATE vs DROP', ru: 'DELETE vs TRUNCATE vs DROP' },
        text: { en: 'Three ways to “delete” — and they are very different.', ru: 'Три способа «удалить» — и они очень разные.' },
        rows: [
          { name: 'DELETE', tag: 'DML', text: { en: 'removes rows (WHERE allowed)', ru: 'удаляет строки (можно с WHERE)' } },
          { name: 'TRUNCATE', tag: 'DDL', text: { en: 'quickly removes all rows, the table stays', ru: 'быстро удаляет все строки, таблица остаётся' } },
          { name: 'DROP', tag: 'DDL', text: { en: 'removes the whole table', ru: 'удаляет таблицу целиком' } },
        ],
      },
    ],
  },

  {
    id: 8,
    time: '10:00',
    title: { en: 'Launch 🎉', ru: 'Запуск 🎉' },
    topic: 'CREATE + FK',
    setup: AUTHORS_UNIQUE + ARTICLES_FINAL,
    steps: [
      { kind: 'launch', title: { en: 'We are live!', ru: 'Сайт запущен!' }, text: { en: 'news.kz is on air · 10:00', ru: 'news.kz в эфире · 10:00' } },
      {
        kind: 'chat',
        from: 'aigerim',
        time: '10:00',
        text: {
          en: 'We’re live!!! 🚀 One last thing: we need sections. A categories table (id, unique required name) and a link from articles to a category.',
          ru: 'Мы в эфире!!! 🚀 Последнее: нужны рубрики. Таблица categories (id, уникальное обязательное название) и связь статьи с рубрикой.',
        },
      },
      {
        kind: 'challenge',
        title: { en: 'Challenge', ru: 'Вызов' },
        text: {
          en: 'categories (id, name — unique and required) + articles.category_id → categories.id',
          ru: 'categories (id, name — уникальное и обязательное) + articles.category_id → categories.id',
        },
        minutes: 5,
      },
      {
        kind: 'task',
        title: { en: 'Sections', ru: 'Рубрики' },
        text: {
          en: 'categories (id SERIAL PK, name UNIQUE NOT NULL) + articles.category_id → categories.id',
          ru: 'categories (id SERIAL PK, name UNIQUE NOT NULL) + articles.category_id → categories.id',
        },
        hint: [
          { en: 'First CREATE TABLE categories …', ru: 'Сначала CREATE TABLE categories …' },
          { en: 'Then ALTER TABLE articles ADD COLUMN category_id INT REFERENCES …', ru: 'Потом ALTER TABLE articles ADD COLUMN category_id INT REFERENCES …' },
        ],
        solution: `CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);
ALTER TABLE articles ADD COLUMN category_id INT REFERENCES categories(id);`,
        check: all(
          q.table('categories'),
          q.pk('categories', 'id'),
          q.unique('categories', 'name'),
          q.notNull('categories', 'name'),
          q.fk('articles', 'category_id', 'categories', 'id'),
        ),
        doneText: { en: 'Sections connected. The database is ready! 🏁', ru: 'Рубрики подключены. База готова! 🏁' },
      },
      {
        kind: 'chat',
        from: 'aigerim',
        time: '10:05',
        text: { en: 'Everything works. Thank you, team! Best IT department ever 💛', ru: 'Всё работает. Спасибо, команда! Вы лучший IT-отдел 💛' },
      },
      { kind: 'chat', from: 'erlan', time: '10:05', text: { en: 'I won’t break anything ever again. Probably 😇', ru: 'Я больше ничего не сломаю. Наверное 😇' } },
      {
        kind: 'finale',
        title: { en: 'The newsroom database is ready', ru: 'База редакции готова' },
        commands: ['CREATE', 'ALTER', 'DROP', 'TRUNCATE', 'PRIMARY KEY', 'FOREIGN KEY', 'UNIQUE', 'NOT NULL', 'CHECK', 'DEFAULT'],
      },
    ],
  },
];

export const errorNames: Record<string, string> = {
  '23505': 'unique_violation',
  '23502': 'not_null_violation',
  '23503': 'foreign_key_violation',
  '23514': 'check_violation',
  '42P07': 'duplicate_table',
  '42P01': 'undefined_table',
  '42703': 'undefined_column',
  '42701': 'duplicate_column',
  '42601': 'syntax_error',
  '42704': 'undefined_object',
  '0A000': 'feature_not_supported',
  '42P16': 'invalid_table_definition',
  '22P02': 'invalid_text_representation',
  '22001': 'string_data_right_truncation',
  '25006': 'read_only_sql_transaction',
  '42803': 'grouping_error',
  '42883': 'undefined_function',
};

export const sqlTypes: { code: string; full: string; what: T; example: string; analogy: T; badge: T; week?: 3 | 4; today?: boolean }[] = [
  {
    code: 'DDL',
    full: 'Data Definition Language',
    what: { en: 'structure', ru: 'структура' },
    example: 'CREATE TABLE',
    analogy: { en: 'Set up the cabinet and shelves', ru: 'Поставить шкаф и полки' },
    badge: { en: '✓ Week 3', ru: '✓ Неделя 3' },
    week: 3,
  },
  {
    code: 'DML',
    full: 'Data Manipulation Language',
    what: { en: 'data', ru: 'данные' },
    example: 'INSERT / UPDATE / DELETE',
    analogy: { en: 'Put folders in or take them out', ru: 'Положить или убрать папки' },
    badge: { en: 'Today', ru: 'Сегодня' },
    week: 4,
    today: true,
  },
  {
    code: 'DQL',
    full: 'Data Query Language',
    what: { en: 'reading', ru: 'чтение' },
    example: 'SELECT',
    analogy: { en: 'Find the right folder', ru: 'Найти нужную папку' },
    badge: { en: 'Today', ru: 'Сегодня' },
    week: 4,
    today: true,
  },
  {
    code: 'DCL',
    full: 'Data Control Language',
    what: { en: 'permissions', ru: 'права' },
    example: 'GRANT / REVOKE',
    analogy: { en: 'Who gets a key to the cabinet', ru: 'Кому дать ключ от шкафа' },
    badge: { en: 'Soon', ru: 'Скоро' },
  },
  {
    code: 'TCL',
    full: 'Transaction Control Language',
    what: { en: 'transactions', ru: 'транзакции' },
    example: 'COMMIT / ROLLBACK',
    analogy: { en: 'Save or undo everything you did', ru: 'Сохранить или отменить всё сделанное' },
    badge: { en: 'Soon · week 10', ru: 'Скоро · неделя 10' },
  },
];
