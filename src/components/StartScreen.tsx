import type { SaveData } from '../storage';
import { PlayIcon, ShelfIcon, SoundOffIcon, SoundOnIcon, TrophyIcon } from './icons';

interface Props {
  save: SaveData;
  canInstall: boolean;
  onPlay: () => void;
  onToggleSound: () => void;
  onOpenShelf: () => void;
  onInstall: () => void;
}

export function StartScreen({ save, canInstall, onPlay, onToggleSound, onOpenShelf, onInstall }: Props) {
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
          {canInstall && (
            <button
              onClick={onInstall}
              className="glass flex h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-extrabold uppercase tracking-wider text-luker-volt transition active:scale-95"
              aria-label="Install app"
            >
              Install
            </button>
          )}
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

      {/* title / logo */}
      <div className="relative mt-[2vh] flex flex-col items-center px-5 text-center sm:mt-[5vh]">
        <img
          src="/luker-logo.png"
          alt="Luker: Power Run"
          className="h-auto w-[min(62vw,240px)] drop-shadow-[0_10px_28px_rgba(0,0,0,0.55)] sm:w-[min(45vw,280px)]"
        />
        <p className="glass mt-2 max-w-xs rounded-2xl px-4 py-2 text-xs font-medium text-white/90 sm:text-sm">
          Dash the rooftops, grab glowing LEDs and power through the Dark Tunnel.
        </p>
      </div>

      <div className="flex-1" />

      {/* play */}
      <div className="safe-bottom safe-x relative flex flex-col items-center gap-3 pb-3 sm:gap-4 sm:pb-4">
        <button
          onClick={onPlay}
          className="pointer-events-auto shine anim-pulse-ring group flex w-full max-w-[260px] items-center justify-center gap-3 rounded-full bg-luker-volt py-3.5 text-xl font-black uppercase tracking-wider text-luker-ink shadow-[0_10px_40px_rgba(57,255,136,0.45)] transition active:scale-95 sm:w-auto sm:px-12 sm:py-4 sm:text-2xl"
        >
          <PlayIcon size={24} />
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
