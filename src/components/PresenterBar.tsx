import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { ui } from '../content/ui';
import { useLang } from '../i18n';

type Action = { key: string; label: string; onClick: () => void };

export default function PresenterBar({ actions }: { actions: Action[] }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-3 right-3 z-30 flex items-end gap-2">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="paper flex items-center gap-1 rounded-xl border border-line bg-panel p-1.5"
          >
            {actions.map((a) => (
              <button
                key={a.key}
                onClick={a.onClick}
                title={a.label}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-panel2 hover:text-text"
              >
                <kbd className="rounded bg-text px-1.5 py-0.5 font-mono text-xs text-white">{a.key}</kbd>
                <span className="hidden 2xl:inline">{a.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setOpen((o) => !o)}
        title={open ? t(ui.hidePanel) : t(ui.presenterPanel)}
        className="paper cursor-pointer rounded-xl border border-line bg-panel px-3 py-2 text-base text-muted hover:text-text"
      >
        {open ? '×' : '⌨'}
      </button>
    </div>
  );
}
