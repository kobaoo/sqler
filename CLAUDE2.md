# Задача: неделя 4 — «Сайт запущен» (DML и DQL)

Добавь в существующее приложение «Newsroom Launch» второй урок для 4-й недели. Урок 3-й недели (DDL) не ломай: он должен работать как раньше.

## Контекст

- Курс: Database Management Systems (PostgreSQL), 4-я неделя: **«Data Types, DML & DQL. Filtering Data»**.
- По силлабусу нужно покрыть:
  - типы данных PostgreSQL;
  - `INSERT`, `UPDATE`, `DELETE`;
  - `SELECT`, алиасы (`AS`), `DISTINCT`, `ORDER BY`;
  - строковые функции;
  - `WHERE`: операторы сравнения и логические (`AND`, `OR`, `NOT`), `BETWEEN`, `IN`, `LIKE`, `IS NULL`;
  - `LIMIT` / `OFFSET`, `FETCH`.
- Практика по силлабусу: заполнить базу данными, писать SELECT с DISTINCT, сортировкой, строковыми функциями и фильтрами, **проверять NULL и граничные случаи**.
- Формат тот же, что на 3-й неделе: игру ведёт преподаватель на проекторе, группа подсказывает и голосует.
- Язык интерфейса и всех текстов урока — **английский** (как в уроке 3-й недели). Тексты держи в `src/content/`.

## Сюжет

Продолжение 3-й недели. 10:00, сайт запущен 🎉, но он пустой. Главред **Aigerim** присылает задачи: наполнить сайт статьями, исправить ошибки, найти нужные материалы для главной страницы и рассылки. Стажёр **Erlan** снова иногда ошибается, например запускает UPDATE без WHERE.

Таймлайн: **10:00 → 11:00 «First newsletter goes out»**.

## Что поменять в существующем приложении

1. **Стартовая страница SQL TYPES:**
   - DDL получает бейдж «✓ Week 3» и остаётся кликабельной, она открывает урок 3-й недели;
   - **DML и DQL** получают бейдж «Today» и обводку акцентом; клик по любой из них открывает урок 4-й недели (с той же анимацией перехода);
   - DCL и TCL остаются «Soon».
2. **Роутинг:** `/` — стартовая, `/week/3` и `/week/4` — уроки. Добавь `vercel.json` для SPA, если его ещё нет.
3. **Движок глав:** добавь новые типы шагов (см. ниже), старые не меняй.
4. **Дизайн:** используй существующий стиль проекта («газетная бумага + маркер»: кремовый фон, фиолетовый акцент `#5B3DF5`, жёлтый маркер `#FFD84D`, Space Grotesk / Inter / JetBrains Mono). Новых цветов и шрифтов не вводи.

## Новые типы шагов

```ts
// DQL: студент пишет SELECT, результат сравнивается с эталонным запросом
| { kind: 'query'; title: string; hint: string[]; solution: string;
    ordered?: boolean;            // true, если важен порядок строк (есть ORDER BY)
    compareColumns?: 'count' | 'names'; // по умолчанию 'count': совпадает число колонок и значения
  }

// DML: студент меняет данные, проверяется состояние БД
// (это уже существующий 'task' с check: SQL → boolean, отдельный тип не нужен)
```

**Как проверять `query`:**

- Выполни SQL студента и `solution`, сравни наборы строк.
- Если `ordered: true` — сравнивай по порядку, иначе как мультимножества.
- Имена колонок по умолчанию не сравниваются (алиас может быть любым), только количество колонок и значения. Где алиас и есть суть задачи, ставь `compareColumns: 'names'`.
- Показывай обе таблицы рядом: «Your result» и «Expected», с подсветкой разницы, и счётчик строк (например, «4 rows · expected 4»).
- Запросы, которые меняют данные, в `query`-шагах не выполняй. Проверь, что запрос начинается с `SELECT` или `WITH`, иначе покажи подсказку.

