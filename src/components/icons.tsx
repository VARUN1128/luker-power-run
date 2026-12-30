import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 20, p: P) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  ...p,
});

export const BulbIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M9 18h6M10 21h4" />
    <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z" fill="currentColor" fillOpacity={0.25} />
  </svg>
);

export const BoltIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" fill="currentColor" />
  </svg>
);

export const FanIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <circle cx="12" cy="12" r="2" fill="currentColor" />
    <path d="M12 10c0-4 1-7 3.5-7S18 6 12 10Z" fill="currentColor" fillOpacity={0.5} />
    <path d="M13.7 13c3.5 2 5.6 4.4 4.4 6.5s-4.8 0-4.4-6.5Z" fill="currentColor" fillOpacity={0.5} />
    <path d="M10.3 13c-3.5 2-6.6 2.7-7.8.6S4.6 9.5 10.3 13Z" fill="currentColor" fillOpacity={0.5} />
  </svg>
);

export const ShieldIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z" fill="currentColor" fillOpacity={0.25} />
    <path d="M12 8c1.8 2 2.5 3.3 2.5 4.6A2.5 2.5 0 0 1 12 15a2.5 2.5 0 0 1-2.5-2.4c0-1 .6-2 1.4-2.6" />
  </svg>
);

export const MagnetIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M6 3v8a6 6 0 0 0 12 0V3" />
    <path d="M6 3h4v8a2 2 0 0 0 4 0V3h4" />
    <path d="M6 7h4M14 7h4" />
  </svg>
);

export const PauseIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" />
    <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" />
  </svg>
);

export const PlayIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" fill="currentColor" />
  </svg>
);

export const SoundOnIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
);

export const SoundOffIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" />
    <path d="m22 9-6 6M16 9l6 6" />
  </svg>
);

export const TrophyIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="currentColor" fillOpacity={0.25} />
    <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
  </svg>
);

export const ShareIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M20.5 3.5A11 11 0 0 0 3.6 17.4L2.5 21.5l4.2-1.1A11 11 0 0 0 20.5 3.5Z" />
    <path d="M8.5 8.5c.3 2.6 2.4 5 5 5.6l1.3-1.3 2 1-.4 1.5c-4.4.4-8.6-3.8-8.2-8.2l1.5-.4 1 2-1.2 1.3" fill="currentColor" />
  </svg>
);

export const HomeIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9Z" />
  </svg>
);

export const ReplayIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const ShelfIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M3 12h18M8 8h2M14 16h2" />
  </svg>
);

export const LockIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" fillOpacity={0.25} />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

export const CloseIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const GiftIcon = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <rect x="3" y="8" width="18" height="5" rx="1" fill="currentColor" fillOpacity={0.25} />
    <path d="M5 13v8h14v-8M12 8v13M12 8C10 4 6.5 4.5 7 7c.3 1.3 2.5 1 5 1Zm0 0c2-4 5.5-3.5 5-1-.3 1.3-2.5 1-5 1Z" />
  </svg>
);

/* ------------------------------------------------------------ products */
export const DesignerFanArt = ({ size = 64 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <rect x="30" y="4" width="4" height="12" rx="2" fill="#94a3b8" />
    <ellipse cx="32" cy="20" rx="6" ry="4" fill="#e2e8f0" />
    <path d="M28 21 4 30c-2 1-1 3 1 3l25-6Z" fill="#22c55e" />
    <path d="M36 21l24 9c2 1 1 3-1 3l-25-6Z" fill="#16a34a" />
    <path d="M30 23 22 44c-.6 2 1.4 2.6 2.3 1L34 24Z" fill="#4ade80" />
    <circle cx="32" cy="22" r="5" fill="#fff" stroke="#cbd5e1" />
    <circle cx="32" cy="26" r="3" fill="#ffd166" />
    <path d="M18 54h28" stroke="#39ff88" strokeWidth="3" strokeLinecap="round" opacity=".6" />
  </svg>
);

export const ChandelierArt = ({ size = 64 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <path d="M32 2v14" stroke="#cbd5e1" strokeWidth="2" />
    <path d="M10 30c4 8 40 8 44 0" stroke="#e5c07b" strokeWidth="3" fill="none" />
    <path d="M32 16v22M20 22c-2 4-6 6-10 8M44 22c2 4 6 6 10 8" stroke="#e5c07b" strokeWidth="2.5" />
    <circle cx="32" cy="16" r="4" fill="#ffd166" />
    {[10, 21, 32, 43, 54].map((x, i) => (
      <g key={x}>
        <circle cx={x} cy={i === 2 ? 42 : 34} r="5" fill="#fff7d1" />
        <circle cx={x} cy={i === 2 ? 42 : 34} r="9" fill="#ffd166" opacity=".25" />
      </g>
    ))}
    {[16, 27, 37, 48].map((x) => (
      <path key={x} d={`M${x} 40l-2 6 2 4 2-4z`} fill="#bae6fd" />
    ))}
  </svg>
);

export const WaterHeaterArt = ({ size = 64 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <rect x="16" y="6" width="32" height="46" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
    <rect x="16" y="20" width="32" height="5" fill="#22c55e" />
    <circle cx="32" cy="36" r="7" fill="#0f172a" />
    <path d="M32 31v5l3 2" stroke="#39ff88" strokeWidth="2" strokeLinecap="round" />
    <circle cx="25" cy="13" r="2" fill="#38bdf8" />
    <circle cx="39" cy="13" r="2" fill="#ef4444" />
    <path d="M24 52v8M40 52v8" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
