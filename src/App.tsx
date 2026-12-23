import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import Landing from './screens/Landing';
import Lesson from './screens/Lesson';
import { getDb } from './db/pglite';
import { ui } from './content/ui';
import { useLang } from './i18n';

// прогреваем PGlite заранее, пока открыта стартовая страница
void getDb();

type Screen = 'landing' | 'zoom' | 'lesson';

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const { t } = useLang();

  // запасной таймер на случай, если layout-анимация не отработала (reduced motion)
  useEffect(() => {
    if (screen !== 'zoom') return;
    const t = setTimeout(() => setScreen((s) => (s === 'zoom' ? 'lesson' : s)), 1400);
    return () => clearTimeout(t);
  }, [screen]);

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        {screen !== 'lesson' && <Landing zooming={screen === 'zoom'} onStart={() => setScreen('zoom')} />}

        <AnimatePresence>
          {screen === 'zoom' && (
            <motion.div
              key="zoom"
              layoutId="ddl-card"
              className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-accent"
              style={{ borderRadius: 0 }}
              transition={{ type: 'spring', stiffness: 140, damping: 22 }}
              onLayoutAnimationComplete={() => setScreen('lesson')}
              exit={{ opacity: 0, transition: { duration: 0.35 } }}
            >
              <motion.div layoutId="ddl-code" className="font-display text-[7rem] font-bold leading-none text-white">
                DDL
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-4 text-2xl text-white/80">
                {t(ui.zoomSub)}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {screen === 'lesson' && <Lesson onExit={() => setScreen('landing')} />}
      </LayoutGroup>
    </MotionConfig>
  );
}
