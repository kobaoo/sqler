import { AnimatePresence, motion } from 'framer-motion';
import { errorNames } from '../content/chapters';
import { ui } from '../content/ui';
import type { Compare } from '../db/compare';
import type { RunResult } from '../db/pglite';
import { useLang } from '../i18n';
import ResultTable from './ResultTable';

const WHY = { columns: ui.whyColumns, names: ui.whyNames, rows: ui.whyRows, order: ui.whyOrder };
const ms = (n: number) => `${Math.max(1, Math.round(n))} ms`;

export default function ResultPanel({ result, resultKey, busy }: { result: RunResult | null; resultKey: number; busy: boolean }) {
  const { t } = useLang();
  return (
    <AnimatePresence mode="wait">
      {busy && !result ? (
        <motion.div key="busy" className="px-1 text-base text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {t(ui.running)}
        </motion.div>
      ) : !result ? (
        <motion.div
          key="idle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="rounded-xl border border-dashed border-line bg-panel/60 px-5 py-4 text-base text-muted"
        >
          {t(ui.resultHere)} <kbd className="font-mono text-text">Ctrl</kbd>+<kbd className="font-mono text-text">Enter</kbd>
        </motion.div>
      ) : result.ok && result.compare && !result.compare.match ? (
        <motion.div
          key={`diff-${resultKey}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="paper flex max-h-full min-h-0 flex-col overflow-hidden rounded-xl border-2 border-text bg-white"
        >
          <CompareView c={result.compare} />
        </motion.div>
      ) : result.ok ? (
        <motion.div
          key={`ok-${resultKey}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="paper flex max-h-full min-h-0 flex-col overflow-hidden rounded-xl border-2 border-ok/50 bg-white"
        >
          <div className="flex items-center gap-3 bg-ok/10 px-5 py-3 text-lg font-semibold text-ok">
            <span className="text-2xl">✓</span>
            <span>{t(result.compare ? ui.matches : ui.success)}</span>
            <span className="font-mono text-base font-normal">
              {/^(INSERT|UPDATE|DELETE)$/.test(result.command)
                ? `${result.command} ${result.rowCount}`
                : result.isSelect
                  ? `${t(ui.rows)}: ${result.rowCount} · ${ms(result.ms)}`
                  : result.command}
            </span>
          </div>
          {result.isSelect && (
            <div className="scroll-y min-h-0 border-t border-ok/20">
              <ResultTable
                table={result.compare?.yours ?? { columns: result.columns, rows: result.rows.map((r) => result.columns.map((c) => r[c])) }}
              />
            </div>
          )}
        </motion.div>
      ) : (
        <motion.div
          key={`err-${resultKey}`}
          initial={{ opacity: 0, x: 0 }}
          animate={{ opacity: 1, x: [0, -10, 10, -6, 6, 0] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.38 }}
          className="paper scroll-y max-h-full rounded-xl border-2 border-err/50 bg-white px-5 py-3"
        >
          <div className="flex flex-wrap items-center gap-3 text-lg font-semibold text-err">
            <span className="text-2xl">✗</span>
            <span>ERROR</span>
            {result.code && (
              <span className="rounded-md bg-err/10 px-2 py-0.5 font-mono text-base">
                {result.code}
                {errorNames[result.code] ? ` · ${errorNames[result.code]}` : ''}
              </span>
            )}
          </div>
          <div className="mt-1.5 font-mono text-base leading-snug text-text">{result.message}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CompareView({ c }: { c: Compare }) {
  const { t } = useLang();
  return (
    <>
      <div className="bg-marker/60 px-5 py-2.5 text-lg">
        <b>{t(ui.notYet)}</b> — {t(WHY[c.reason ?? 'rows'])}
      </div>
      <div className="grid min-h-0 grid-cols-2 divide-x-2 divide-line">
        {[
          { label: ui.yourResult, table: c.yours, marked: c.extra },
          { label: ui.expected, table: c.expected, marked: c.missing },
        ].map((x) => (
          <div key={x.label.en} className="flex min-h-0 min-w-0 flex-col">
            <div className="px-4 py-1.5 text-base font-semibold">
              {t(x.label)} <span className="font-normal text-muted">· {t(ui.rows)}: {x.table.rows.length}</span>
            </div>
            <div className="scroll-y min-h-0 overflow-x-auto">
              <ResultTable table={x.table} marked={x.marked} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
