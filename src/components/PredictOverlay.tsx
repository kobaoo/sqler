import { motion } from 'framer-motion';
import type { Step } from '../content/chapters';
import { errorNames } from '../content/chapters';
import { ui } from '../content/ui';
import type { PredictState } from '../hooks/useLessonEngine';
import { useLang } from '../i18n';

type Props = { step: Extract<Step, { kind: 'predict' }>; state?: PredictState; onChoose: (c: 'pass' | 'fail') => void; onNext: () => void };

export default function PredictOverlay({ step, state, onChoose, onNext }: Props) {
  const { t } = useLang();
  const r = state?.result;
  const actual = r ? (r.ok ? 'pass' : 'fail') : null;
  const guessed = r && state?.choice === actual;

  return (
    <motion.div
      className="fixed inset-0 z-40 flex items-center justify-center bg-text/35 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        initial={{ scale: 0.92, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="w-[min(64rem,92vw)] rounded-3xl border border-line bg-panel p-10 shadow-2xl"
      >
        <div className="text-base font-semibold uppercase tracking-[0.25em] text-accent">{t(ui.guess)}</div>
        <div className="mt-3 font-display text-4xl font-bold leading-tight">{t(step.question)}</div>
        <pre className="mt-6 whitespace-pre-wrap rounded-2xl border border-accent/20 bg-code px-6 py-5 font-mono text-[1.6rem] leading-snug text-blue">
          {step.sql}
        </pre>

        <div className="mt-7 grid grid-cols-2 gap-5">
          {(['pass', 'fail'] as const).map((c, i) => {
            const chosen = state?.choice === c;
            const isActual = actual === c;
            const dim = state?.choice && !chosen && !(r && isActual);
            const base = c === 'pass' ? 'border-ok text-ok' : 'border-err text-err';
            return (
              <motion.button
                key={c}
                disabled={!!state?.choice}
                onClick={() => onChoose(c)}
                whileHover={!state?.choice ? { scale: 1.03 } : undefined}
                whileTap={!state?.choice ? { scale: 0.97 } : undefined}
                animate={{ opacity: dim ? 0.35 : 1 }}
                className={`relative cursor-pointer rounded-2xl border-2 px-6 py-6 text-center font-display text-3xl font-bold transition-colors ${base} ${
                  chosen ? (c === 'pass' ? 'bg-ok/12' : 'bg-err/10') : 'bg-white'
                }`}
              >
                {c === 'pass' ? t(ui.pass) : t(ui.fail)}
                <span className="absolute right-4 top-3 font-mono text-base opacity-50">{i + 1}</span>
                {r && isActual && <div className="mt-1 font-sans text-base font-semibold">{t(ui.thatsIt)}</div>}
              </motion.button>
            );
          })}
        </div>

        {state?.choice && !r && <div className="mt-6 text-center text-xl text-muted">{t(ui.thinking)}</div>}

        {r && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="mt-7">
            <div className={`text-center font-display text-3xl font-bold ${guessed ? 'text-ok' : 'text-accent'}`}>
              {guessed ? t(ui.guessed) : t(ui.missed)}
            </div>
            <div className={`mt-4 rounded-xl border px-5 py-3 font-mono text-lg ${r.ok ? 'border-ok/40 bg-ok/8 text-ok' : 'border-err/40 bg-err/8 text-err'}`}>
              {r.ok ? `✓ ${t(ui.success)} · ${r.command}` : `✗ ${r.code}${errorNames[r.code] ? ` · ${errorNames[r.code]}` : ''} — ${r.message}`}
            </div>
            <div className="mt-4 text-2xl leading-snug">{t(step.explain)}</div>
            <div className="mt-5 flex justify-end">
              <NextButton onClick={onNext} />
            </div>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

export function NextButton({ onClick, small = false }: { onClick: () => void; small?: boolean }) {
  const { t } = useLang();
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.96 }}
      className={`flex cursor-pointer items-center gap-2 rounded-xl bg-accent font-display font-bold text-onaccent shadow-[0_8px_20px_-8px_rgba(91,61,245,0.7)] ${
        small ? 'px-4 py-1.5 text-base' : 'px-6 py-3 text-xl'
      }`}
    >
      {t(ui.next)} <span>→</span>
    </motion.button>
  );
}
