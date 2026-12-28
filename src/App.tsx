import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import Landing from './screens/Landing';
import Lesson from './screens/Lesson';
import { getDb } from './db/pglite';
import { lessons, weekFromPath, type Week } from './content/lessons';
import { useLang } from './i18n';

// прогреваем PGlite заранее, пока открыта стартовая страница
void getDb();

export default function App() {
  // адрес — источник правды: / — стартовая, /week/3 и /week/4 — уроки
  const [week, setWeek] = useState<Week | null>(() => weekFromPath(location.pathname));
  const [zoom, setZoom] = useState<{ code: string; week: Week } | null>(null);
  const { t } = useLang();

  const go = (w: Week | null) => {
    history.pushState(null, '', w ? `/week/${w}` : '/');
    setWeek(w);
    setZoom(null);
  };

  useEffect(() => {
    const onPop = () => {
      setZoom(null);
      setWeek(weekFromPath(location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // запасной таймер на случай, если layout-анимация не отработала (reduced motion)
  useEffect(() => {
    if (!zoom) return;
    const id = setTimeout(() => go(zoom.week), 1400);
    return () => clearTimeout(id);
  }, [zoom]);

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        {!week && <Landing zoomCode={zoom?.code ?? null} onStart={(code, w) => setZoom({ code, week: w })} />}

        <AnimatePresence>
          {zoom && (
            <motion.div
              key="zoom"
              layoutId={`${zoom.code}-card`}
              className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-accent"
              style={{ borderRadius: 0 }}
              transition={{ type: 'spring', stiffness: 140, damping: 22 }}
              onLayoutAnimationComplete={() => go(zoom.week)}
              exit={{ opacity: 0, transition: { duration: 0.35 } }}
            >
              <motion.div layoutId={`${zoom.code}-code`} className="font-display text-[7rem] font-bold leading-none text-white">
                {zoom.code}
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-4 text-2xl text-white/80">
                {t(lessons[zoom.week].zoomSub)}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {week && <Lesson key={week} lesson={lessons[week]} onExit={() => go(null)} />}
      </LayoutGroup>
    </MotionConfig>
  );
}
