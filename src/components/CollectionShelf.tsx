import { MILESTONES, PRODUCTS, type SaveData } from '../storage';
import { CloseIcon, LockIcon } from './icons';
import { ProductArt } from './ProductArt';

const RARITY_STYLE: Record<string, string> = {
  Rare: 'bg-luker-green/15 text-luker-green',
  Epic: 'bg-amber-400/20 text-amber-300',
  Legendary: 'bg-sky-400/20 text-sky-300',
};

export function CollectionShelf({ save, onClose }: { save: SaveData; onClose: () => void }) {
  const owned = PRODUCTS.filter((p) => save.products[p.id] > 0).length;
  return (
    <div
      className="pointer-events-auto absolute inset-0 z-40 flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm anim-fade sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-white/10 bg-luker-ink/95 p-5 shadow-2xl anim-pop safe-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-luker-volt">Collection Shelf</p>
            <h3 className="text-xl font-extrabold">
              Luker Products <span className="text-white/50">{owned}/3</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            aria-label="Close"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {PRODUCTS.map((p) => {
            const count = save.products[p.id];
            const unlocked = count > 0;
            return (
              <div
                key={p.id}
                className={`relative flex flex-col items-center rounded-2xl border p-2.5 text-center ${
                  unlocked ? 'border-white/15 bg-linear-to-b from-white/10 to-white/0' : 'border-white/5 bg-white/[0.03]'
                }`}
              >
                <div className={`relative grid h-16 w-16 place-items-center ${unlocked ? '' : 'opacity-25 grayscale'}`}>
                  <div className="absolute inset-0 rounded-full blur-xl" style={{ background: unlocked ? `${p.color}33` : 'transparent' }} />
                  <ProductArt id={p.id} size={60} />
                </div>
                {!unlocked && (
                  <div className="absolute right-2 top-2 text-white/50">
                    <LockIcon size={14} />
                  </div>
                )}
                <p className="mt-1 text-[13px] font-bold leading-tight">{unlocked ? p.name : '???'}</p>
                <p className="text-[10px] leading-tight text-white/50">{unlocked ? p.tagline : 'Find a Golden Box'}</p>
                <span className={`mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${RARITY_STYLE[p.rarity]}`}>
                  {unlocked ? `×${count}` : p.rarity}
                </span>
              </div>
            );
          })}
        </div>

        <p className="mb-2 mt-5 text-[11px] font-semibold uppercase tracking-[0.25em] text-white/50">Milestone Badges</p>
        <div className="grid grid-cols-3 gap-2.5">
          {MILESTONES.map((m) => {
            const got = save.badges.includes(m.m);
            return (
              <div
                key={m.m}
                className={`rounded-2xl border px-2 py-2.5 text-center ${
                  got ? 'border-luker-led/40 bg-luker-led/10' : 'border-white/5 bg-white/[0.03] opacity-50'
                }`}
              >
                <p className={`text-lg font-black leading-none ${got ? 'text-luker-led' : 'text-white/60'}`}>
                  {m.m >= 1000 ? `${m.m / 1000}km` : `${m.m}m`}
                </p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-white/70">{got ? m.reward : 'Locked'}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/5 px-4 py-2.5 text-xs text-white/60">
          <span>
            Lifetime LEDs <b className="text-luker-led">{save.totalLeds.toLocaleString()}</b>
          </span>
          <span>
            Runs <b className="text-white">{save.runs}</b>
          </span>
        </div>
      </div>
    </div>
  );
}
