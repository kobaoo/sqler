import { formatCell, type Table } from '../db/compare';
import { ui } from '../content/ui';
import { useLang } from '../i18n';

/** Таблица результата. marked — строки с расхождением. */
export default function ResultTable({ table, marked = [] }: { table: Table; marked?: number[] }) {
  const { t } = useLang();
  return (
    <table className="w-full font-mono text-base">
      <thead className="sticky top-0 bg-text">
        <tr>
          {table.columns.map((c, i) => (
            <th key={i} className="px-4 py-1.5 text-left font-semibold text-white">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((r, i) => (
          <tr key={i} className={`border-t border-line/70 ${marked.includes(i) ? 'bg-marker/50' : ''}`}>
            {r.map((v, j) => (
              <td key={j} className="px-4 py-1">
                {v === null ? <span className="italic text-muted">NULL</span> : formatCell(v)}
              </td>
            ))}
          </tr>
        ))}
        {table.rows.length === 0 && (
          <tr>
            <td className="px-4 py-2 italic text-muted" colSpan={Math.max(1, table.columns.length)}>
              {t(ui.empty)}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
