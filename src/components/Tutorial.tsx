import { useEffect, useState, type ReactNode } from 'react';
import { BoltIcon, BulbIcon, FanIcon, GiftIcon, MagnetIcon, PlayIcon, ShieldIcon } from './icons';

interface Step {
  title: string;
  body: string;
  keys: string;
  visual: ReactNode;
  accent: string;
}

function SwipeDemo({ dir }: { dir: 'x' | 'up' | 'down' }) {
  const anim = dir === 'x' ? 'anim-swipe-x' : dir === 'up' ? 'anim-swipe-up' : 'anim-swipe-down';
  const arrows =
    dir === 'x' ? (
      <>
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-3xl font-black text-luker-volt/70">←</span>
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-3xl font-black text-luker-volt/70">→</span>
      </>
    ) : dir === 'up' ? (
      <span className="absolute left-1/2 top-2 -translate-x-1/2 text-3xl font-black text-luker-volt/70">↑</span>
    ) : (
      <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-3xl font-black text-luker-volt/70">↓</span>
    );
  return (
    <div className="relative mx-auto h-36 w-36 rounded-[28px] border border-white/10 bg-white/[0.04]">
      {/* lane guides */}
      <div className="absolute inset-y-4 left-1/3 w-px bg-white/10" />
      <div className="absolute inset-y-4 left-2/3 w-px bg-white/10" />
      {arrows}
      <div className={`absolute left-1/2 top-1/2 -ml-5 -mt-5 h-10 w-10 ${anim}`}>
        <div className="h-full w-full rounded-full bg-white shadow-[0_0_24px_rgba(57,255,136,0.9)] ring-4 ring-luker-volt/40" />
      </div>
    </div>
  );
}

function CollectDemo() {
  const items = [
    { icon: <BulbIcon size={22} />, label: 'LEDs', color: '#ffd166' },
    { icon: <FanIcon size={22} />, label: 'Breeze Fan', color: '#7df9ff' },
    { icon: <ShieldIcon size={22} />, label: 'Eco Shield', color: '#39ff88' },
    { icon: <MagnetIcon size={22} />, label: 'LED Magnet', color: '#ff6b81' },
    { icon: <GiftIcon size={22} />, label: 'Golden Box', color: '#ffc533' },
    { icon: <BoltIcon size={22} />, label: 'Energy', color: '#4dff8f' },
  ];
  return (
    <div className="mx-auto grid w-full max-w-[17rem] grid-cols-3 gap-2">
      {items.map((it, i) => (
        <div
          key={it.label}
          className="flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.04] py-2.5 anim-pop"
          style={{ animationDelay: `${i * 0.06}s` }}
        >
          <span className="grid h-9 w-9 place-items-center rounded-full text-luker-ink" style={{ background: it.color }}>
            {it.icon}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wide text-white/80">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

function TunnelDemo() {
  return (
    <div className="relative mx-auto h-36 w-44 overflow-hidden rounded-[28px] border border-white/10 bg-[#05080f]">
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,transparent,rgba(255,209,102,0.08))]" />
      <div className="anim-beam absolute bottom-3 left-1/2 h-28 w-28 -translate-x-1/2 bg-[radial-gradient(ellipse_at_bottom,rgba(255,240,200,0.55),transparent_70%)] [clip-path:polygon(40%_100%,60%_100%,100%_0,0_0)]" />
      <div className="absolute inset-y-0 left-3 w-1 rounded bg-luker-volt/70 shadow-[0_0_10px_#39ff88]" />
      <div className="absolute inset-y-0 right-3 w-1 rounded bg-luker-led/70 shadow-[0_0_10px_#ffd166]" />
      <div className="absolute bottom-3 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-luker-led shadow-[0_0_14px_#ffd166]" />
    </div>
  );
}

const STEPS: Step[] = [
  {
    title: 'Switch Lanes',
    body: 'Swipe left or right to dodge barriers and electrical panels.',
    keys: '← → or A / D',
    visual: <SwipeDemo dir="x" />,
    accent: '#39ff88',
  },
  {
    title: 'Jump',
    body: 'Swipe up to hop over cable reels, toolboxes and sparking fuse boxes.',
    keys: '↑ / W / Space',
    visual: <SwipeDemo dir="up" />,
    accent: '#7df9ff',
  },
  {
    title: 'Slide',
    body: 'Swipe down to duck under hanging pipes and low signs.',
    keys: '↓ or S',
    visual: <SwipeDemo dir="down" />,
    accent: '#ff6b81',
  },
  {
    title: 'Grab Luker Power',
    body: 'Collect LEDs to charge energy. Power-ups give boosts, shields and magnets — Golden Boxes unlock Luker products!',
    keys: 'Full energy = free Breeze Boost',
    visual: <CollectDemo />,
    accent: '#ffd166',
  },
  {
    title: 'Dark Tunnel',
    body: 'Every 30s the lights go out. Your Luker headlamp and collected LEDs light the way.',
    keys: 'Hit 500m to unlock a reward badge',
    visual: <TunnelDemo />,
    accent: '#ffd166',
  },
];

export function Tutorial({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        if (last) onDone();
        else setI((n) => n + 1);
      } else if (e.key === 'ArrowLeft') setI((n) => Math.max(0, n - 1));
      else if (e.key === 'Escape') onDone();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [last, onDone]);

  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-end justify-center bg-luker-ink/75 px-3 backdrop-blur-sm anim-fade sm:items-center">
      <div className="safe-bottom w-full max-w-sm">
        <div key={i} className="rounded-[28px] border border-white/10 bg-luker-ink/95 p-5 shadow-2xl anim-pop">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/50">
              How to play · {i + 1}/{STEPS.length}
            </span>
            {!last && (
              <button onClick={onDone} className="rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider text-white/60 active:scale-95">
                Skip
              </button>
            )}
          </div>

          <div className="flex min-h-[9.5rem] items-center justify-center">{step.visual}</div>

          <h3 className="mt-4 text-center text-2xl font-black" style={{ color: step.accent }}>
            {step.title}
          </h3>
          <p className="mx-auto mt-1.5 max-w-xs text-center text-sm leading-snug text-white/80">{step.body}</p>
          <p className="mx-auto mt-3 w-fit rounded-full bg-white/[0.06] px-3 py-1 text-center text-[11px] font-bold uppercase tracking-wider text-white/60">
            {step.keys}
          </p>

          {/* progress dots */}
          <div className="mt-4 flex justify-center gap-1.5">
            {STEPS.map((_, n) => (
              <span
                key={n}
                className={`h-1.5 rounded-full transition-all ${n === i ? 'w-6 bg-luker-volt' : n < i ? 'w-1.5 bg-luker-volt/50' : 'w-1.5 bg-white/20'}`}
              />
            ))}
          </div>

          <div className="mt-5 flex gap-2.5">
            {i > 0 && (
              <button
                onClick={() => setI((n) => n - 1)}
                className="rounded-full bg-white/10 px-5 py-3.5 text-sm font-bold uppercase text-white active:scale-95"
              >
                Back
              </button>
            )}
            {last ? (
              <button
                onClick={onDone}
                className="shine anim-pulse-ring flex flex-1 items-center justify-center gap-2 rounded-full bg-luker-volt py-3.5 text-lg font-black uppercase tracking-wide text-luker-ink active:scale-95"
              >
                <PlayIcon size={20} /> Let&apos;s Play
              </button>
            ) : (
              <button
                onClick={() => setI((n) => n + 1)}
                className="flex-1 rounded-full bg-luker-volt py-3.5 text-lg font-black uppercase tracking-wide text-luker-ink active:scale-95"
              >
                Next →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
