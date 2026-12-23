'use client';

import { motion } from 'motion/react';
import type { ReactNode } from 'react';

// Every page of the app swings in when it is opened.
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, rotateX: -6 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
      style={{ transformPerspective: 1400, transformOrigin: 'top center' }}
    >
      {children}
    </motion.div>
  );
}
