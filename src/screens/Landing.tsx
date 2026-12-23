import { motion } from 'framer-motion';
import { useState } from 'react';
import { sqlTypes } from '../content/chapters';
import { ui } from '../content/ui';
import { LangToggle, useLang } from '../i18n';

type Props = { zooming: boolean; onStart: () => void };

export default function Landing({ zooming, onStart }: Props) {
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
        {sqlTypes.map((s, i) => {
          const isDDL = !!s.active;
          if (isDDL && zooming) return <div key={s.code} />; // the card "flew" into the overlay
          const isFlipped = !!flipped[s.code];
          return (
            <motion.div
              key={s.code}
              className="relative h-[21rem]"
              style={{ perspective: 1200 }}
              initial={{ opacity: 0, y: 40 }}
              animate={zooming ? { opacity: 0, scale: 0.6, y: 30 } : { opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: zooming ? 0 : 0.15 + i * 0.09, duration: 0.35 }}
            >
              {isDDL ? (
                <motion.button
                  layoutId="ddl-card"
                  onClick={onStart}
                  whileHover={{ y: -8 }}
                  className="pulse-ring flex h-full w-full cursor-pointer flex-col rounded-2xl border-[3px] border-accent bg-white p-6 text-left"
                  style={{ borderRadius: 16 }}
                >
                  <CardBody s={s} />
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

function CardBody({ s }: { s: (typeof sqlTypes)[number] }) {
  const { t } = useLang();
  const isDDL = !!s.active;
  return (
    <>
      <span
        className={`w-fit whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${isDDL ? 'bg-accent text-onaccent' : 'bg-panel2 text-muted'}`}
      >
        {t(s.badge)}
      </span>
      {isDDL ? (
        <motion.div layoutId="ddl-code" className="mt-3 w-fit font-display text-5xl font-bold text-accent">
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
