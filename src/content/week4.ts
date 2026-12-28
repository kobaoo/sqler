// Week 4 lecture: data types, DML, DQL (EN + RU). Same format as chapters.ts.
import type { Chapter } from './chapters';

// ---------- Setup: each chapter = seed + solutions of the previous chapters ----------

const SEED = `
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);
CREATE TABLE authors (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL
);
CREATE TABLE articles (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT,
  author_id INT REFERENCES authors(id),
  category_id INT REFERENCES categories(id),
  views INT DEFAULT 0 CHECK (views >= 0)
);

INSERT INTO categories (name) VALUES ('Sport'), ('Tech'), ('Culture'), ('City');

INSERT INTO authors (full_name, email) VALUES
  ('Aigerim S.', 'aigerim@news.kz'),
  ('Erlan T.', 'erlan@news.kz'),
  ('Dana K.', 'dana@news.kz');

INSERT INTO articles (title, content, author_id, category_id, views) VALUES
  ('We are launching!', 'Today at 10:00 we go live.', 1, 4, 520),
  ('How to survive winter in Astana', 'Layers, tea and patience.', 3, 4, 340),
  ('Barys wins at home', 'A great night at the arena.', 2, 1, 150),
  ('How AI writes headlines', 'Spoiler: not this one.', 1, 2, 100),
  ('Astana Opera: new season', NULL, 3, 3, 500),
  ('Top 5 laptops for students', 'Light, cheap, long battery.', 2, 2, 95),
  ('Marathon road closures', 'Streets closed from 7:00.', NULL, 4, 0),
  ('Kazakh cinema week', 'Five films, one week.', 3, 3, 230);
`;

const ADD_COLUMNS = `ALTER TABLE articles
  ADD COLUMN published_at DATE,
  ADD COLUMN is_premium BOOLEAN DEFAULT false,
  ADD COLUMN price NUMERIC(6,2);`;

const ADD_TIMUR = `INSERT INTO authors (full_name, email)
VALUES ('Timur B.', 'timur@news.kz')
RETURNING id, full_name;`;

const ADD_ARTICLES = `INSERT INTO articles (title, author_id, category_id) VALUES
  ('Football league table', 4, 1),
  ('New phones of the year', 4, 2)
RETURNING id, title, views;`;

const FIX_MARATHON = `UPDATE articles
SET author_id = 3
WHERE title = 'Marathon road closures';`;

const ALL_PREMIUM = 'UPDATE articles SET is_premium = true;';

const FIX_PREMIUM = `UPDATE articles SET is_premium = false
WHERE id <> 5;`;

const DELETE_AD = `DELETE FROM articles
WHERE title = 'Top 5 laptops for students';`;

const join = (...s: string[]) => s.join('\n');
const S2 = join(SEED, ADD_COLUMNS);
const S3 = join(S2, ADD_TIMUR, ADD_ARTICLES);
const S4 = join(S3, FIX_MARATHON, ALL_PREMIUM, FIX_PREMIUM, DELETE_AD);

const colType = (c: string, cond: string) =>
  `EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'articles' AND column_name = '${c}' AND ${cond})`;

// ---------- Chapters ----------

