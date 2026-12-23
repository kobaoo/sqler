import { AnimatePresence, motion } from 'framer-motion';
import { errorNames } from '../content/chapters';
import { ui } from '../content/ui';
import type { RunResult } from '../db/pglite';
import { useLang } from '../i18n';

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
            <span>{t(ui.success)}</span>
            <span className="font-mono text-base font-normal">
              {result.command}
              {!result.isSelect && result.rowCount > 0 ? ` · ${t(ui.rows)}: ${result.rowCount}` : ''}
              {result.isSelect ? ` · ${t(ui.rows)}: ${result.rows.length}` : ''}
            </span>
          </div>
          {result.isSelect && (
            <div className="scroll-y min-h-0 border-t border-ok/20">
              <table className="w-full font-mono text-base">
                <thead className="sticky top-0 bg-panel2">
                  <tr>
                    {result.columns.map((c) => (
                      <th key={c} className="px-4 py-2 text-left font-semibold text-muted">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((r, i) => (
                    <tr key={i} className="border-t border-line/70">
                      {result.columns.map((c) => (
                        <td key={c} className="px-4 py-1.5">
                          {r[c] === null ? <span className="italic text-muted">NULL</span> : String(r[c])}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {result.rows.length === 0 && (
                    <tr>
                      <td className="px-4 py-2 italic text-muted" colSpan={result.columns.length}>
                        {t(ui.empty)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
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
