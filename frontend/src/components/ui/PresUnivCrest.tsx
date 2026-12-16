export function PresUnivCrest({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-white p-0.5 ring-1 ring-slate-200/80 shadow-2xs overflow-hidden shrink-0 ${className}`}
    >
      <img
        src="/presuniv-logo.jpg"
        alt="President University"
        className="w-full h-full object-contain"
        decoding="async"
      />
    </span>
  );
}