**Новые коды ошибок для break-шагов:**

- `22P02` invalid_text_representation (например, `'abc'` в INT);
- `22001` string_data_right_truncation (строка длиннее `VARCHAR(n)`);
- `23502`, `23503`, `23505` — как раньше.

## Начальные данные (setup урока)

Урок начинается со схемы, которая получилась в конце 3-й недели, плюс немного данных. Используй ровно эти данные, чтобы решения и проверки были стабильными:

```sql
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
```

После каждой главы состояние копится: `setup` следующей главы = этот seed + решения всех прошлых глав (чтобы `R` и переход на любую главу работали).

## Главы

Тон чата живой и короткий, с эмодзи без перебора. Тексты ниже — основа, их можно чуть улучшить, но смысл и SQL не меняй.

### Глава 1 · 10:00 · «Сайт пустой» · типы данных

- Aigerim: «We’re live! 🎉 Marketing wants more info on articles: publish date, a premium flag and a price for premium ones.»
- task: добавить колонки `published_at DATE`, `is_premium BOOLEAN DEFAULT false`, `price NUMERIC(6,2)`.
  - check: все три колонки есть с нужными типами.
  - solution:
    ```sql
    ALTER TABLE articles
      ADD COLUMN published_at DATE,
      ADD COLUMN is_premium BOOLEAN DEFAULT false,
      ADD COLUMN price NUMERIC(6,2);
    ```
- predict: `UPDATE articles SET views = 'a lot' WHERE id = 1;` → **fail**, `22P02`. explain: «Each column has a type. PostgreSQL won’t put text into INT.»
- takeaway — карточка с типами:
  - `INT` / `SERIAL` — целые числа, автонумерация;
  - `NUMERIC(6,2)` — точные деньги, до 9999.99;
  - `TEXT` / `VARCHAR(n)` — строки (VARCHAR с ограничением длины);
  - `BOOLEAN` — true/false;
  - `DATE` / `TIMESTAMP` — дата, дата и время.

### Глава 2 · 10:10 · «Первые статьи» · `INSERT`

- Aigerim: «Timur joined the team. Add him as an author, then add his two articles in one go.»
- task 1: добавить автора `('Timur B.', 'timur@news.kz')` · check: автор с этим email есть.
- task 2: одной командой вставить две статьи Тимура (любые заголовки, `category_id` 1 и 2) · check: у Тимура ровно 2 статьи.
  - solution:
    ```sql
    INSERT INTO articles (title, author_id, category_id) VALUES
      ('Football league table', 4, 1),
      ('New phones of the year', 4, 2)
    RETURNING id, title, views;
    ```
- predict: что будет в `views` у новых статей? Варианты на кнопках: **NULL** / **0**. Ответ: **0**, сработал `DEFAULT`.
- break: вставить статью без `title` → `23502`.
- takeaway: «INSERT adds rows. Columns you skip get their DEFAULT, or NULL. RETURNING shows what was inserted.»

### Глава 3 · 10:20 · «Опечатка на главной» · `UPDATE` и `DELETE`

- Aigerim: «The marathon article has no author. It’s Dana’s. And give every Tech article +10 views — we shared them on Instagram.»
- task 1: `UPDATE articles SET author_id = 3 WHERE title = 'Marathon road closures';` · check: у статьи author_id = 3.
- task 2: `UPDATE articles SET views = views + 10 WHERE category_id = 2;` · check: views Tech-статей выросли на 10 (сравни с seed).
- **Ошибка Ерлана** (system): «Erlan ran: `UPDATE articles SET is_premium = true;`» Выполнить автоматически, показать, что **все** статьи стали premium.
- predict перед этим: «Erlan forgot WHERE. How many rows will change?» Варианты: **1** / **all**. Ответ: **all**.
- task 3: исправить — сделать premium только статью id = 5 · check: premium ровно одна статья, id = 5.
- task 4: удалить статью `'Top 5 laptops for students'` (это реклама) · check: её нет, остальные на месте.
- predict: `DELETE FROM authors WHERE id = 2;` → **fail**, `23503` (у Ерлана есть статьи). explain: «FOREIGN KEY from week 3 still protects us.»
- takeaway: «UPDATE and DELETE without WHERE touch every row. Always write WHERE first.»

