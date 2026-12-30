import { PRODUCTS, type Milestone, type ProductId } from '../storage';
import { BulbIcon, GiftIcon, HomeIcon, ReplayIcon, ShareIcon, TrophyIcon } from './icons';
import { ProductArt } from './ProductArt';

export interface GameOverData {
  distance: number;
  leds: number;
  best: number;
  isNewBest: boolean;
  newBadges: Milestone[];
  products: ProductId[];
}

interface Props {
  data: GameOverData;
  onReplay: () => void;
  onMenu: () => void;
  onShare: () => void;
}

export function GameOver({ data, onReplay, onMenu, onShare }: Props) {
  const badge = data.newBadges[0];
  const found = [...new Set(data.products)];
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-luker-ink/75 p-4 backdrop-blur-md anim-fade">
      <div className="safe-top safe-bottom w-full max-w-sm">
        <div className="text-center anim-pop">
          <p className="text-xs font-bold uppercase tracking-[0.4em] text-white/60">Run Over</p>
          {data.isNewBest && (
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-luker-led px-3 py-1 text-xs font-black uppercase tracking-wider text-luker-ink anim-float">
              <TrophyIcon size={14} /> New Best!
            </span>
          )}
          <p className="mt-2 text-[clamp(3.5rem,18vw,5.5rem)] font-black leading-none tabular-nums tracking-tight">
            {data.distance.toLocaleString()}
            <span className="text-2xl font-bold text-white/50">m</span>
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 anim-pop" style={{ animationDelay: '0.08s' }}>
          <div className="glass rounded-2xl px-4 py-3">
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-white/60">
              <BulbIcon size={12} /> LEDs
            </p>
            <p className="text-2xl font-black text-luker-led tabular-nums">{data.leds}</p>
          </div>
          <div className="glass rounded-2xl px-4 py-3">
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-white/60">
              <TrophyIcon size={12} /> Best
            </p>
            <p className="text-2xl font-black tabular-nums">
              {data.best.toLocaleString()}
              <span className="text-sm text-white/50">m</span>
            </p>
          </div>
        </div>

        {badge && (
          <div
            className="shine mt-3 flex items-center gap-3 rounded-2xl border border-luker-led/50 bg-linear-to-r from-luker-led/25 via-luker-volt/15 to-luker-led/25 p-3 anim-pop"
            style={{ animationDelay: '0.16s' }}
          >
            <div className="grid h-14 w-14 shrink-0 rotate-[-8deg] place-items-center rounded-xl bg-luker-led text-center text-luker-ink shadow-lg">
              <div className="leading-none">
                <p className="text-lg font-black">{badge.reward.split(' ')[0]}</p>
                <p className="text-[9px] font-black">OFF</p>
              </div>
            </div>
            <div>
              <p className="text-lg font-black leading-tight text-luker-led">{badge.label}</p>
              <p className="text-xs text-white/75">Milestone badge unlocked — {badge.reward} Luker reward badge added to your shelf.</p>
            </div>
          </div>
        )}

        {found.length > 0 && (
          <div className="glass mt-3 flex items-center gap-3 rounded-2xl p-3 anim-pop" style={{ animationDelay: '0.22s' }}>
            <GiftIcon size={20} className="shrink-0 text-luker-led" />
            <p className="flex-1 text-xs font-semibold text-white/80">
              Found: {found.map((id) => PRODUCTS.find((p) => p.id === id)?.name).join(', ')}
            </p>
            <div className="flex -space-x-3">
              {found.map((id) => (
                <div key={id} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-luker-ink">
                  <ProductArt id={id} size={30} />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5 anim-pop" style={{ animationDelay: '0.28s' }}>
          <button
            onClick={onReplay}
            className="shine flex items-center justify-center gap-2 rounded-full bg-luker-volt py-4 text-xl font-black uppercase tracking-wide text-luker-ink shadow-[0_10px_40px_rgba(57,255,136,0.35)] transition active:scale-95"
          >
            <ReplayIcon size={22} /> Replay
          </button>
          <div className="flex gap-2.5">
            <button
              onClick={onShare}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 font-bold text-white transition active:scale-95"
            >
              <ShareIcon size={18} /> Share Score
            </button>
            <button
              onClick={onMenu}
              className="grid w-14 place-items-center rounded-full bg-white/10 text-white transition active:scale-95"
              aria-label="Main menu"
            >
              <HomeIcon size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
