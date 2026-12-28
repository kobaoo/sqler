# Шпаргалка: неделя 4, «First newsletter» (DML и DQL)

7 глав, 17 заданий и голосований, вызов на 4 минуты. Условие и подсказки открываются по `H`, решение вставляет `S`, запуск — `Ctrl+Enter`, дальше — `→`.

## 1 · 10:00 · Data types

**Задача.** Три колонки в `articles`:
```sql
ALTER TABLE articles
  ADD COLUMN published_at DATE,
  ADD COLUMN is_premium BOOLEAN DEFAULT false,
  ADD COLUMN price NUMERIC(6,2);
```
**Predict → упадёт (`2`), `22P02`.** Текст в INT не положить:
```sql
UPDATE articles SET views = 'a lot' WHERE id = 1;
```

## 2 · 10:10 · INSERT

**Авто.** Ерлан добавляет Тимура (id = 4):
```sql
INSERT INTO authors (full_name, email)
VALUES ('Timur B.', 'timur@news.kz')
RETURNING id, full_name;
```
**Задача.** Две статьи одной командой (заголовки любые). Спросите группу: почему `views` = 0? Сработал `DEFAULT`.
```sql
INSERT INTO articles (title, author_id, category_id) VALUES
  ('Football league table', 4, 1),
  ('New phones of the year', 4, 2)
RETURNING id, title, views;
```

## 3 · 10:15 · UPDATE и DELETE

**Авто.** Автор статьи о марафоне — Дана:
```sql
UPDATE articles
SET author_id = 3
WHERE title = 'Marathon road closures';
```
**Predict → все 10 (`2`).** Ерлан забыл `WHERE`:
```sql
UPDATE articles SET is_premium = true;
```
**Задача.** Премиум только у статьи 5. Обратите внимание на `UPDATE 9` в панели результата:
```sql
UPDATE articles SET is_premium = false
WHERE id <> 5;
```
**Задача.** Удалить рекламу:
```sql
DELETE FROM articles
WHERE title = 'Top 5 laptops for students';
```

## 4 · 10:25 · SELECT, AS, DISTINCT, ORDER BY, LIMIT

**Задача.** Имя `headline` проверяется:
```sql
SELECT title AS headline, views FROM articles;
```
**Predict → 4 строки (`1`).** Без `DISTINCT` было бы 9:
```sql
SELECT DISTINCT category_id FROM articles;
```
**Задача.** Порядок строк проверяется:
```sql
SELECT title, views FROM articles
ORDER BY views DESC
LIMIT 3;
```
На карточке-выводе: `OFFSET 3` для «Показать ещё», `FETCH FIRST 3 ROWS ONLY` — то же, что `LIMIT 3`.

## 5 · 10:35 · WHERE

**Задача.** 2 строки:
```sql
SELECT title, views FROM articles
WHERE category_id = 4 AND views > 300;
```
**Predict → 2 строки (`2`).** `AND` раньше `OR`; со скобками было бы 0:
```sql
SELECT title, views FROM articles
WHERE category_id = 1 OR category_id = 2 AND views > 200;
```
**Задача.** 2 строки:
```sql
SELECT title FROM articles
WHERE title LIKE 'How%';
```
**Задача.** 3 строки. Если написать `>` и `<`, пропадёт опера ровно с 500 просмотрами:
```sql
SELECT title, views FROM articles
WHERE views BETWEEN 100 AND 500
  AND category_id IN (3, 4);
```

## 6 · 10:48 · IS NULL и строковые функции

**Predict → 0 строк (`1`).** NULL ничему не равен:
```sql
SELECT title FROM articles WHERE content = NULL;
```
**Задача.** 3 строки:
```sql
SELECT title FROM articles
WHERE content IS NULL;
```
**Задача.** Имена колонок любые:
```sql
SELECT UPPER(title) AS headline, LENGTH(title) AS len FROM articles;
```

## 7 · 11:00 · Вызов

Таймер 4 минуты, студенты пишут у себя. По `→` таймер закрывается и открывается редактор.

**Задача.** 5 строк, порядок проверяется:
```sql
SELECT UPPER(title) AS headline, views
FROM articles
WHERE content IS NOT NULL AND NOT is_premium
ORDER BY views DESC
LIMIT 5 OFFSET 1;
```

## Если времени мало

Пропустите в главе 4 список `headline`, в главе 6 — `UPPER`/`LENGTH`: обе темы есть в финальном вызове или на карточках. Чтобы пройти задачу быстро, нажмите `→` три раза: предупреждение, автоматическое решение, следующий шаг.