### Глава 4 · 10:30 · «Что у нас есть» · `SELECT`, `AS`, `DISTINCT`

- Aigerim: «I need a quick list for the editors: headline and views only.»
- query: `SELECT title AS headline, views FROM articles;` · `compareColumns: 'names'` (алиас `headline` — суть задачи).
- query: какие `category_id` вообще используются в статьях, без повторов · solution: `SELECT DISTINCT category_id FROM articles;`
- predict: сколько строк вернёт `SELECT category_id FROM articles;` и сколько вернёт `SELECT DISTINCT category_id FROM articles;`? Показать оба числа после ответа.
- takeaway: «AS renames a column in the result only. DISTINCT removes duplicate rows.»

### Глава 5 · 10:35 · «Топ на главной» · `ORDER BY`, `LIMIT`, `OFFSET`, `FETCH`

- Aigerim: «Homepage block: top 3 most viewed articles.»
- query (`ordered: true`): `SELECT title, views FROM articles ORDER BY views DESC LIMIT 3;`
- Aigerim: «And “Load more” shows the next 3.»
- query (`ordered: true`): `SELECT title, views FROM articles ORDER BY views DESC LIMIT 3 OFFSET 3;`
- predict: `LIMIT 3` без `ORDER BY` — порядок гарантирован? Ответ: **нет**. explain: «Without ORDER BY the database may return any 3 rows.»
- Показать на карточке, что `FETCH FIRST 3 ROWS ONLY` — то же, что `LIMIT 3` (стандарт SQL).
- takeaway: «ORDER BY … DESC sorts from largest. LIMIT n takes n rows, OFFSET k skips k.»

### Глава 6 · 10:40 · «Подборка для рассылки» · `WHERE`, `AND`, `OR`, `NOT`

- Aigerim: «Newsletter: City articles with more than 300 views.»
- query: `SELECT title, views FROM articles WHERE category_id = 4 AND views > 300;`
- predict (приоритет операторов): сколько строк вернёт
  ```sql
  SELECT title FROM articles
  WHERE category_id = 1 OR category_id = 2 AND views > 200;
  ```
  Показать, что `AND` выполняется раньше `OR`, и сравнить со скобками `(category_id = 1 OR category_id = 2) AND views > 200`.
- takeaway: «AND binds stronger than OR. When in doubt, use brackets.»

### Глава 7 · 10:45 · «Поиск по сайту» · `BETWEEN`, `IN`, `LIKE`

- Aigerim: «Readers search by title. Find everything that starts with “How”.»
- query: `SELECT title FROM articles WHERE title LIKE 'How%';`
- query: статьи про Астану, где слово в любом месте заголовка · `WHERE title LIKE '%Astana%'`
- predict: найдёт ли `WHERE title LIKE '%astana%'` (с маленькой буквы) что-нибудь? Ответ: **нет**, LIKE чувствителен к регистру. Показать `ILIKE` как решение.
- Aigerim: «Mid-popular articles: from 100 to 500 views, in Culture or City.»
- query: `SELECT title, views FROM articles WHERE views BETWEEN 100 AND 500 AND category_id IN (3, 4);`
- predict (граница): попадёт ли статья ровно со 100 или ровно с 500 просмотрами? Ответ: **да**, BETWEEN включает обе границы.
- takeaway: «% = any characters, \_ = one character. BETWEEN includes both ends. IN is a short OR.»

### Глава 8 · 10:50 · «Потерянные тексты» · `IS NULL`

