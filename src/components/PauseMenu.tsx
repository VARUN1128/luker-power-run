import { HomeIcon, PlayIcon, ReplayIcon, SoundOffIcon, SoundOnIcon } from './icons';

interface Props {
  sound: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onToggleSound: () => void;
}

export function PauseMenu({ sound, onResume, onRestart, onMenu, onToggleSound }: Props) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center bg-luker-ink/70 p-6 backdrop-blur-sm anim-fade">
      <div className="w-full max-w-xs text-center anim-pop">
        <p className="text-xs font-bold uppercase tracking-[0.35em] text-luker-volt">Paused</p>
        <h2 className="mb-6 mt-1 text-4xl font-black">Take a breath</h2>
        <div className="flex flex-col gap-3">
          <button
            onClick={onResume}
            className="flex items-center justify-center gap-2 rounded-full bg-luker-volt py-3.5 text-lg font-black uppercase text-luker-ink transition active:scale-95"
          >
            <PlayIcon size={20} /> Resume
          </button>
          <button
            onClick={onRestart}
            className="flex items-center justify-center gap-2 rounded-full bg-white/10 py-3 font-bold uppercase transition active:scale-95"
          >
            <ReplayIcon size={18} /> Restart
          </button>
          <div className="flex gap-3">
            <button
              onClick={onToggleSound}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white/10 py-3 font-bold uppercase transition active:scale-95"
            >
              {sound ? <SoundOnIcon size={18} /> : <SoundOffIcon size={18} />} {sound ? 'On' : 'Off'}
            </button>
            <button
              onClick={onMenu}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white/10 py-3 font-bold uppercase transition active:scale-95"
            >
              <HomeIcon size={18} /> Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
