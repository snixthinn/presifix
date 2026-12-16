import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base =
    'ff-btn inline-flex items-center justify-center gap-2 font-semibold rounded-[10px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap select-none';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'ff-btn--primary bg-gradient-to-b from-[#1e53b8] to-[var(--ff-accent)] text-white hover:from-[#16449b] hover:to-[var(--ff-accent-hover)] border border-[#10357d]/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_1px_2px_rgba(8,21,41,0.12)]',
    secondary:
      'bg-[var(--ff-obsidian)] text-white hover:bg-[var(--ff-obsidian-elevated)] border border-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_1px_2px_rgba(8,21,41,0.14)]',
    outline:
      'bg-white text-[var(--ff-ink)] border border-[var(--ff-border-strong)] hover:bg-[var(--ff-surface)] hover:border-slate-400 shadow-[0_1px_2px_rgba(8,21,41,0.03)]',
    ghost:
      'bg-transparent text-[var(--ff-ink-secondary)] hover:text-[var(--ff-ink)] hover:bg-[var(--ff-surface-muted)] border border-transparent',
    danger:
      'bg-gradient-to-b from-red-600 to-red-700 text-white hover:from-red-700 hover:to-red-800 border border-red-800/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-8.5 px-3 text-xs min-h-[34px]',
    md: 'h-9.5 px-4 text-[13px] min-h-[38px]',
    lg: 'h-11 px-5 text-sm min-h-[44px]',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
}
