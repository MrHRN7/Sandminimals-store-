import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

/**
 * Quiet-luxury editorial easing: swift takeoff, calm settle.
 */
export const LUXE_EASE = [0.16, 1, 0.3, 1] as const;

export const LUXE_SPRING = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.75,
} as const;

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
}

/**
 * Scroll-triggered editorial settle using compositor-only transform.
 * Keeps content immediately visible (opacity: 1) so fast desktop scrolling
 * never leaves sections blank waiting for IntersectionObserver.
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 10,
  duration = 0.28,
}: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 1, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some', margin: '240px 0px' }}
      transition={{ duration, delay, ease: LUXE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerGroupProps {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delayChildren?: number;
  inView?: boolean;
}

export function StaggerGroup({
  children,
  className = '',
  stagger = 0.025,
  delayChildren = 0,
  inView = false,
}: StaggerGroupProps) {
  return (
    <motion.div
      initial={inView ? 'inViewRest' : 'hidden'}
      {...(inView
        ? {
            whileInView: 'visible',
            viewport: { once: true, amount: 'some', margin: '260px 0px' },
          }
        : { animate: 'visible' })}
      variants={{
        hidden: {},
        inViewRest: {},
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
  y?: number;
}

export function StaggerItem({ children, className = '', y = 10 }: StaggerItemProps) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y },
        inViewRest: { opacity: 1, y },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.26, ease: LUXE_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
