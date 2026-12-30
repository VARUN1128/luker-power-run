import type { ReactNode } from 'react';
import type { HudState } from '../game/Engine';
import { BoltIcon, BulbIcon, FanIcon, MagnetIcon, PauseIcon, ShieldIcon } from './icons';

function Pill({
  icon,
  label,
  value,
  progress,
  color,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  progress?: number;
  color: string;
}) {
  return (
    <div className="glass relative flex items-center gap-2 overflow-hidden rounded-full py-1 pl-1 pr-3 anim-pop">
      <span className="grid h-7 w-7 place-items-center rounded-full text-luker-ink" style={{ background: color }}>
        {icon}
      </span>
      <span className="text-[10px] font-bold uppercase tracking-wider text-white/70">{label}</span>
      <span className="min-w-[2ch] text-sm font-extrabold tabular-nums">{value}</span>
      {progress !== undefined && (
        <span className="absolute bottom-0 left-0 h-[3px] transition-[width] duration-100" style={{ width: `${progress * 100}%`, background: color }} />
      )}
    </div>
  );
}

export function HUD({ hud, onPause }: { hud: HudState; onPause: () => void }) {
  const energy = Math.round(hud.energy);
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* top-left: distance & LEDs */}
      <div className="safe-top safe-x absolute left-0 top-0">
        <div className="glass rounded-2xl px-3.5 py-2">
          <p className="text-[28px] font-black leading-none tabular-nums tracking-tight">
            {Math.floor(hud.distance).toLocaleString()}
            <span className="ml-0.5 text-sm font-bold text-white/60">m</span>
          </p>
          <p className="mt-1 flex items-center gap-1 text-sm font-bold text-luker-led tabular-nums">
            <BulbIcon size={15} /> {hud.leds}
          </p>
        </div>
      </div>

      {/* top-right: power-ups + pause */}
      <div className="safe-top safe-x absolute right-0 top-0 flex flex-col items-end gap-2">
        <button
          onClick={onPause}
          className="glass pointer-events-auto grid h-11 w-11 place-items-center rounded-full text-white transition active:scale-90"
          aria-label="Pause"
        >
          <PauseIcon size={18} />
        </button>
        {hud.fan > 0 && (
          <Pill icon={<FanIcon size={16} />} label="Breeze" value={`${Math.ceil(hud.fan)}s`} progress={hud.fan / 6} color="#7df9ff" />
        )}
        {hud.magnet > 0 && (
          <Pill icon={<MagnetIcon size={15} />} label="Magnet" value={`${Math.ceil(hud.magnet)}s`} progress={hud.magnet / 8} color="#ff6b81" />
        )}
        {hud.shield && <Pill icon={<ShieldIcon size={15} />} label="Shield" value="ON" color="#39ff88" />}
      </div>

      {/* bottom-left: energy */}
      <div className="safe-bottom safe-x absolute bottom-0 left-0">
        <div className="glass w-44 rounded-2xl px-3 py-2">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
            <span className="flex items-center gap-1 text-luker-volt">
              <BoltIcon size={11} /> {hud.tunnel ? 'Headlamp' : 'Energy'}
            </span>
            <span className="text-white/60 tabular-nums">
              {hud.tunnel ? `Tunnel ${Math.ceil(hud.tunnelTimer)}s` : `Tunnel in ${Math.ceil(hud.tunnelTimer)}s`}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-linear-to-r from-luker-green to-luker-volt shadow-[0_0_10px_#39ff88] transition-[width] duration-150"
              style={{ width: `${energy}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
