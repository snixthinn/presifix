import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';

export const FF_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.78,
};

export const FF_SPRING_GENTLE = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 28,
  mass: 0.9,
};

export const FF_EASE = [0.22, 1, 0.36, 1] as const;

export function PageTransition({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, filter: 'blur(3px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.28, ease: FF_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.045,
            delayChildren: delay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 10 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.3, ease: FF_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  hoverLift?: boolean;
  onClick?: () => void;
  asButton?: boolean;
}

export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(22, 68, 155, 0.065)',
  hoverLift = true,
  onClick,
  asButton = false,
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement | HTMLButtonElement>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0, active: false });

  const handleMove = (e: React.MouseEvent) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  const handleLeave = () => {
    setCoords((prev) => ({ ...prev, active: false }));
  };

  const sharedClasses = `relative overflow-hidden rounded-xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] transition-all duration-200 ${
    hoverLift
      ? 'hover:border-[var(--ff-border-strong)] hover:shadow-[var(--ff-shadow-elevated)] hover:-translate-y-0.5'
      : ''
  } ${className}`;

  const overlay = (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-250"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(240px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 75%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--ff-accent)]/25 to-transparent transition-opacity duration-300"
        style={{ opacity: coords.active ? 1 : 0 }}
      />
    </>
  );

  if (asButton) {
    return (
      <motion.button
        ref={cardRef as React.RefObject<HTMLButtonElement>}
        type="button"
        whileTap={{ scale: 0.985 }}
        onClick={onClick}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        className={`text-left cursor-pointer ${sharedClasses}`}
      >
        {overlay}
        <div className="relative z-10">{children}</div>
      </motion.button>
    );
  }

  return (
    <div
      ref={cardRef as React.RefObject<HTMLDivElement>}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={sharedClasses}
    >
      {overlay}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function MiniRingGauge({
  percent,
  color = '#16449b',
  size = 42,
}: {
  percent: number;
  color?: string;
  size?: number;
}) {
  const r = 16;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circ - (clamped / 100) * circ;
  return (
    <svg
      width={size}
      height={size}
      className="-rotate-90 shrink-0"
      viewBox="0 0 40 40"
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r={r} fill="none" stroke="rgba(11,24,45,0.08)" strokeWidth="3.5" />
      <motion.circle
        cx="20"
        cy="20"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.85, ease: FF_EASE }}
      />
    </svg>
  );
}

export function SignalConnector({
  active,
  flowing = false,
}: {
  active: boolean;
  flowing?: boolean;
}) {
  return (
    <div className="flex-1 min-w-[16px] flex items-center" aria-hidden="true">
      <svg className="w-full h-2.5 overflow-visible" viewBox="0 0 80 8" preserveAspectRatio="none">
        <line x1="0" y1="4" x2="80" y2="4" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
        <motion.line
          x1="0"
          y1="4"
          x2="80"
          y2="4"
          stroke={active ? '#16449b' : 'transparent'}
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: active ? 1 : 0 }}
          transition={{ duration: 0.45, ease: FF_EASE }}
          className={flowing ? 'ff-signal-flow' : ''}
        />
      </svg>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: FF_EASE }}
      className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-3.5 border-b border-[var(--ff-border)]"
    >
      <div className="space-y-1">
        {eyebrow && (
          <div className="inline-flex items-center gap-2 text-[11px] font-mono-code font-semibold uppercase tracking-[0.11em] text-[var(--ff-accent)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--ff-gold)]" aria-hidden="true" />
            {eyebrow}
          </div>
        )}
        <h1 className="font-display text-2xl sm:text-[26px] font-semibold text-[var(--ff-ink)] leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-[13px] text-[var(--ff-muted)] max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </motion.div>
  );
}
