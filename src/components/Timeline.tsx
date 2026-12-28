import { motion } from 'framer-motion';
import type { Lesson } from '../content/lessons';
import { ui } from '../content/ui';
import { LangToggle, useLang } from '../i18n';

type Props = {
  lesson: Lesson;
  current: number;
  completed: Set<number>;
  onJump: (i: number) => void;
  onHome: () => void;
};

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export default function Timeline({ lesson, current, completed, onJump, onHome }: Props) {
  const { t } = useLang();
  const { chapters } = lesson;
  const left = Math.max(0, toMin(lesson.end) - toMin(chapters[current].time));
  return (
    <div className="flex items-center gap-4 border-b border-line bg-panel/90 px-5 py-2.5">
      <button onClick={onHome} className="shrink-0 cursor-pointer whitespace-nowrap font-display text-xl font-bold" title={t(ui.home)}>
        <span className="text-accent">{lesson.code}</span> <span className={lesson.week === 4 ? 'hidden 2xl:inline' : ''}>· {t(lesson.title)}</span>
      </button>

      <div className="flex min-w-0 flex-1 items-center">
        <div className="shrink-0 font-mono text-sm text-muted">{lesson.start}</div>
        <div className="mx-2 flex min-w-0 flex-1 items-center gap-1.5">
          {chapters.map((c, i) => {
            const isCur = i === current;
            const isDone = completed.has(i) && !isCur;
            return (
              <button
                key={c.id}
                onClick={() => onJump(i)}
                title={`${t(ui.chapter)} ${c.id}: ${t(c.title)} · ${c.topic}`}
                className={`relative min-w-0 cursor-pointer rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                  isCur ? 'flex-[2.2] bg-accent text-onaccent' : isDone ? 'flex-1 bg-ok/12 text-ok' : 'flex-1 bg-panel2 text-muted hover:bg-line'
                }`}
              >
                {isCur && <motion.div layoutId="tl-cur" className="absolute inset-0 rounded-lg ring-2 ring-accent/40 ring-offset-2 ring-offset-panel" />}
                <div className="flex items-center gap-1.5 font-mono text-sm font-semibold">
                  {isDone ? '✓' : c.id} <span className="opacity-80">{c.time}</span>
                </div>
                <div className={`truncate text-sm ${isCur ? 'font-semibold' : ''}`}>{isCur ? `${t(c.title)} · ${c.topic}` : c.topic}</div>
              </button>
            );
          })}
        </div>
        <div className="shrink-0 text-right font-mono text-sm text-muted">
          {lesson.end}
          <div className="font-sans text-xs">{t(lesson.endLabel)}</div>
        </div>
      </div>

      <div className={`shrink-0 rounded-xl px-4 py-2 text-center ${left === 0 ? 'bg-ok/12 text-ok' : 'bg-err/10 text-err'}`}>
        <div className="text-xs uppercase tracking-wider opacity-80">{left === 0 ? t(ui.status) : t(lesson.countdown)}</div>
        <div className="font-display text-2xl font-bold leading-none">{left === 0 ? t(lesson.finished) : `${left} ${t(ui.min)}`}</div>
      </div>
      <LangToggle />
    </div>
  );
}
