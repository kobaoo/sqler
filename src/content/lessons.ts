import { chapters, type Chapter, type T } from './chapters';
import { chapters4 } from './week4';

export type Week = 3 | 4;
export type Lesson = {
  week: Week;
  chapters: Chapter[];
  code: string;
  title: T;
  start: string;
  end: string;
  /** Подпись под временем финиша, счётчик и статус после финиша. */
  endLabel: T;
  countdown: T;
  finished: T;
  zoomSub: T;
};

export const lessons: Record<Week, Lesson> = {
  3: {
    week: 3,
    chapters,
    code: 'DDL',
    title: { en: 'Newsroom launch', ru: 'Запуск редакции' },
    start: '09:00',
    end: '10:00',
    endLabel: { en: 'launch', ru: 'запуск' },
    countdown: { en: 'Until launch', ru: 'До запуска' },
    finished: { en: 'On air', ru: 'В эфире' },
    zoomSub: { en: 'Newsroom launch · 09:00', ru: 'Запуск редакции · 09:00' },
  },
  4: {
    week: 4,
    chapters: chapters4,
    code: 'DML · DQL',
    title: { en: 'First newsletter', ru: 'Первая рассылка' },
    start: '10:00',
    end: '11:00',
    endLabel: { en: 'newsletter', ru: 'рассылка' },
    countdown: { en: 'Until newsletter', ru: 'До рассылки' },
    finished: { en: 'Sending', ru: 'Отправка' },
    zoomSub: { en: 'First newsletter · 10:00', ru: 'Первая рассылка · 10:00' },
  },
};

export const weekFromPath = (path: string): Week | null => {
  const m = /^\/week\/([34])\/?$/.exec(path);
  return m ? (Number(m[1]) as Week) : null;
};
