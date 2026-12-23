import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { people } from '../content/chapters';
import { ui } from '../content/ui';
import type { ChatMessage } from '../hooks/useLessonEngine';
import { useLang } from '../i18n';

export default function Chat({ messages, onSend }: { messages: ChatMessage[]; onSend: (text: string) => void }) {
  const { t } = useLang();
  const [draft, setDraft] = useState('');
  const seen = useRef(new Set<string>());
  const bottom = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState(0);

  // animate only the newest unseen message; show the rest instantly
  const lastId = messages[messages.length - 1]?.id;
  const animateId = lastId && !seen.current.has(lastId) ? lastId : null;
  useEffect(() => {
    for (const m of messages) if (m.id !== animateId) seen.current.add(m.id);
  }, [messages, animateId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, tick]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-line px-5 py-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-marker text-lg">📰</div>
        <div>
          <div className="font-display text-lg font-bold leading-tight">{t(ui.channel)}</div>
          <div className="text-sm text-muted">{t(ui.members)}</div>
        </div>
      </div>
      <div className="scroll-y flex-1 space-y-3 px-4 py-4">
        {messages.map((m) =>
          m.divider ? (
            <div key={m.id} className="flex items-center gap-3 pt-2 text-sm font-semibold uppercase tracking-wider text-muted">
              <div className="h-px flex-1 bg-line" />
              {t(m.divider)}
              <div className="h-px flex-1 bg-line" />
            </div>
          ) : (
            <Message
              key={m.id}
              m={m}
              animate={m.id === animateId}
              onDone={() => {
                seen.current.add(m.id);
                setTick((x) => x + 1);
              }}
            />
          ),
        )}
        <div ref={bottom} />
      </div>
      <form
        className="flex items-center gap-2 border-t border-line bg-panel px-3 py-3"
        onSubmit={(ev) => {
          ev.preventDefault();
          onSend(draft);
          setDraft('');
        }}
      >
        <input
          data-chat-input
          value={draft}
          onChange={(ev) => setDraft(ev.target.value)}
          onKeyDown={(ev) => ev.key === 'Escape' && ev.currentTarget.blur()}
          placeholder={t(ui.chatInput)}
          className="min-w-0 flex-1 rounded-xl border-2 border-line bg-white px-4 py-2.5 text-lg outline-none transition-colors placeholder:text-base placeholder:text-muted focus:border-accent"
        />
        <button
          type="submit"
          title={t(ui.send)}
          className="shrink-0 cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-lg font-bold text-onaccent transition-transform hover:scale-105"
        >
          ➤
        </button>
      </form>
    </div>
  );
}

function Message({ m, animate, onDone }: { m: ChatMessage; animate: boolean; onDone: () => void }) {
  const { t } = useLang();
  const reduce = useReducedMotion();
  const p = people[m.from];
  const isSystem = m.from === 'system';
  const isYou = m.from === 'you';
  const text = t(m.text);
  const [phase, setPhase] = useState<'typing' | 'writing' | 'done'>(animate && !isSystem && !isYou && !reduce ? 'typing' : 'done');
  const [shown, setShown] = useState(phase === 'done' ? Infinity : 0);

  useEffect(() => {
    if (phase === 'typing') {
      const id = setTimeout(() => setPhase('writing'), 650);
      return () => clearTimeout(id);
    }
    if (phase === 'writing') {
      const total = text.length;
      const stepMs = Math.max(8, Math.min(28, 1100 / total));
      const id = setInterval(() => {
        setShown((s) => {
          if (s + 1 >= total) {
            clearInterval(id);
            setPhase('done');
            return Infinity;
          }
          return s + 1;
        });
      }, stepMs);
      return () => clearInterval(id);
    }
    if (phase === 'done' && animate) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (isSystem) {
    return (
      <motion.div
        initial={animate ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className={`rounded-xl border px-4 py-2.5 text-base ${
          m.tone === 'ok'
            ? 'border-ok/30 bg-ok/10 font-medium text-ok'
            : m.tone === 'break'
              ? 'border-err/25 bg-err/8 font-medium text-err'
              : 'border-line bg-panel2/70 text-muted'
        }`}
      >
        <span>
          {m.tone ? '' : '⚙ '}
          {text}
        </span>
        {m.sql && <div className="mt-1.5 whitespace-pre-wrap font-mono text-sm text-blue">{m.sql}</div>}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex gap-3 ${isYou ? 'flex-row-reverse' : ''}`}
    >
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display font-bold text-white ${isYou ? 'text-sm' : 'text-lg'}`}
        style={{ background: p.color }}
      >
        {p.avatar}
      </div>
      <div className="min-w-0 flex-1">
        <div className={`flex items-baseline gap-2 ${isYou ? 'flex-row-reverse' : ''}`}>
          <span className="font-semibold" style={{ color: p.color }}>
            {t(p.name)}
          </span>
          <span className="text-sm text-muted">{t(p.role)}</span>
          <span className={`text-sm text-muted ${isYou ? 'mr-auto' : 'ml-auto'}`}>{m.time}</span>
        </div>
        <AnimatePresence mode="wait">
          {phase === 'typing' ? (
            <motion.div key="typing" exit={{ opacity: 0 }} className="mt-1 flex items-center gap-1 text-base text-muted">
              {t(ui.typing)}
              <span className="typing-dot">•</span>
              <span className="typing-dot">•</span>
              <span className="typing-dot">•</span>
            </motion.div>
          ) : (
            <div
              key="text"
              className={`mt-1 rounded-2xl border px-4 py-2.5 text-lg leading-snug ${
                isYou ? 'ml-8 rounded-tr-sm border-accent/20 bg-accent/10' : 'rounded-tl-sm border-line bg-white'
              }`}
            >
              {text.slice(0, shown)}
              {phase === 'writing' && <span className="opacity-40">▍</span>}
            </div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