- Aigerim: «Some articles have no text at all. Find them before readers do!»
- predict: `SELECT title FROM articles WHERE content = NULL;` — сколько строк? Ответ: **0**. explain: «NULL is “unknown”, it is never equal to anything, even to NULL.»
- query: `SELECT title FROM articles WHERE content IS NULL;`
- query: статьи, у которых price ещё не задана, но они premium · `WHERE is_premium AND price IS NULL`
- takeaway: «Compare with NULL only using IS NULL / IS NOT NULL.»

### Глава 9 · 10:55 · «Красивая рассылка» · строковые функции

- Aigerim: «Newsletter format: headline in CAPS, its length, and the author as “Name <email>”.»
- query:
  ```sql
  SELECT UPPER(a.title) AS headline, LENGTH(a.title) AS len,
         CONCAT(au.full_name, ' <', au.email, '>') AS author
  FROM articles a, authors au
  WHERE a.author_id = au.id;
  ```
  (Соединения таблиц формально идут на 5-й неделе. Если это кажется рано, замени задачу на ту же без автора: `UPPER(title)`, `LENGTH(title)`, `LEFT(title, 15) || '…'`.)
- Карточка-шпаргалка: `UPPER`, `LOWER`, `LENGTH`, `CONCAT` или `||`, `LEFT`, `SUBSTRING`, `TRIM`, `REPLACE`.
- takeaway: «String functions change how text looks in the result, not in the table.»

### Глава 10 · 11:00 · «Рассылка ушла 🎉» · финальный вызов

- Режим «Вызов» (как в 3-й неделе): таймер 5 минут, студенты пишут у себя, потом преподаватель открывает решение.
- Aigerim: «Last one: 5 most viewed articles that have text, not premium, title in CAPS. Skip the very first one — it’s already on the banner.»
- query (`ordered: true`):
  ```sql
  SELECT UPPER(title) AS headline, views
  FROM articles
  WHERE content IS NOT NULL AND NOT is_premium
  ORDER BY views DESC
  LIMIT 5 OFFSET 1;
  ```
- Финальный экран: список изученного (`INSERT`, `UPDATE`, `DELETE`, `SELECT`, `AS`, `DISTINCT`, `ORDER BY`, `LIMIT`/`OFFSET`, `WHERE`, `BETWEEN`, `IN`, `LIKE`, `IS NULL`, строковые функции) + кнопка «На главную».

## Панель результата для SELECT

- Таблица результата крупно: заголовок тёмный, строки моноширинным шрифтом, до 12 строк без скролла, дальше скролл внутри.
- `NULL` показывай отдельным серым курсивом `NULL`, чтобы было видно разницу с пустой строкой.
- Под таблицей: «N rows · 3 ms».
- Для DML-команд: «✓ UPDATE 3» (число затронутых строк из PGlite `affectedRows`) — это важно для главы 3.

## Критерии готовности

- Урок 3-й недели работает как раньше.
- С главной страницы по клику на DML или DQL открывается урок 4-й недели.
- Все 10 глав проходятся решениями из `solution`, засчитываются и альтернативные правильные запросы.
- `ordered: true` действительно проверяет порядок, без него порядок не важен.
- Сброс главы (`R`) и переход на любую главу дают правильное состояние БД.
- `npm run build` проходит, деплой на Vercel без ручных настроек.

## Порядок работы

1. Роутинг и обновлённая стартовая страница.
2. Новый тип шага `query` со сравнением результатов и панелью «Your result / Expected».
3. Seed и главы 1–3 (DML), проверь подсчёт затронутых строк.
4. Главы 4–10 (DQL).
5. Прогон всех глав по `solution` (можно автотестом на Vitest с PGlite в Node).
6. Обнови шпаргалку `CHEATSHEET.md`: все команды 4-й недели по порядку, с пометками «Задача», «Сломай», «Авто», «Predict» и ответами, как для 3-й недели.

После каждого этапа кратко покажи, что сделано, и как запустить (`npm run dev`).
