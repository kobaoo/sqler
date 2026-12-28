import { motion } from 'framer-motion';
import { useState } from 'react';
import { sqlTypes } from '../content/chapters';
import type { Week } from '../content/lessons';
import { ui } from '../content/ui';
import { LangToggle, useLang } from '../i18n';

type SqlType = (typeof sqlTypes)[number];

/** Типы из одного урока (DML и DQL) — одна широкая карточка. */
const cards = sqlTypes.reduce<SqlType[][]>((acc, s) => {
  const last = acc[acc.length - 1];
  if (s.week && last?.[0].week === s.week) last.push(s);
  else acc.push([s]);
  return acc;
}, []);

/** zoomCode — карточка, которая сейчас раскрывается на весь экран. */
type Props = { zoomCode: string | null; onStart: (code: string, week: Week) => void };

export default function Landing({ zoomCode, onStart }: Props) {
  const zooming = zoomCode !== null;
  const { t } = useLang();
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden px-10">
      <motion.div className="absolute right-6 top-5" animate={{ opacity: zooming ? 0 : 1 }}>
        <LangToggle />
      </motion.div>

      {/* background glow */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[60rem] w-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(91,61,245,0.10) 0%, rgba(245,239,228,0) 60%)' }}
        animate={zooming ? { scale: 0.2, opacity: 0 } : { scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
      />

      <motion.div
        className="relative mb-4 text-xl uppercase tracking-[0.3em] text-muted"
        initial={{ opacity: 0, y: -10 }}
        animate={zooming ? { opacity: 0, scale: 0.8 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {t(ui.course)}
      </motion.div>

      <motion.h1
        className="relative font-display text-[clamp(4.5rem,9vw,9rem)] font-bold leading-none tracking-tight"
        initial={{ opacity: 0, scale: 0.92 }}
        animate={zooming ? { opacity: 0, scale: 0.7 } : { opacity: 1, scale: 1 }}
        transition={{ duration: 0.45 }}
      >
        SQL <span className="marker text-accent">TYPES</span>
      </motion.h1>

      <div className="relative mt-14 grid w-full max-w-[110rem] grid-cols-5 gap-5">
        {cards.map((group, i) => {
          const s = group[0];
          const week = s.week;
          const code = group.map((g) => g.code).join(' · ');
          const span = group.length > 1 ? 'col-span-2' : '';
          if (code === zoomCode) return <div key={code} className={span} />; // the card "flew" into the overlay
          const isFlipped = !!flipped[s.code];
          return (
            <motion.div
              key={code}
              className={`relative h-[22.5rem] ${span}`}
              style={{ perspective: 1200 }}
              initial={{ opacity: 0, y: 40 }}
              animate={zooming ? { opacity: 0, scale: 0.6, y: 30 } : { opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: zooming ? 0 : 0.15 + i * 0.09, duration: 0.35 }}
            >
              {week ? (
                <motion.button
                  layoutId={`${code}-card`}
                  onClick={() => onStart(code, week)}
                  whileHover={{ y: -8 }}
                  className={`flex h-full w-full cursor-pointer flex-col rounded-2xl bg-white p-6 text-left ${
                    s.today ? 'pulse-ring border-[3px] border-accent' : 'paper border-2 border-ok/50'
                  }`}
                  style={{ borderRadius: 16 }}
                >
                  <Badge s={s} />
                  {group.length > 1 ? (
                    <div className="grid grid-cols-2 divide-x-2 divide-line">
                      {group.map((g, j) => (
                        <div key={g.code} className={j ? 'pl-6' : 'pr-6'}>
                          <CardBody s={g} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <CardBody s={s} />
                  )}
                  <div className="mt-auto flex items-center justify-between pt-3 text-accent">
                    <span className="text-base font-semibold">{t(ui.openLesson)}</span>
                    <span className="text-2xl">→</span>
                  </div>
                </motion.button>
              ) : (
                <motion.button
                  onClick={() => setFlipped((f) => ({ ...f, [s.code]: !f[s.code] }))}
                  whileHover={{ y: -6 }}
                  className="relative h-full w-full cursor-pointer text-left"
                  style={{ transformStyle: 'preserve-3d' }}
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <div
                    className="paper absolute inset-0 flex flex-col rounded-2xl border border-line bg-panel p-6 opacity-75 transition-opacity hover:opacity-100"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <Badge s={s} />
                    <CardBody s={s} />
                  </div>
                  <div
                    className="paper absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-marker p-6 text-center"
                    style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                  >
                    <div className="font-display text-3xl font-bold">{s.code}</div>
                    <div className="mt-2 text-sm uppercase tracking-widest text-text/60">{t(ui.inNewsroom)}</div>
                    <div className="mt-5 text-2xl font-semibold leading-snug">{t(s.analogy)}</div>
                  </div>
                </motion.button>
              )}
            </motion.div>
          );
        })}
      </div>

      <motion.div
        className="relative mt-10 text-base text-muted"
        initial={{ opacity: 0 }}
        animate={{ opacity: zooming ? 0 : 1 }}
        transition={{ delay: zooming ? 0 : 1 }}
      >
        {t(ui.landingHint)}
      </motion.div>
    </div>
  );
}

function Badge({ s }: { s: SqlType }) {
  const { t } = useLang();
  return (
      <span
        className={`w-fit whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${s.today ? 'bg-accent text-onaccent' : s.week ? 'bg-ok/12 text-ok' : 'bg-panel2 text-muted'}`}
      >
        {t(s.badge)}
      </span>
  );
}

function CardBody({ s }: { s: SqlType }) {
  const { t } = useLang();
  return (
    <>
      {s.week ? (
        <motion.div layoutId={`${s.code}-code`} className="mt-3 w-fit font-display text-5xl font-bold text-accent">
          {s.code}
        </motion.div>
      ) : (
        <div className="mt-3 font-display text-5xl font-bold">{s.code}</div>
      )}
      <div className="mt-3 text-base leading-snug text-muted">{s.full}</div>
      <div className="mt-4 text-xl font-semibold">{t(s.what)}</div>
      <div className="mt-3 rounded-lg bg-code px-3 py-2 font-mono text-base text-blue">{s.example}</div>
    </>
  );
}
