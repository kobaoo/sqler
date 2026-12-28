import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import type { Step } from '../content/chapters';
import { ui } from '../content/ui';
import type { Schema } from '../db/pglite';
import { useLang } from '../i18n';
import { NextButton } from './PredictOverlay';
import SchemaGraph, { SchemaLegend } from './SchemaGraph';

const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.3 },
};

export function Confetti() {
  const reduce = useReducedMotion();
  const pieces = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        delay: Math.random() * 0.8,
        dur: 2.2 + Math.random() * 1.8,
        rot: Math.random() * 720 - 360,
        color: ['#5B3DF5', '#FFD84D', '#0C9466', '#F0643C', '#2459D8', '#0EA5A4'][i % 6],
        w: 8 + Math.random() * 8,
      })),
    [],
  );
  if (reduce) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          className="absolute top-0 rounded-sm"
          style={{ left: `${p.x}%`, width: p.w, height: p.w * 0.45, background: p.color }}
          initial={{ y: -40, rotate: 0, opacity: 1 }}
          animate={{ y: '110vh', rotate: p.rot, opacity: [1, 1, 0.8] }}
          transition={{ delay: p.delay, duration: p.dur, ease: 'easeIn' }}
        />
      ))}
    </div>
  );
}

export function LaunchOverlay({ step, onNext }: { step: Extract<Step, { kind: 'launch' }>; onNext: () => void }) {
  const { t } = useLang();
  return (
    <motion.div {...fade} className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-page/95 backdrop-blur">
      <Confetti />
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 180, damping: 14 }}
        className="flex items-center gap-4 rounded-full border-2 border-ok bg-ok/10 px-10 py-4 font-display text-3xl font-bold text-ok"
      >
        <span className="relative flex h-5 w-5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-75" />
          <span className="relative inline-flex h-5 w-5 rounded-full bg-ok" />
        </span>
        ONLINE
      </motion.div>
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.25 }}
        className="mt-8 font-display text-[7rem] font-bold leading-none"
      >
        <span className="marker">{t(step.title)}</span>
      </motion.div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-6 text-3xl text-muted">
        {t(step.text)}
      </motion.div>
      <div className="absolute bottom-10">
        <NextButton onClick={onNext} />
      </div>
    </motion.div>
  );
}

export function ChallengeOverlay({ step, onNext }: { step: Extract<Step, { kind: 'challenge' }>; onNext: () => void }) {
  const { t } = useLang();
  const [left, setLeft] = useState(step.minutes * 60);
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const pct = left / (step.minutes * 60);
  return (
    <motion.div {...fade} className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl bg-panel p-8 text-center">
      <div className="text-base font-semibold uppercase tracking-[0.3em] text-accent">🏁 {t(step.title)}</div>
      <div className={`mt-4 font-mono text-[6.5rem] font-bold leading-none ${left === 0 ? 'text-err' : ''}`}>
        {mm}:{ss}
      </div>
      <div className="mt-5 h-2.5 w-3/4 overflow-hidden rounded-full bg-line">
        <motion.div className="h-full bg-accent" animate={{ width: `${pct * 100}%` }} transition={{ duration: 1, ease: 'linear' }} />
      </div>
      <div className="mt-8 font-display text-4xl font-bold">{t(ui.writeYourself)}</div>
      <div className="mt-4 max-w-[34rem] text-xl leading-snug text-muted">{t(step.text)}</div>
      <div className="mt-8 flex items-center gap-4">
        <NextButton onClick={onNext} small />
        <span className="text-base text-muted">{t(ui.openEditor)}</span>
      </div>
    </motion.div>
  );
}

export function FinaleScreen({ step, schema, onHome }: { step: Extract<Step, { kind: 'finale' }>; schema: Schema; onHome: () => void }) {
  const { t } = useLang();
  return (
    <motion.div {...fade} className="fixed inset-0 z-40 flex bg-page">
      <Confetti />
      <div className="scroll-y flex w-[40%] flex-col justify-center p-10 2xl:p-14">
        <div className="text-base font-semibold uppercase tracking-[0.3em] text-ok">{t(step.kicker ?? ui.siteLive)}</div>
        <div className="mt-3 font-display text-5xl font-bold leading-tight 2xl:text-6xl">
          <span className="marker">{t(step.title)}</span>
        </div>
        <div className="mt-6 text-xl text-muted">{t(ui.learned)}</div>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {step.commands.map((c, i) => (
            <motion.span
              key={c}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.07 }}
              className="rounded-xl border border-accent/30 bg-white px-3.5 py-1.5 font-mono text-xl font-semibold text-accent 2xl:text-2xl"
            >
              {c}
            </motion.span>
          ))}
        </div>
        <div className="mt-6 text-xl text-muted 2xl:mt-10">{t(step.next ?? ui.nextWeek)}</div>
        <button
          onClick={onHome}
          className="mt-6 w-fit cursor-pointer rounded-2xl bg-accent px-8 py-3.5 font-display text-2xl font-bold text-onaccent transition-transform hover:scale-105 2xl:mt-10"
        >
          {t(ui.toHome)}
        </button>
      </div>
      <div className="flex flex-1 flex-col p-8 pl-0">
        <div className="paper flex-1 rounded-3xl border border-line bg-panel">
          <SchemaGraph schema={schema} padding={0.1} maxZoom={1.6} />
        </div>
        <div className="mt-3 flex justify-end">
          <SchemaLegend />
        </div>
      </div>
    </motion.div>
  );
}
