import { useCallback, useEffect, useRef, useState } from 'react';
import type { Chapter, Step, T, Who } from '../content/chapters';
import { ui } from '../content/ui';
import { isReadQuery } from '../db/compare';
import { check, introspect, reset, run, runQuery, type RunResult, type Schema } from '../db/pglite';

export type ChatMessage = {
  id: string;
  from: Who;
  text: T;
  time?: string;
  sql?: string;
  divider?: T;
  tone?: 'ok' | 'break';
};

export type Exercise = Extract<Step, { kind: 'task' | 'break' | 'query' }>;
const isExercise = (st: Step): st is Exercise => st.kind === 'task' || st.kind === 'break' || st.kind === 'query';

/** Для quiz: 'pass' — первый вариант, 'fail' — второй. */
export type PredictState = { choice?: 'pass' | 'fail'; result?: RunResult };

const key = (c: number, s: number) => `${c}:${s}`;
const DONE_WORDS = new Set(['done', 'next', 'далее', 'дальше', 'готово']);

export function useLessonEngine(chapters: Chapter[]) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [completedChapters, setCompletedChapters] = useState<Set<number>>(new Set());
  const [taskOpen, setTaskOpen] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
  /** Окно «Угадай» свёрнуто, чтобы посмотреть на таблицу, чат и схему. */
  const [guessFolded, setGuessFolded] = useState(false);
  const [code, setCode] = useState('');
  const [result, setResult] = useState<RunResult | null>(null);
  const [resultKey, setResultKey] = useState(0);
  const [schema, setSchema] = useState<Schema>({ tables: [], edges: [] });
  const [predict, setPredict] = useState<Record<string, PredictState>>({});
  const [events, setEvents] = useState<Record<string, ChatMessage[]>>({});
  const [notice, setNotice] = useState<T | null>(null);
  const [softFail, setSoftFail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  const executedChat = useRef(new Set<string>());
  const skipArmed = useRef<string | null>(null);
  const navLock = useRef(false);
  const onTaskDone = useRef<() => void>(() => {});
  // актуальное состояние для асинхронных обработчиков
  const doneRef = useRef(done);
  doneRef.current = done;

  const chapter = chapters[chapterIdx];
  const step: Step = chapter.steps[stepIdx];
  const stepKey = key(chapterIdx, stepIdx);

  const refreshSchema = useCallback(async () => {
    setSchema(await introspect());
  }, []);

  const showResult = (r: RunResult | null) => {
    setResult(r);
    setResultKey((k) => k + 1);
  };

  const pushEvent = (c: number, s: number, msg: Omit<ChatMessage, 'id'>) => {
    setEvents((ev) => {
      const k = key(c, s);
      const list = ev[k] ?? [];
      return { ...ev, [k]: [...list, { ...msg, id: `ev-${k}-${list.length}` }] };
    });
  };

  const markDone = (c: number, s: number) => {
    const st = chapters[c].steps[s];
    doneRef.current = { ...doneRef.current, [key(c, s)]: true };
    setDone((d) => ({ ...d, [key(c, s)]: true }));
    if (st.kind === 'task' || st.kind === 'query') {
      const d = st.doneText ?? st.title;
      pushEvent(c, s, { from: 'system', text: { en: `✅ ${d.en}`, ru: `✅ ${d.ru}` }, tone: 'ok' });
    }
    if (st.kind === 'break')
      pushEvent(c, s, {
        from: 'system',
        text: { en: `💥 Error ${st.expectCode} — exactly as planned!`, ru: `💥 Ошибка ${st.expectCode} — так и задумано!` },
        tone: 'break',
      });
    onTaskDone.current();
  };

  /** Вход на шаг: выполнить sql системного сообщения, подготовить редактор. */
  const enterStep = async (c: number, s: number) => {
    const st = chapters[c].steps[s];
    setStepIdx(s);
    setTaskOpen(false);
    setHintLevel(0);
    setGuessFolded(false);
    setNotice(null);
    setSoftFail(false);
    skipArmed.current = null;
    if (st.kind === 'chat' && st.sql && !executedChat.current.has(key(c, s))) {
      executedChat.current.add(key(c, s));
      setCode(st.sql);
      const r = await run(st.sql);
      showResult(r);
      if (r.ok) await refreshSchema();
    }
    if (isExercise(st) && !doneRef.current[key(c, s)]) {
      setCode('');
      showResult(null);
    }
  };

  const enterChapter = async (c: number) => {
    if (navLock.current) return;
    navLock.current = true;
    setBusy(true);
    try {
      await reset(chapters[c].setup);
      await refreshSchema();
      setChapterIdx(c);
      const prefix = `${c}:`;
      const strip = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith(prefix)));
      setDone((d) => strip(d));
      doneRef.current = strip(doneRef.current);
      setPredict((p) => strip(p));
      setEvents((e) => strip(e));
      for (const k of [...executedChat.current]) if (k.startsWith(prefix)) executedChat.current.delete(k);
      setCode('');
      showResult(null);
      await enterStep(c, 0);
    } finally {
      setBusy(false);
      navLock.current = false;
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await enterChapter(0);
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const execute = async (sql = code) => {
    if (!sql.trim() || busy) return;
    // «done» / «next» в редакторе — перейти к следующему шагу
    if (DONE_WORDS.has(sql.trim().replace(/;$/, '').trim().toLowerCase())) {
      setCode('');
      await next();
      return;
    }
    const c = chapterIdx;
    const s = stepIdx;
    const st = chapters[c].steps[s];
    if (st.kind === 'query' && !isReadQuery(sql)) {
      setNotice(ui.onlySelect);
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const r = st.kind === 'query' ? await runQuery(sql, st) : await run(sql);
      showResult(r);
      if (r.ok && st.kind !== 'query') await refreshSchema();
      const isDone = doneRef.current[key(c, s)];
      if (st.kind === 'query' && !isDone && r.ok && r.compare?.match) markDone(c, s);
      if (st.kind === 'task' && !isDone) {
        if (r.ok && (await check(st.check))) markDone(c, s);
        else setSoftFail(r.ok);
      }
      if (st.kind === 'break' && !isDone && !r.ok && r.code === st.expectCode) markDone(c, s);
      return r;
    } finally {
      setBusy(false);
    }
  };

  const next = async () => {
    if (busy || navLock.current) return;
    const st = step;
    const k = stepKey;
    if (isExercise(st) && !done[k]) {
      // 1-е нажатие — предупреждение
      if (skipArmed.current !== k && skipArmed.current !== `${k}:applied`) {
        skipArmed.current = k;
        setNotice(ui.notDone);
        return;
      }
      // 2-е нажатие — вводим и выполняем решение, остаёмся на шаге
      if (skipArmed.current === k) {
        skipArmed.current = `${k}:applied`;
        setCode(st.solution);
        await execute(st.solution);
        return;
      }
      // 3-е нажатие (решение уже применено, но не засчиталось) — просто идём дальше
    }
    if ((st.kind === 'predict' || st.kind === 'quiz') && !predict[k]?.result) {
      // вопрос свёрнут и без ответа — сначала возвращаемся к нему
      if (guessFolded) return setGuessFolded(false);
      setNotice(ui.chooseFirst);
      return;
    }
    if (stepIdx < chapter.steps.length - 1) {
      await enterStep(chapterIdx, stepIdx + 1);
    } else if (chapterIdx < chapters.length - 1) {
      setCompletedChapters((s) => new Set(s).add(chapterIdx));
      await enterChapter(chapterIdx + 1);
    }
  };

  const prev = async () => {
    if (busy || navLock.current || stepIdx === 0) return;
    await enterStep(chapterIdx, stepIdx - 1);
  };

  const goToChapter = async (c: number) => {
    setCompletedChapters((s) => {
      const n = new Set<number>();
      for (const x of s) if (x < c) n.add(x);
      for (let i = 0; i < c; i++) n.add(i);
      return n;
    });
    await enterChapter(c);
  };

  const resetChapter = () => enterChapter(chapterIdx);

  /** Сообщение из поля чата: done/next — следующий шаг, остальное — реплика «IT-отдела». */
  const say = async (text: string) => {
    const s = text.trim();
    if (!s) return;
    if (DONE_WORDS.has(s.replace(/[;.!]+$/, '').trim().toLowerCase())) {
      await next();
      return;
    }
    pushEvent(chapterIdx, stepIdx, { from: 'you', text: { en: s, ru: s } });
  };

  const openTask = () => setTaskOpen(true);

  /** Скрытое открывается по очереди: сначала условие задачи, затем подсказки. */
  const nextHint = () => {
    if (!isExercise(step)) return;
    if (!taskOpen) return openTask();
    setHintLevel((h) => Math.min(h + 1, step.hint.length + 1));
  };

  const toggleGuess = () => {
    if (step.kind !== 'predict' && step.kind !== 'quiz') return;
    setNotice(null);
    setGuessFolded((f) => !f);
  };

  const insertSolution = () => {
    if (isExercise(step)) setCode(step.solution);
  };

  const choosePredict = async (choice: 'pass' | 'fail') => {
    if ((step.kind !== 'predict' && step.kind !== 'quiz') || predict[stepKey]?.choice || busy) return;
    if (guessFolded) return setGuessFolded(false);
    const k = stepKey;
    const sql = step.sql;
    setPredict((p) => ({ ...p, [k]: { choice } }));
    setNotice(null);
    setBusy(true);
    const r = await run(sql);
    // небольшая пауза для драматургии
    await new Promise((res) => setTimeout(res, 700));
    if (r.ok) await refreshSchema();
    setPredict((p) => ({ ...p, [k]: { choice, result: r } }));
    setCode(sql);
    showResult(r);
    setBusy(false);
  };

  // сообщения чата: все прошлые главы целиком + текущая до текущего шага
  const messages: ChatMessage[] = [];
  for (let c = 0; c <= chapterIdx; c++) {
    const ch = chapters[c];
    messages.push({
      id: `div-${c}`,
      from: 'system',
      text: { en: '', ru: '' },
      divider: { en: `Chapter ${ch.id} · ${ch.time} · ${ch.title.en}`, ru: `Глава ${ch.id} · ${ch.time} · ${ch.title.ru}` },
    });
    const last = c < chapterIdx ? ch.steps.length - 1 : stepIdx;
    for (let s = 0; s <= last; s++) {
      const st = ch.steps[s];
      if (st.kind === 'chat') messages.push({ id: `m-${c}-${s}`, from: st.from, text: st.text, time: st.time ?? ch.time, sql: st.sql });
      for (const e of events[key(c, s)] ?? []) messages.push(e);
    }
  }

  // текущая задача для карточки над редактором: последний task/break до текущего шага
  let activeTask: { idx: number; step: Exercise } | null = null;
  for (let s = stepIdx; s >= 0; s--) {
    const st = chapter.steps[s];
    if (isExercise(st)) {
      activeTask = { idx: s, step: st };
      break;
    }
    if (st.kind === 'takeaway' || st.kind === 'predict' || st.kind === 'quiz') break;
  }

  return {
    ready,
    busy,
    chapters,
    chapterIdx,
    chapter,
    stepIdx,
    step,
    stepKey,
    done,
    completedChapters,
    taskOpen,
    openTask,
    hintLevel,
    guessFolded,
    toggleGuess,
    code,
    setCode,
    result,
    resultKey,
    schema,
    predict: predict[stepKey],
    messages,
    activeTask,
    activeTaskDone: activeTask ? !!done[key(chapterIdx, activeTask.idx)] : false,
    notice,
    setNotice,
    softFail,
    onTaskDone,
    execute,
    next,
    prev,
    goToChapter,
    resetChapter,
    nextHint,
    insertSolution,
    choosePredict,
    say,
  };
}

export type Engine = ReturnType<typeof useLessonEngine>;
