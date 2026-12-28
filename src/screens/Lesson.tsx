import type { ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef } from 'react';
import Chat from '../components/Chat';
import { ChallengeOverlay, FinaleScreen, LaunchOverlay } from '../components/Overlays';
import PredictOverlay, { NextButton } from '../components/PredictOverlay';
import PresenterBar from '../components/PresenterBar';
import ResultPanel from '../components/ResultPanel';
import SchemaGraph, { SchemaLegend } from '../components/SchemaGraph';
import SqlEditor from '../components/SqlEditor';
import TakeawayCard from '../components/TakeawayCard';
import Timeline from '../components/Timeline';
import type { Lesson as LessonData } from '../content/lessons';
import { ui } from '../content/ui';
import { useLessonEngine, type Engine } from '../hooks/useLessonEngine';
import { useLang } from '../i18n';

export default function Lesson({ lesson, onExit }: { lesson: LessonData; onExit: () => void }) {
  const { t } = useLang();
  const e = useLessonEngine(lesson.chapters);
  const editorRef = useRef<ReactCodeMirrorRef>(null);
  const api = useRef<Engine>(e);
  api.current = e;

  const blurEditor = () => editorRef.current?.view?.contentDOM.blur();
  e.onTaskDone.current = blurEditor;

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  };

  // presenter keys
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const a = api.current;
      const fromChat = !!(ev.target as HTMLElement | null)?.closest?.('[data-chat-input]');
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter' && !fromChat) {
        ev.preventDefault();
        ev.stopPropagation();
        void a.execute();
        return;
      }
      // presentation clickers send PageDown/PageUp — they always work
      if (ev.key === 'PageDown') return ev.preventDefault(), void a.next();
      if (ev.key === 'PageUp') return ev.preventDefault(), void a.prev();

      const target = ev.target as HTMLElement | null;
      const inEditor = !!target?.closest('.cm-editor, input, textarea');
      if (inEditor) {
        if (ev.key === 'Escape') blurEditor();
        return;
      }
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;

      switch (ev.key) {
        case 'ArrowRight':
        case ' ':
          ev.preventDefault();
          void a.next();
          break;
        case 'ArrowLeft':
          ev.preventDefault();
          void a.prev();
          break;
        case 'h':
        case 'H':
        case 'р':
        case 'Р':
          a.nextHint();
          break;
        case 's':
        case 'S':
        case 'ы':
        case 'Ы':
          a.insertSolution();
          break;
        case 'r':
        case 'R':
        case 'к':
        case 'К':
          void a.resetChapter();
          break;
        case 'f':
        case 'F':
        case 'а':
        case 'А':
          toggleFullscreen();
          break;
        case 'q':
        case 'Q':
        case 'й':
        case 'Й':
          a.toggleGuess();
          break;
        case 'Escape':
          if (!a.guessFolded) a.toggleGuess();
          break;
        case '1':
          void a.choosePredict('pass');
          break;
        case '2':
          void a.choosePredict('fail');
          break;
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  // overlays take focus from the editor so the arrow keys work
  const guess = (e.step.kind === 'predict' || e.step.kind === 'quiz') && !e.guessFolded;
  const overlay = guess || e.step.kind === 'takeaway' || e.step.kind === 'launch' || e.step.kind === 'finale';
  useEffect(() => {
    if (overlay) blurEditor();
  }, [overlay, e.stepKey]);

  const tables = useMemo(
    () => Object.fromEntries(e.schema.tables.map((tb) => [tb.name, tb.columns.map((c) => c.name)])),
    [e.schema],
  );

  const next = () => void e.next();

  return (
    <motion.div className="flex h-full flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <Timeline
        lesson={lesson}
        current={e.chapterIdx}
        completed={e.completedChapters}
        onJump={(i) => void e.goToChapter(i)}
        onHome={onExit}
      />

      <div className="grid min-h-0 flex-1 grid-cols-[30fr_40fr_30fr] gap-3 p-3">
        {/* chat */}
        <section className="paper min-h-0 overflow-hidden rounded-2xl border border-line bg-panel">
          <Chat messages={e.messages} onSend={(text) => void e.say(text)} />
        </section>

        {/* editor */}
        <section className="relative flex min-h-0 flex-col gap-3">
          <TaskCard e={e} />

          <div className="paper relative flex min-h-[9rem] flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-white">
            <div className="flex items-center gap-2 border-b border-line bg-panel px-4 py-2 text-sm text-muted">
              <span className="mr-auto font-mono">query.sql · PostgreSQL {e.ready ? '' : t(ui.loading)}</span>
              <button
                onClick={() => void e.execute()}
                disabled={e.busy || !e.code.trim()}
                className="cursor-pointer rounded-lg border-2 border-text bg-white px-4 py-1 font-semibold text-text transition-opacity disabled:cursor-default disabled:opacity-35"
              >
                ▶ {t(ui.run)} <span className="font-mono text-xs opacity-60">Ctrl+Enter</span>
              </button>
              <NextButton onClick={next} small />
            </div>
            <div className="min-h-0 flex-1">
              <SqlEditor ref={editorRef} value={e.code} onChange={e.setCode} tables={tables} placeholder={t(ui.placeholder)} />
            </div>
            <AnimatePresence>
              {e.step.kind === 'challenge' && <ChallengeOverlay key={e.stepKey} step={e.step} onNext={next} />}
            </AnimatePresence>
          </div>

          <div className={`flex ${e.step.kind === 'query' ? 'max-h-[50%]' : 'max-h-[40%]'} min-h-0 flex-col`}>
            <ResultPanel result={e.result} resultKey={e.resultKey} busy={e.busy} />
          </div>
        </section>

        {/* schema */}
        <section className="paper flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-panel">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
            <div className="whitespace-nowrap font-display text-lg font-bold">{t(ui.schema)}</div>
            <SchemaLegend />
          </div>
          <div className="min-h-0 flex-1">
            <SchemaGraph schema={e.schema} />
          </div>
        </section>
      </div>

      <AnimatePresence>
        {e.notice && (
          <motion.div
            key={e.notice.en}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-28 left-1/2 z-30 max-w-[48rem] -translate-x-1/2 cursor-pointer rounded-xl border-2 border-text bg-marker px-6 py-3 text-center text-lg font-medium shadow-2xl"
            onClick={() => e.setNotice(null)}
          >
            {t(e.notice)}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(e.step.kind === 'predict' || e.step.kind === 'quiz') && !e.guessFolded && (
          <PredictOverlay key={e.stepKey} step={e.step} state={e.predict} onChoose={(c) => void e.choosePredict(c)} onNext={next} onFold={e.toggleGuess} />
        )}
        {e.step.kind === 'takeaway' && <TakeawayCard key={e.stepKey} step={e.step} onNext={next} />}
        {e.step.kind === 'launch' && <LaunchOverlay key={e.stepKey} step={e.step} onNext={next} />}
        {e.step.kind === 'finale' && <FinaleScreen key={e.stepKey} step={e.step} schema={e.schema} onHome={onExit} />}
      </AnimatePresence>

      <PresenterBar
        actions={[
          { key: '←', label: t(ui.back), onClick: () => void e.prev() },
          { key: '→', label: t(ui.next), onClick: next },
          { key: 'H', label: t(ui.hintKey), onClick: e.nextHint },
          { key: 'S', label: t(ui.solution), onClick: e.insertSolution },
          { key: 'R', label: t(ui.reset), onClick: () => void e.resetChapter() },
          { key: 'F', label: t(ui.screen), onClick: toggleFullscreen },
        ]}
      />
    </motion.div>
  );
}

function TaskCard({ e }: { e: Engine }) {
  const { t } = useLang();
  const task = e.activeTask;
  const isCurrent = task && task.idx === e.stepIdx;

  // the question is folded: its short version stays here
  if ((e.step.kind === 'predict' || e.step.kind === 'quiz') && e.guessFolded) {
    return (
      <button
        onClick={e.toggleGuess}
        className="paper flex w-full shrink-0 cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-accent bg-white px-5 py-3 text-left transition-colors hover:bg-panel2"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold leading-snug">🤔 {t(e.step.question)}</span>
          <span className="mt-1 block whitespace-pre-wrap font-mono text-base text-blue">{e.step.sql}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-base font-semibold text-accent">
          {t(ui.unfoldGuess)} <kbd className="rounded bg-text px-1.5 font-mono text-sm text-white">Q</kbd>
        </span>
      </button>
    );
  }

  if (!task) {
    const label = e.step.kind === 'chat' ? ui.readingChat : e.step.kind === 'challenge' ? ui.challengeForAll : ui.lookAtScreen;
    const [before, after] = t(ui.orTypeDone).split('done');
    return (
      <div className="paper flex shrink-0 items-center gap-4 rounded-2xl border border-line bg-panel px-5 py-3">
        <motion.span
          key={e.stepKey}
          initial={{ scale: 1.25, backgroundColor: 'rgba(255,216,77,1)' }}
          animate={{ scale: 1, backgroundColor: 'rgba(255,216,77,0.45)' }}
          transition={{ duration: 0.4 }}
          className="shrink-0 rounded-lg px-2.5 py-1 font-mono text-base font-semibold"
        >
          {t(ui.step)} {e.stepIdx + 1}/{e.chapter.steps.length}
        </motion.span>
        <span className="mr-auto text-lg text-muted">{t(label)}</span>
        <span className="hidden text-sm text-muted xl:inline">
          {before}
          <code className="rounded bg-code px-1.5 py-0.5 font-mono text-accent">done</code>
          {after}
        </span>
        <NextButton onClick={() => void e.next()} />
      </div>
    );
  }

  const s = task.step;
  const isBreak = s.kind === 'break';
  const done = e.activeTaskDone;
  const hints = isCurrent ? e.hintLevel : 0;
  // keep focus in the editor when the presenter clicks a reveal button
  const keepFocus = (ev: { preventDefault: () => void }) => ev.preventDefault();

  // the task text stays hidden until the presenter opens it
  if (isCurrent && !done && !e.taskOpen) {
    return (
      <button
        onMouseDown={keepFocus}
        onClick={e.openTask}
        className={`paper flex w-full shrink-0 cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed bg-white px-5 py-4 text-left transition-colors hover:bg-panel2 ${
          isBreak ? 'border-err' : 'border-accent'
        }`}
      >
        <span className={`shrink-0 rounded-md px-2 py-0.5 text-sm font-bold uppercase tracking-wider text-white ${isBreak ? 'bg-err' : 'bg-accent'}`}>
          {isBreak ? t(ui.breakIt) : t(ui.task)}
        </span>
        <span className="mr-auto text-xl font-semibold">{t(ui.showTask)}</span>
        <kbd className="rounded bg-text px-1.5 font-mono text-sm text-white">H</kbd>
      </button>
    );
  }

  return (
    <motion.div
      key={`${e.chapterIdx}-${task.idx}`}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`paper scroll-y max-h-[45%] shrink-0 rounded-2xl border-2 px-5 py-4 transition-colors ${
        done ? 'border-ok bg-ok/8' : isBreak ? 'border-err bg-white' : 'border-accent bg-white'
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 shrink-0 rounded-md px-2 py-0.5 text-sm font-bold uppercase tracking-wider text-white ${
            done ? 'bg-ok' : isBreak ? 'bg-err' : 'bg-accent'
          }`}
        >
          {done ? t(ui.done) : isBreak ? t(ui.breakIt) : t(ui.task)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-display text-2xl font-bold leading-tight">{t(s.title)}</div>
          {s.text && <div className="mt-1 text-lg leading-snug text-muted">{t(s.text)}</div>}
        </div>
        {done && isCurrent && <NextButton onClick={() => void e.next()} small />}
      </div>

      {!done && isCurrent && e.softFail && <div className="mt-2 text-base font-medium text-err">{t(ui.softFail)}</div>}
      {done && isBreak && (
        <div className="mt-2 text-lg font-semibold text-ok">
          {t(ui.brokeRight)} {s.expectCode} 👏
        </div>
      )}

      {!done && hints > 0 && (
        <div className="mt-3 space-y-1.5">
          {s.hint.slice(0, hints).map((h, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex gap-2 text-lg">
              <span className="font-mono font-bold text-accent">{i + 1}.</span>
              <span className="font-mono">{t(h)}</span>
            </motion.div>
          ))}
          {hints > s.hint.length && (
            <motion.pre
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-2 whitespace-pre-wrap rounded-lg bg-code px-4 py-2 font-mono text-lg text-blue"
            >
              {s.solution}
            </motion.pre>
          )}
        </div>
      )}
      {!done && isCurrent && hints <= s.hint.length && (
        <button
          onMouseDown={keepFocus}
          onClick={e.nextHint}
          className="mt-3 flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-panel px-3 py-1.5 text-lg font-semibold text-accent transition-colors hover:bg-panel2"
        >
          💡 {hints < s.hint.length ? `${t(ui.hint)} ${hints + 1}/${s.hint.length}` : t(ui.showSolution)}
          <kbd className="rounded bg-text px-1.5 font-mono text-sm text-white">H</kbd>
        </button>
      )}
    </motion.div>
  );
}
