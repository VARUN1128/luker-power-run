import type { SaveData } from '../storage';
import { PlayIcon, ShelfIcon, SoundOffIcon, SoundOnIcon, TrophyIcon } from './icons';

interface Props {
  save: SaveData;
  onPlay: () => void;
  onToggleSound: () => void;
  onOpenShelf: () => void;
}

export function StartScreen({ save, onPlay, onToggleSound, onOpenShelf }: Props) {
  const owned = Object.values(save.products).filter((n) => n > 0).length;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col anim-fade">
      <div className="absolute inset-x-0 top-0 h-[45%] bg-linear-to-b from-luker-ink/70 via-luker-ink/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[45%] bg-linear-to-t from-luker-ink/85 via-luker-ink/35 to-transparent" />

      {/* top bar */}
      <div className="safe-top safe-x relative flex items-start justify-between">
        <div className="glass flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-luker-led text-luker-ink">
            <TrophyIcon size={17} />
          </span>
          <div className="leading-tight">
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/60">Best Distance</p>
            <p className="text-base font-extrabold tabular-nums">{save.best.toLocaleString()} m</p>
          </div>
        </div>
        <div className="pointer-events-auto flex gap-2">
          <button
            onClick={onToggleSound}
            className="glass grid h-11 w-11 place-items-center rounded-full text-white transition active:scale-90"
            aria-label={save.sound ? 'Mute sound' : 'Enable sound'}
          >
            {save.sound ? <SoundOnIcon size={20} /> : <SoundOffIcon size={20} className="text-white/60" />}
          </button>
          <button
            onClick={onOpenShelf}
            className="glass relative grid h-11 w-11 place-items-center rounded-full text-white transition active:scale-90"
            aria-label="Collection shelf"
          >
            <ShelfIcon size={20} />
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-luker-volt px-1 text-[10px] font-black text-luker-ink">
              {owned}
            </span>
          </button>
        </div>
      </div>

      {/* title */}
      <div className="relative mt-[7vh] flex flex-col items-center px-6 text-center">
        <span className="glass mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.35em] text-luker-volt">
          ⚡ Luker Arcade
        </span>
        <h1 className="text-stroke text-[clamp(3.6rem,17vw,7.5rem)] font-black leading-[0.85] tracking-tight text-white">
          LUKER<span className="text-luker-volt">:</span>
        </h1>
        <h2 className="text-stroke mt-1 text-[clamp(2rem,10vw,4.2rem)] font-black italic leading-none tracking-tight text-luker-led">
          POWER RUN
        </h2>
        <p className="glass mt-4 max-w-xs rounded-2xl px-4 py-2 text-sm font-medium text-white/90">
          Dash the rooftops, grab glowing LEDs and power through the Dark Tunnel.
        </p>
      </div>

      <div className="flex-1" />

      {/* play */}
      <div className="safe-bottom safe-x relative flex flex-col items-center gap-4 pb-4">
        <button
          onClick={onPlay}
          className="pointer-events-auto shine anim-pulse-ring group flex items-center gap-3 rounded-full bg-luker-volt px-12 py-4 text-2xl font-black uppercase tracking-wider text-luker-ink shadow-[0_10px_40px_rgba(57,255,136,0.45)] transition active:scale-95"
        >
          <PlayIcon size={26} />
          Play
        </button>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-semibold uppercase tracking-wider text-white/70">
          <span>Swipe ← → ↑ ↓</span>
          <span className="hidden sm:inline text-white/30">•</span>
          <span className="hidden sm:inline">Arrows / WASD + Space</span>
        </div>
      </div>
    </div>
  );
}
