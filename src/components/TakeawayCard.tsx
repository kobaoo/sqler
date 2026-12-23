import { motion } from 'framer-motion';
import type { Step } from '../content/chapters';
import { ui } from '../content/ui';
import { useLang } from '../i18n';
import { NextButton } from './PredictOverlay';

export default function TakeawayCard({ step, onNext }: { step: Extract<Step, { kind: 'takeaway' }>; onNext: () => void }) {
  const { t } = useLang();
  return (
    <motion.div
      className="fixed inset-0 z-40 flex items-center justify-center bg-text/35 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
        className="relative w-[min(70rem,92vw)] rounded-3xl border-2 border-text bg-panel p-12 shadow-[12px_12px_0_var(--color-accent)]"
      >
        <div className="text-base font-semibold uppercase tracking-[0.3em] text-accent">{t(ui.takeaway)}</div>
        <div className="mt-3 font-display text-6xl font-bold">
          <span className="marker">{t(step.title)}</span>
        </div>
        <div className="mt-6 text-3xl leading-snug">{t(step.text)}</div>

        {step.example && (
          <pre className="mt-8 whitespace-pre-wrap rounded-2xl border border-accent/20 bg-code px-6 py-5 font-mono text-[1.7rem] text-blue">
            {step.example}
          </pre>
        )}

        {step.rows && (
          <div className="mt-8 grid grid-cols-3 gap-5">
            {step.rows.map((r, i) => (
              <motion.div
                key={r.name}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.12 }}
                className="rounded-2xl border border-line bg-white p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-3xl font-bold text-accent">{r.name}</span>
                  <span
                    className={`rounded-full px-3 py-1 text-base font-semibold ${r.tag === 'DDL' ? 'bg-accent/12 text-accent' : 'bg-blue/12 text-blue'}`}
                  >
                    {r.tag}
                  </span>
                </div>
                <div className="mt-3 text-2xl leading-snug">{t(r.text)}</div>
              </motion.div>
            ))}
          </div>
        )}

        <div className="mt-8 flex justify-end">
          <NextButton onClick={onNext} />
        </div>
      </motion.div>
    </motion.div>
  );
}
