// Interface strings (EN + RU). Lecture content lives in chapters.ts.
import type { T } from './chapters';

export const ui = {
  // landing
  course: { en: 'Database Management Systems · Weeks 3–4', ru: 'Database Management Systems · Недели 3–4' },
  openLesson: { en: 'Open lesson', ru: 'Открыть урок' },
  inNewsroom: { en: 'in the newsroom it’s…', ru: 'в редакции это…' },
  landingHint: { en: 'DML and DQL are today’s topic · click DCL or TCL to see the analogy', ru: 'DML и DQL — тема сегодняшней лекции · нажмите на DCL или TCL, чтобы увидеть аналогию' },

  // timeline
  home: { en: 'Home', ru: 'На главную' },
  status: { en: 'Status', ru: 'Статус' },
  min: { en: 'min', ru: 'мин' },
  chapter: { en: 'Chapter', ru: 'Глава' },

  // chat
  channel: { en: '# newsroom', ru: '# редакция' },
  members: { en: 'Aigerim, Erlan and the IT team (you)', ru: 'Айгерим, Ерлан и IT-отдел (вы)' },
  typing: { en: 'typing', ru: 'печатает' },
  chatInput: { en: 'Type done + Enter to continue…', ru: 'Напишите done + Enter — дальше…' },
  send: { en: 'Send', ru: 'Отправить' },

  // editor
  run: { en: 'Run', ru: 'Выполнить' },
  next: { en: 'Next', ru: 'Дальше' },
  back: { en: 'Back', ru: 'Назад' },
  loading: { en: '(loading…)', ru: '(загрузка…)' },
  placeholder: { en: '-- write SQL here · Ctrl+Enter to run · type done to continue', ru: '-- пишите SQL здесь · Ctrl+Enter — выполнить · done — дальше' },
  step: { en: 'Step', ru: 'Шаг' },
  readingChat: { en: 'Read the newsroom chat…', ru: 'Читаем чат редакции…' },
  challengeForAll: { en: 'A challenge for the whole group', ru: 'Вызов для всей группы' },
  lookAtScreen: { en: 'Look at the screen', ru: 'Смотрим на экран' },
  orTypeDone: { en: 'or type done + Ctrl+Enter', ru: 'или done + Ctrl+Enter' },
  task: { en: 'task', ru: 'задача' },
  breakIt: { en: '💥 break it', ru: '💥 сломай' },
  done: { en: '✓ done', ru: '✓ готово' },
  softFail: { en: 'The query worked, but the task isn’t done yet — check the requirements.', ru: 'Запрос прошёл, но задача пока не выполнена — проверьте условие.' },
  brokeRight: { en: 'Broken just right — PostgreSQL returned', ru: 'Сломали правильно — PostgreSQL вернул' },
  hint: { en: 'Hint', ru: 'Подсказка' },
  showTask: { en: 'Click to open the task', ru: 'Нажмите, чтобы открыть задачу' },
  showSolution: { en: 'Show the solution', ru: 'Показать решение' },

  // result
  running: { en: 'Running…', ru: 'Выполняется…' },
  resultHere: { en: 'The result will appear here ·', ru: 'Результат появится здесь ·' },
  success: { en: 'Success', ru: 'Успешно' },
  rows: { en: 'rows', ru: 'строк' },
  yourResult: { en: 'Your result', ru: 'Ваш результат' },
  expected: { en: 'Expected', ru: 'Ожидается' },
  matches: { en: 'Matches!', ru: 'Совпало!' },
  notYet: { en: 'Not yet', ru: 'Пока не то' },
  whyColumns: { en: 'different number of columns', ru: 'другое число колонок' },
  whyNames: { en: 'the data is right, check the column names', ru: 'данные верные, проверьте имена колонок' },
  whyRows: { en: 'the rows are different', ru: 'строки отличаются' },
  whyOrder: { en: 'the rows are right, the order is not', ru: 'строки верные, порядок — нет' },
  onlySelect: { en: 'This task only reads data: start with SELECT.', ru: 'Здесь мы только читаем данные: начните с SELECT.' },
  empty: { en: '(empty)', ru: '(пусто)' },

  // schema
  schema: { en: 'ER diagram', ru: 'ER-схема' },
  emptyDb: { en: 'The database is empty', ru: 'База пустая' },
  tablesAppear: { en: 'Tables will appear here', ru: 'Таблицы появятся здесь' },
  noColumns: { en: 'no columns', ru: 'нет колонок' },

  // predict
  guess: { en: '🤔 Guess what happens', ru: '🤔 Угадай, что будет' },
  foldGuess: { en: 'Hide', ru: 'Свернуть' },
  unfoldGuess: { en: 'Back to the question', ru: 'Вернуться к вопросу' },
  pass: { en: '✓ Pass', ru: '✓ Пройдёт' },
  fail: { en: '✗ Fail', ru: '✗ Упадёт' },
  thatsIt: { en: 'that’s what happened', ru: 'так и вышло' },
  thinking: { en: 'PostgreSQL is thinking…', ru: 'PostgreSQL думает…' },
  guessed: { en: '🎉 The group got it!', ru: '🎉 Группа угадала!' },
  missed: { en: '😮 Missed it — happens!', ru: '😮 Не угадали — бывает!' },
  nextArrow: { en: '→ next', ru: '→ дальше' },

  // takeaway / overlays
  takeaway: { en: '💡 Takeaway', ru: '💡 Вывод' },
  writeYourself: { en: 'Write it yourselves! ✍️', ru: 'Пишите у себя! ✍️' },
  openEditor: { en: '→ open the editor', ru: '→ открыть редактор' },
  siteLive: { en: '● 10:00 · site is live', ru: '● 10:00 · сайт в эфире' },
  learned: { en: 'Today you learned:', ru: 'Сегодня вы изучили:' },
  nextWeek: { en: 'Week 4: DML and DQL — filling the database and searching it 📂', ru: 'Неделя 4: DML и DQL — наполняем базу и ищем в ней 📂' },
  toHome: { en: '← Home', ru: '← На главную' },

  // presenter
  hintKey: { en: 'Hint', ru: 'Подсказка' },
  solution: { en: 'Solution', ru: 'Решение' },
  reset: { en: 'Reset chapter', ru: 'Сброс главы' },
  screen: { en: 'Fullscreen', ru: 'Экран' },
  hidePanel: { en: 'Hide panel', ru: 'Скрыть панель' },
  presenterPanel: { en: 'Presenter panel', ru: 'Панель преподавателя' },

  // engine notices / events
  notDone: {
    en: 'The task isn’t done yet. H — hint, S — solution. Press Next again to enter and run the solution.',
    ru: 'Задача ещё не выполнена. H — подсказка, S — решение. Ещё раз Next — ввести и выполнить решение.',
  },
  chooseFirst: { en: 'Pick the group’s answer first: “Pass” (1) or “Fail” (2).', ru: 'Сначала выберите вариант группы: «Пройдёт» (1) или «Упадёт» (2).' },
} satisfies Record<string, T>;
