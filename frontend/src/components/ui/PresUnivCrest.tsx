export function PresUnivCrest({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Shield Frame */}
      <path
        d="M20 3L34 8.2V19.6C34 28.1 28.1 34.4 20 37C11.9 34.4 6 28.1 6 19.6V8.2L20 3Z"
        fill="url(#pu-navy-grad)"
        stroke="url(#pu-gold-grad)"
        strokeWidth="1.6"
      />
      {/* Architectural Pillars & Academic Arch */}
      <path
        d="M13 24.5V16.5C13 13.2 16.1 10.5 20 10.5C23.9 10.5 27 13.2 27 16.5V24.5"
        stroke="#E2B44F"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M16.5 25V17.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M20 25V15.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M23.5 25V17.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
      {/* Base Pedestal */}
      <path d="M12.5 26.5H27.5" stroke="#E2B44F" strokeWidth="1.6" strokeLinecap="round" />
      <defs>
        <linearGradient id="pu-navy-grad" x1="6" y1="3" x2="34" y2="37" gradientUnits="userSpaceOnUse">
          <stop stopColor="#16449B" />
          <stop offset="1" stopColor="#091B36" />
        </linearGradient>
        <linearGradient id="pu-gold-grad" x1="6" y1="3" x2="34" y2="37" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E2B44F" />
          <stop offset="1" stopColor="#B88322" />
        </linearGradient>
      </defs>
    </svg>
  );
}
