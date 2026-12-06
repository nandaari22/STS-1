interface SchoolCrestProps {
  className?: string;
  monochrome?: boolean;
}

export function SchoolCrest({ className = 'w-10 h-10', monochrome = false }: SchoolCrestProps) {
  const primary = monochrome ? '#0f172a' : '#1e3a8a';
  const accent = monochrome ? '#475569' : '#2563eb';
  const gold = monochrome ? '#334155' : '#d97706';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 4L56 13V31C56 44.5 45.8 55.9 32 60C18.2 55.9 8 44.5 8 31V13L32 4Z"
        fill={monochrome ? '#ffffff' : '#eff6ff'}
        stroke={primary}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M32 9.5L50.5 16.5V30.5C50.5 41.2 42.6 50.3 32 54C21.4 50.3 13.5 41.2 13.5 30.5V16.5L32 9.5Z"
        stroke={accent}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M21 25C24.5 23.5 28.5 24 32 26.5C35.5 24 39.5 23.5 43 25V39.5C39.5 38 35.5 38.5 32 41C28.5 38.5 24.5 38 21 39.5V25Z"
        fill="#ffffff"
        stroke={primary}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M32 26.5V41" stroke={primary} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="32" cy="18.5" r="2.8" fill={gold} />
      <path d="M26 46H38" stroke={gold} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