export const chapters4: Chapter[] = [
  {
    id: 1,
    time: '10:00',
    title: { en: 'The empty site', ru: 'Сайт пустой' },
    topic: 'DATA TYPES',
    setup: SEED,
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '10:00',
        text: {
          en: 'We’re live! 🎉 Marketing wants more info on articles: a publish date, a premium flag and a price.',
          ru: 'Мы в эфире! 🎉 Маркетинг хочет больше данных о статьях: дату публикации, флаг «премиум» и цену.',
        },
      },
      {
        kind: 'task',
        title: { en: 'Add three columns to articles', ru: 'Добавьте три колонки в articles' },
        text: {
          en: 'published_at — a date · is_premium — yes/no, false by default · price — up to 9999.99',
          ru: 'published_at — дата · is_premium — да/нет, по умолчанию false · price — до 9999.99',
        },
        hint: [
          { en: 'Types: DATE, BOOLEAN, NUMERIC(6,2)', ru: 'Типы: DATE, BOOLEAN, NUMERIC(6,2)' },
          { en: 'ALTER TABLE articles ADD COLUMN …, ADD COLUMN …;', ru: 'ALTER TABLE articles ADD COLUMN …, ADD COLUMN …;' },
        ],
        solution: ADD_COLUMNS,
        check: `SELECT ${[
          colType('published_at', "data_type = 'date'"),
          colType('is_premium', "data_type = 'boolean' AND column_default = 'false'"),
          colType('price', "data_type = 'numeric' AND numeric_precision = 6 AND numeric_scale = 2"),
        ].join(' AND ')}`,
        doneText: { en: 'Three new columns, three different types 👉', ru: 'Три новые колонки, три разных типа 👉' },
      },
      {
        kind: 'predict',
        question: { en: 'Erlan writes “a lot” into views. Pass or fail?', ru: 'Ерлан пишет в views «a lot». Пройдёт или упадёт?' },
        sql: "UPDATE articles SET views = 'a lot' WHERE id = 1;",
        answer: 'fail',
        explain: {
          en: 'Each column has a type. PostgreSQL won’t put text into INT (22P02).',
          ru: 'У каждой колонки есть тип. PostgreSQL не положит текст в INT (22P02).',
        },
      },
      {
        kind: 'takeaway',
        title: { en: 'Data types', ru: 'Типы данных' },
        text: { en: 'A type decides what a column can hold.', ru: 'Тип решает, что может лежать в колонке.' },
        rows: [
          { name: 'INT', tag: 'SERIAL', text: { en: 'whole numbers; SERIAL counts by itself', ru: 'целые числа; SERIAL считает сам' } },
          { name: 'NUMERIC', tag: '(6,2)', text: { en: 'exact money, up to 9999.99', ru: 'точные деньги, до 9999.99' } },
          { name: 'TEXT', tag: 'VARCHAR(n)', text: { en: 'strings; VARCHAR has a length limit', ru: 'строки; у VARCHAR есть предел длины' } },
          { name: 'BOOLEAN', tag: '', text: { en: 'true or false', ru: 'true или false' } },
          { name: 'DATE', tag: '', text: { en: 'a day: 2026-01-31', ru: 'день: 2026-01-31' } },
          { name: 'TIMESTAMP', tag: '', text: { en: 'a day and a time', ru: 'день и время' } },
        ],
      },
    ],
  },

  {
    id: 2,
    time: '10:10',
    title: { en: 'First articles', ru: 'Первые статьи' },
    topic: 'INSERT',
    setup: S2,
    steps: [
      {
        kind: 'chat',
        from: 'system',
        text: { en: 'Erlan added a new author, Timur', ru: 'Ерлан добавил нового автора — Тимура' },
        sql: ADD_TIMUR,
      },
      {
        kind: 'chat',
        from: 'aigerim',
        time: '10:11',
        text: {
          en: 'Welcome, Timur! His id is 4. Add his two articles in one go: one for Sport (1), one for Tech (2).',
          ru: 'Тимур, добро пожаловать! Его id — 4. Добавьте две его статьи одной командой: в Sport (1) и в Tech (2).',
        },
      },
      {
        kind: 'task',
        title: { en: 'Insert Timur’s two articles', ru: 'Вставьте две статьи Тимура' },
        text: { en: 'Any titles · author_id = 4 · category_id = 1 and 2', ru: 'Заголовки любые · author_id = 4 · category_id = 1 и 2' },
        hint: [
          { en: 'INSERT INTO table (columns) VALUES (…), (…);', ru: 'INSERT INTO таблица (колонки) VALUES (…), (…);' },
          { en: 'Add RETURNING id, title, views to see what was inserted', ru: 'Добавьте RETURNING id, title, views — увидите, что вставилось' },
        ],
        solution: ADD_ARTICLES,
        check: `SELECT (SELECT array_agg(category_id ORDER BY category_id) FROM articles
  WHERE author_id = (SELECT id FROM authors WHERE email = 'timur@news.kz')) = ARRAY[1, 2]`,
        doneText: { en: 'Two articles in. We never set views — DEFAULT made it 0', ru: 'Две статьи на месте. views мы не указали — DEFAULT поставил 0' },
      },
      {
        kind: 'takeaway',
        title: { en: 'INSERT', ru: 'INSERT' },
        text: {
          en: 'INSERT adds rows. Columns you skip get their DEFAULT, or NULL. RETURNING shows what was inserted.',
          ru: 'INSERT добавляет строки. Пропущенные колонки получают DEFAULT или NULL. RETURNING показывает, что вставилось.',
        },
        example: 'INSERT INTO articles (title, author_id) VALUES (…), (…);',
      },
    ],
  },

  {
    id: 3,
    time: '10:15',
    title: { en: 'Erlan forgot WHERE', ru: 'Ерлан забыл WHERE' },
    topic: 'UPDATE · DELETE',
    setup: S3,
    steps: [
      {
        kind: 'chat',
        from: 'system',
        text: { en: 'Erlan gave the marathon article to Dana', ru: 'Ерлан указал Дану автором статьи о марафоне' },
        sql: FIX_MARATHON,
      },
      {
        kind: 'chat',
        from: 'aigerim',
        time: '10:16',
        text: { en: 'Good. Now make the Astana Opera article premium. Only that one!', ru: 'Хорошо. Теперь сделайте премиум-статьёй Astana Opera. Только её!' },
      },
      {
        kind: 'quiz',
        question: { en: 'Erlan is fast… How many rows will change?', ru: 'Ерлан уже печатает… Сколько строк изменится?' },
        sql: ALL_PREMIUM,
        options: [
          { en: '1 row', ru: '1 строка' },
          { en: 'All 10', ru: 'Все 10' },
        ],
        answer: 1,
        rows: 10,
        explain: { en: 'No WHERE — so UPDATE touched every row. The whole site is premium now 🙈', ru: 'WHERE нет — UPDATE изменил все строки. Теперь весь сайт премиум 🙈' },
      },
      {
        kind: 'task',
        title: { en: 'Fix it: only article 5 is premium', ru: 'Исправьте: премиум только статья 5' },
        text: { en: 'id = 5 stays true, all the others become false', ru: 'У id = 5 остаётся true, у остальных false' },
        hint: [
          { en: 'UPDATE table SET column = value WHERE condition;', ru: 'UPDATE таблица SET колонка = значение WHERE условие;' },
          { en: '“Not equal” is <> in SQL', ru: '«Не равно» в SQL — это <>' },
        ],
        solution: FIX_PREMIUM,
        check: 'SELECT count(*) = 1 AND min(id) = 5 AND (SELECT count(*) FROM articles) = 10 FROM articles WHERE is_premium',
        doneText: { en: 'One premium article, as planned', ru: 'Одна премиум-статья, как и просили' },
      },
      {
        kind: 'task',
        title: { en: 'Delete the ad', ru: 'Удалите рекламу' },
        text: { en: '“Top 5 laptops for students” is an ad. Remove only this article', ru: '«Top 5 laptops for students» — это реклама. Удалите только эту статью' },
        hint: [
          { en: 'DELETE FROM table WHERE condition;', ru: 'DELETE FROM таблица WHERE условие;' },
          { en: 'Text goes in single quotes: title = \'…\'', ru: 'Текст — в одинарных кавычках: title = \'…\'' },
        ],
        solution: DELETE_AD,
        check: "SELECT count(*) = 9 AND count(*) FILTER (WHERE title = 'Top 5 laptops for students') = 0 FROM articles",
        doneText: { en: 'The ad is gone, 9 articles left', ru: 'Рекламы нет, осталось 9 статей' },
      },
      {
        kind: 'takeaway',
        title: { en: 'UPDATE and DELETE', ru: 'UPDATE и DELETE' },
        text: {
          en: 'Without WHERE they touch every row. Write WHERE first.',
          ru: 'Без WHERE они меняют все строки. Сначала пишите WHERE.',
        },
        example: `UPDATE articles SET views = views + 10 WHERE id = 5;
DELETE FROM articles WHERE id = 6;`,
      },
    ],
  },

  {
    id: 4,
    time: '10:25',
    title: { en: 'Top of the homepage', ru: 'Топ на главной' },
    topic: 'SELECT · ORDER BY',
    setup: S4,
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '10:25',
        text: {
          en: 'I need a list for the editors: headline and views only. Call the first column “headline”.',
          ru: 'Нужен список для редакторов: только заголовок и просмотры. Первую колонку назовите «headline».',
        },
      },
      {
        kind: 'query',
        title: { en: 'List headline and views', ru: 'Выведите headline и views' },
        text: { en: 'All articles, title shown as headline', ru: 'Все статьи, title показать как headline' },
        hint: [
          { en: 'SELECT column, column FROM table;', ru: 'SELECT колонка, колонка FROM таблица;' },
          { en: 'column AS new_name', ru: 'колонка AS новое_имя' },
        ],
        solution: 'SELECT title AS headline, views FROM articles;',
        compareColumns: 'names',
        doneText: { en: 'The list is ready. In the table the column is still title', ru: 'Список готов. В самой таблице колонка по-прежнему title' },
      },
      {
        kind: 'quiz',
        question: { en: '9 articles, 4 categories. How many rows?', ru: '9 статей, 4 рубрики. Сколько будет строк?' },
        sql: 'SELECT DISTINCT category_id FROM articles;',
        options: [
          { en: '4 rows', ru: '4 строки' },
          { en: '9 rows', ru: '9 строк' },
        ],
        answer: 0,
        rows: 4,
        explain: { en: 'DISTINCT removes repeats. Without it there would be 9 rows.', ru: 'DISTINCT убирает повторы. Без него было бы 9 строк.' },
      },
      {
        kind: 'chat',
        from: 'aigerim',
        time: '10:29',
        text: { en: 'Now the homepage block: top 3 most viewed articles 🏆', ru: 'Теперь блок для главной: 3 самые читаемые статьи 🏆' },
      },
      {
        kind: 'query',
        title: { en: 'Top 3 by views', ru: 'Топ-3 по просмотрам' },
        text: { en: 'title and views, most viewed first', ru: 'title и views, самые читаемые сверху' },
        hint: [
          { en: 'ORDER BY column DESC — largest first', ru: 'ORDER BY колонка DESC — сначала большие' },
          { en: 'LIMIT 3 goes at the very end', ru: 'LIMIT 3 — в самом конце' },
        ],
        solution: `SELECT title, views FROM articles
ORDER BY views DESC
LIMIT 3;`,
        ordered: true,
        doneText: { en: 'The homepage has its top 3 🏆', ru: 'Топ-3 на главной 🏆' },
      },
      {
        kind: 'takeaway',
        title: { en: 'SELECT', ru: 'SELECT' },
        text: { en: 'Without ORDER BY, the order of rows is not guaranteed.', ru: 'Без ORDER BY порядок строк не гарантирован.' },
        rows: [
          { name: 'AS', tag: '', text: { en: 'renames a column in the result only', ru: 'переименовывает колонку только в результате' } },
          { name: 'DISTINCT', tag: '', text: { en: 'removes duplicate rows', ru: 'убирает повторы строк' } },
          { name: 'ORDER BY', tag: 'ASC · DESC', text: { en: 'sorts; ASC is the default', ru: 'сортирует; по умолчанию ASC' } },
          { name: 'LIMIT 3', tag: '', text: { en: 'takes the first 3 rows', ru: 'берёт первые 3 строки' } },
          { name: 'OFFSET 3', tag: '', text: { en: 'skips 3 rows: “Load more”', ru: 'пропускает 3 строки: «Показать ещё»' } },
          { name: 'FETCH', tag: 'standard', text: { en: 'FETCH FIRST 3 ROWS ONLY = LIMIT 3', ru: 'FETCH FIRST 3 ROWS ONLY = LIMIT 3' } },
        ],
      },
    ],
  },

  {
    id: 5,
    time: '10:35',
    title: { en: 'Site search', ru: 'Поиск по сайту' },
    topic: 'WHERE',
    setup: S4,
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '10:35',
        text: {
          en: 'Picks for the newsletter: City articles (category 4) with more than 300 views.',
          ru: 'Подборка для рассылки: статьи City (рубрика 4), у которых больше 300 просмотров.',
        },
      },
      {
        kind: 'query',
        title: { en: 'Popular City articles', ru: 'Популярные статьи City' },
        text: { en: 'title and views · category_id is 4 and views over 300', ru: 'title и views · category_id = 4 и больше 300 просмотров' },
        hint: [
          { en: 'WHERE goes after FROM', ru: 'WHERE пишется после FROM' },
          { en: 'WHERE condition AND condition', ru: 'WHERE условие AND условие' },
        ],
        solution: `SELECT title, views FROM articles
WHERE category_id = 4 AND views > 300;`,
        doneText: { en: 'Two City articles for the newsletter', ru: 'Две статьи City для рассылки' },
      },
      {
        kind: 'quiz',
        question: { en: 'Sport and Tech never got 200 views. How many rows?', ru: 'Sport и Tech не набрали и 200. Сколько будет строк?' },
        sql: `SELECT title, views FROM articles
WHERE category_id = 1 OR category_id = 2 AND views > 200;`,
        options: [
          { en: '0 rows', ru: '0 строк' },
          { en: '2 rows', ru: '2 строки' },
        ],
        answer: 1,
        rows: 2,
        explain: {
          en: 'AND runs before OR, so all of Sport got in. With brackets — (… OR …) AND views > 200 — it’s 0 rows.',
          ru: 'AND выполняется раньше OR, поэтому попал весь Sport. Со скобками — (… OR …) AND views > 200 — будет 0 строк.',
        },
      },
      {
        kind: 'query',
        title: { en: 'Search: titles that start with “How”', ru: 'Поиск: заголовки, которые начинаются с «How»' },
        text: { en: 'Show only title', ru: 'Вывести только title' },
        hint: [
          { en: 'LIKE compares text with a pattern', ru: 'LIKE сравнивает текст с шаблоном' },
          { en: '% means “any characters”', ru: '% — это «любые символы»' },
        ],
        solution: `SELECT title FROM articles
WHERE title LIKE 'How%';`,
        doneText: { en: 'Search works 🔍', ru: 'Поиск работает 🔍' },
      },
      {
        kind: 'query',
        title: { en: 'From 100 to 500 views, Culture or City', ru: 'От 100 до 500 просмотров, Culture или City' },
        text: { en: 'title and views · both ends included · categories 3 and 4', ru: 'title и views · границы включены · рубрики 3 и 4' },
        hint: [
          { en: 'views BETWEEN 100 AND 500', ru: 'views BETWEEN 100 AND 500' },
          { en: 'category_id IN (3, 4)', ru: 'category_id IN (3, 4)' },
        ],
        solution: `SELECT title, views FROM articles
WHERE views BETWEEN 100 AND 500
  AND category_id IN (3, 4);`,
        doneText: { en: 'The Opera with exactly 500 views is in: BETWEEN includes both ends', ru: 'Опера ровно с 500 просмотрами попала: BETWEEN включает границы' },
      },
      {
        kind: 'takeaway',
        title: { en: 'WHERE', ru: 'WHERE' },
        text: { en: 'WHERE keeps only the rows that match.', ru: 'WHERE оставляет только подходящие строки.' },
        rows: [
          { name: 'AND · OR', tag: '', text: { en: 'AND goes first; use brackets', ru: 'сначала AND; ставьте скобки' } },
          { name: 'NOT', tag: '', text: { en: 'flips the condition', ru: 'переворачивает условие' } },
          { name: 'BETWEEN', tag: '', text: { en: 'includes both ends', ru: 'включает обе границы' } },
          { name: 'IN (…)', tag: '', text: { en: 'a short OR', ru: 'короткий OR' } },
          { name: 'LIKE', tag: '% _', text: { en: '% any characters, _ exactly one', ru: '% любые символы, _ ровно один' } },
          { name: 'ILIKE', tag: '', text: { en: 'same, but ignores upper/lower case', ru: 'то же, но без учёта регистра' } },
        ],
      },
    ],
  },

  {
    id: 6,
    time: '10:48',
    title: { en: 'Lost texts', ru: 'Потерянные тексты' },
    topic: 'IS NULL · TEXT',
    setup: S4,
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '10:48',
        text: { en: 'Some articles have no text at all 😱 Find them before readers do!', ru: 'У некоторых статей вообще нет текста 😱 Найдите их раньше читателей!' },
      },
      {
        kind: 'quiz',
        question: { en: '3 articles have no text. How many will this find?', ru: 'Без текста 3 статьи. Сколько найдёт этот запрос?' },
        sql: 'SELECT title FROM articles WHERE content = NULL;',
        options: [
          { en: '0 rows', ru: '0 строк' },
          { en: '3 rows', ru: '3 строки' },
        ],
        answer: 0,
        rows: 0,
        explain: {
          en: 'NULL means “unknown”. It is never equal to anything, not even to NULL.',
          ru: 'NULL значит «неизвестно». Он ничему не равен, даже другому NULL.',
        },
      },
      {
        kind: 'query',
        title: { en: 'Find articles without text', ru: 'Найдите статьи без текста' },
        text: { en: 'Show title where content is missing', ru: 'Вывести title там, где нет content' },
        hint: [{ en: 'IS NULL instead of = NULL', ru: 'IS NULL вместо = NULL' }],
        solution: `SELECT title FROM articles
WHERE content IS NULL;`,
        doneText: { en: 'Found all three', ru: 'Нашли все три' },
      },
      {
        kind: 'query',
        title: { en: 'Headlines in CAPS, with their length', ru: 'Заголовки КАПСОМ и их длина' },
        text: { en: 'Two columns for the newsletter, all articles', ru: 'Две колонки для рассылки, все статьи' },
        hint: [
          { en: 'UPPER(…) makes text uppercase', ru: 'UPPER(…) переводит текст в верхний регистр' },
          { en: 'LENGTH(…) counts characters', ru: 'LENGTH(…) считает символы' },
        ],
        solution: 'SELECT UPPER(title) AS headline, LENGTH(title) AS len FROM articles;',
        doneText: { en: 'Loud headlines. In the table nothing changed', ru: 'Громкие заголовки. В таблице ничего не изменилось' },
      },
      {
        kind: 'takeaway',
        title: { en: 'NULL and text', ru: 'NULL и строки' },
        text: {
          en: 'Check NULL only with IS NULL / IS NOT NULL. Functions change the result, not the table.',
          ru: 'NULL проверяем только через IS NULL / IS NOT NULL. Функции меняют результат, а не таблицу.',
        },
        rows: [
          { name: 'UPPER', tag: 'LOWER', text: { en: 'change the case', ru: 'меняют регистр' } },
          { name: 'LENGTH', tag: '', text: { en: 'number of characters', ru: 'количество символов' } },
          { name: 'CONCAT', tag: '||', text: { en: 'joins strings', ru: 'склеивает строки' } },
          { name: 'LEFT', tag: 'SUBSTRING', text: { en: 'cut out a part', ru: 'вырезают часть' } },
          { name: 'TRIM', tag: '', text: { en: 'removes spaces at the ends', ru: 'убирает пробелы по краям' } },
          { name: 'REPLACE', tag: '', text: { en: 'swaps one text for another', ru: 'заменяет один текст другим' } },
        ],
      },
    ],
  },

  {
    id: 7,
    time: '11:00',
    title: { en: 'Newsletter out 🎉', ru: 'Рассылка ушла 🎉' },
    topic: 'ALL TOGETHER',
    setup: S4,
    steps: [
      {
        kind: 'chat',
        from: 'aigerim',
        time: '11:00',
        text: {
          en: 'Last one! The 5 most viewed articles that have text and aren’t premium, title in CAPS. Skip the very first — it’s already on the banner.',
          ru: 'Последнее! 5 самых читаемых статей с текстом и не премиум, заголовок КАПСОМ. Самую первую пропустите — она уже на баннере.',
        },
      },
      {
        kind: 'challenge',
        title: { en: 'Challenge', ru: 'Вызов' },
        text: {
          en: 'title in CAPS + views · has text · not premium · most viewed first · skip 1, take 5',
          ru: 'заголовок КАПСОМ + views · есть текст · не премиум · сначала самые читаемые · пропустить 1, взять 5',
        },
        minutes: 4,
      },
      {
        kind: 'query',
        title: { en: 'The newsletter', ru: 'Рассылка' },
        text: {
          en: 'title in CAPS + views · has text · not premium · most viewed first · skip 1, take 5',
          ru: 'заголовок КАПСОМ + views · есть текст · не премиум · сначала самые читаемые · пропустить 1, взять 5',
        },
        hint: [
          { en: 'Order: SELECT → FROM → WHERE → ORDER BY → LIMIT', ru: 'Порядок: SELECT → FROM → WHERE → ORDER BY → LIMIT' },
          { en: 'WHERE content IS NOT NULL AND NOT is_premium', ru: 'WHERE content IS NOT NULL AND NOT is_premium' },
          { en: 'LIMIT 5 OFFSET 1', ru: 'LIMIT 5 OFFSET 1' },
        ],
        solution: `SELECT UPPER(title) AS headline, views
FROM articles
WHERE content IS NOT NULL AND NOT is_premium
ORDER BY views DESC
LIMIT 5 OFFSET 1;`,
        ordered: true,
        doneText: { en: 'Newsletter sent! 💌', ru: 'Рассылка отправлена! 💌' },
      },
      {
        kind: 'finale',
        kicker: { en: '● 11:00 · newsletter sent', ru: '● 11:00 · рассылка отправлена' },
        title: { en: 'The newsletter is out', ru: 'Рассылка ушла' },
        commands: ['INSERT', 'UPDATE', 'DELETE', 'SELECT', 'AS', 'DISTINCT', 'ORDER BY', 'LIMIT', 'OFFSET', 'WHERE', 'BETWEEN', 'IN', 'LIKE', 'IS NULL', 'UPPER', 'LENGTH'],
        next: { en: 'Week 5: JOIN — reading several tables at once 🔗', ru: 'Неделя 5: JOIN — читаем несколько таблиц сразу 🔗' },
      },
    ],
  },
];
