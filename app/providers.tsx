'use client';

import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';

// Animations are part of the product: they run whatever the system setting says.
export function Providers({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="never">{children}</MotionConfig>;
}
