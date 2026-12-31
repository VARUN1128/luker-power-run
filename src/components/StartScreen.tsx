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
              className="glass flex h-10 items-center gap-1.5 rounded-full px-3 text-[11px] font-extrabold uppercase tracking-wider text-luker-volt transition active:scale-95 sm:h-11 sm:px-3.5 sm:text-xs"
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
      <div className="relative mt-[1dvh] flex min-h-0 flex-col items-center px-5 text-center sm:mt-[4dvh]">
        <img
          src="/luker-logo.png"
          alt="Luker: Power Run"
          className="h-auto max-h-[30dvh] w-[min(60vw,260px)] object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.55)]"
        />
        <p className="glass mt-1 max-w-[17rem] rounded-full px-4 py-1.5 text-[11px] font-semibold leading-snug text-white/90 sm:text-xs">
          Dash the rooftops · grab LEDs · beat the Dark Tunnel
        </p>
      </div>

      <div className="min-h-0 flex-1" />

      {/* play */}
      <div className="safe-bottom safe-x relative flex flex-col items-center gap-2.5 pb-2">
        <button
          onClick={onPlay}
          className="pointer-events-auto shine anim-pulse-ring flex h-14 w-[min(78vw,300px)] items-center justify-center gap-2.5 rounded-full bg-luker-volt text-xl font-black uppercase tracking-wider text-luker-ink shadow-[0_10px_40px_rgba(57,255,136,0.45)] transition active:scale-95 sm:h-16 sm:text-2xl"
        >
          <PlayIcon size={22} />
          Play
        </button>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-semibold uppercase tracking-wider text-white/70">
          <span>Swipe ← → ↑ ↓</span>
          <span className="hidden sm:inline text-white/30">•</span>
          <span className="hidden sm:inline">Arrows / WASD + Space</span>
        </div>
      </div>
    </div>
  );
}
