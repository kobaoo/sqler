import { Handle, Position, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion } from 'framer-motion';
import { memo, useEffect, useMemo, useRef } from 'react';
import { ui } from '../content/ui';
import type { Schema, SchemaTable } from '../db/pglite';
import { useLang } from '../i18n';

const ORDER = ['authors', 'articles', 'categories'];
const HEADER = 50;
const ROW = 36;
const GAP = 70;
const WIDTH = 330;
const BORDER = 4; // рамка узла сверху и снизу

type TableData = { table: SchemaTable };
type TableNodeT = Node<TableData, 'table'>;

const TableNode = memo(function TableNode({ data }: NodeProps<TableNodeT>) {
  const t = data.table;
  const { t: tr } = useLang();
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35 }}
      className="paper overflow-hidden rounded-xl border-2 border-text/80 bg-white"
      style={{ width: WIDTH }}
    >
      <div className="flex items-center gap-2 bg-text px-4" style={{ height: HEADER }}>
        <span className="text-lg text-marker">▦</span>
        <span className="font-mono text-[19px] font-semibold text-white">{t.name}</span>
      </div>
      {t.columns.map((c) => (
        <motion.div
          key={c.name}
          initial={{ backgroundColor: 'rgba(255,216,77,0.9)', x: -8, opacity: 0 }}
          animate={{ backgroundColor: 'rgba(255,216,77,0)', x: 0, opacity: 1 }}
          transition={{ duration: 0.4, backgroundColor: { duration: 1.6 } }}
          className="relative flex items-center gap-2 border-t border-line px-3 font-mono text-[17px]"
          style={{ height: ROW }}
        >
          <Handle type="target" position={Position.Right} id={`${c.name}-tr`} />
          <Handle type="target" position={Position.Left} id={`${c.name}-tl`} />
          <Handle type="source" position={Position.Right} id={`${c.name}-sr`} />
          <Handle type="source" position={Position.Left} id={`${c.name}-sl`} />
          <span className="flex w-[4.2rem] shrink-0 items-center gap-1 text-[15px]">
            {c.pk && <span title="PRIMARY KEY">🔑</span>}
            {c.fk && <span title="FOREIGN KEY">🔗</span>}
            {c.unique && !c.pk && (
              <span title="UNIQUE" className="rounded bg-blue/20 px-1 font-bold text-blue">
                U
              </span>
            )}
            {c.notNull && !c.pk && (
              <span title="NOT NULL" className="font-bold text-err">
                !
              </span>
            )}
          </span>
          <span className={`truncate ${c.pk ? 'font-bold text-text' : 'text-text'}`}>{c.name}</span>
          <span className="ml-auto truncate pl-2 text-[15px] text-muted">{shortType(c.type)}</span>
        </motion.div>
      ))}
      {t.columns.length === 0 && <div className="px-4 py-2 text-sm italic text-muted">{tr(ui.noColumns)}</div>}
    </motion.div>
  );
});

function shortType(t: string) {
  return t.replace('character varying', 'varchar').replace('timestamp without time zone', 'timestamp');
}

const nodeTypes = { table: TableNode };

function layout(schema: Schema): { nodes: TableNodeT[]; edges: Edge[]; height: number } {
  const sorted = [...schema.tables].sort((a, b) => {
    const ia = ORDER.indexOf(a.name);
    const ib = ORDER.indexOf(b.name);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.name.localeCompare(b.name);
  });
  let y = 0;
  const pos = new Map<string, number>();
  const nodes: TableNodeT[] = sorted.map((t) => {
    const n: TableNodeT = { id: t.name, type: 'table', position: { x: 0, y }, data: { table: t } };
    pos.set(t.name, y);
    y += HEADER + Math.max(1, t.columns.length) * ROW + BORDER + GAP;
    return n;
  });
  const edges: Edge[] = schema.edges.map((e, i) => {
    // ссылка вверх — дуга справа, вниз — слева
    const up = (pos.get(e.to) ?? 0) < (pos.get(e.from) ?? 0);
    const side = up ? 'r' : 'l';
    return {
      id: `fk-${i}-${e.from}-${e.fromCol}`,
      source: e.from,
      sourceHandle: `${e.fromCol}-s${side}`,
      target: e.to,
      targetHandle: `${e.toCol}-t${side}`,
      type: 'smoothstep',
      animated: true,
      pathOptions: { offset: 34 + i * 14, borderRadius: 14 },
      label: '',
    } as Edge;
  });
  return { nodes, edges, height: Math.max(0, y - GAP) };
}

// поля по бокам под дуги FK; минимальная высота — чтобы одна таблица не раздувалась
const SIDE = 50;
const MIN_H = 480;

function Graph({ schema, padding, maxZoom }: { schema: Schema; padding: number; maxZoom: number }) {
  const { nodes, edges, height } = useMemo(() => layout(schema), [schema]);
  const rf = useReactFlow();
  const signature = schema.tables.map((t) => `${t.name}:${t.columns.length}`).join('|');
  const first = useRef(true);

  useEffect(() => {
    const h = Math.max(height, MIN_H / maxZoom);
    const bounds = { x: -SIDE, y: -(h - height) / 2, width: WIDTH + SIDE * 2, height: h };
    const t = setTimeout(() => {
      void rf.fitBounds(bounds, { padding, duration: first.current ? 0 : 400 });
      first.current = false;
    }, 60);
    return () => clearTimeout(t);
  }, [signature, rf, padding, maxZoom, height]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      nodesConnectable={false}
      nodesDraggable={false}
      elementsSelectable={false}
      panOnScroll
      zoomOnDoubleClick={false}
      proOptions={{ hideAttribution: true }}
      minZoom={0.3}
    />
  );
}

export default function SchemaGraph({ schema, padding = 0.1, maxZoom = 1.15 }: { schema: Schema; padding?: number; maxZoom?: number }) {
  const { t } = useLang();
  return (
    <div className="relative h-full w-full">
      {schema.tables.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-muted">
          <div className="text-5xl opacity-40">▦</div>
          <div className="mt-3 text-lg">{t(ui.emptyDb)}</div>
          <div className="text-base opacity-70">{t(ui.tablesAppear)}</div>
        </div>
      )}
      <ReactFlowProvider>
        <Graph schema={schema} padding={padding} maxZoom={maxZoom} />
      </ReactFlowProvider>
    </div>
  );
}

export function SchemaLegend() {
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm text-muted">
      <span>🔑 PK</span>
      <span>🔗 FK</span>
      <span>
        <b className="rounded bg-blue/20 px-1 text-blue">U</b> UNIQUE
      </span>
      <span>
        <b className="text-err">!</b> NOT NULL
      </span>
    </div>
  );
}
