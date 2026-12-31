import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { GameEngine, type HudState, type PowerupEvent, type RunResult } from './game/Engine';
import { audio } from './game/audio';
import { shareScoreCard } from './game/shareCard';
import { loadSave, MILESTONES, PRODUCTS, writeSave, type ProductId, type SaveData } from './storage';
import { StartScreen } from './components/StartScreen';
import { HUD } from './components/HUD';
import { PauseMenu } from './components/PauseMenu';
import { GameOver, type GameOverData } from './components/GameOver';
import { CollectionShelf } from './components/CollectionShelf';
import { Tutorial } from './components/Tutorial';
import { ProductArt } from './components/ProductArt';
import { FanIcon, MagnetIcon, ShieldIcon, BoltIcon } from './components/icons';

type Screen = 'start' | 'playing' | 'over';

interface Toast {
  id: number;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  tone: 'green' | 'gold' | 'cyan' | 'red' | 'dark';
}

const EMPTY_HUD: HudState = {
  distance: 0,
  leds: 0,
  energy: 0,
  fan: 0,
  magnet: 0,
  shield: false,
  tunnel: false,
  tunnelTimer: 30,
};

const TONE: Record<Toast['tone'], string> = {
  green: 'border-luker-volt/40 text-luker-volt',
  gold: 'border-luker-led/50 text-luker-led',
  cyan: 'border-cyan-300/40 text-cyan-200',
  red: 'border-rose-400/40 text-rose-300',
  dark: 'border-white/15 text-white',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [screen, setScreen] = useState<Screen>('start');
  const screenRef = useRef<Screen>('start');
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [result, setResult] = useState<GameOverData | null>(null);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tunnelBanner, setTunnelBanner] = useState(0);
  const [installPrompt, setInstallPrompt] = useState<(Event & { prompt: () => Promise<void> }) | null>(null);
  const toastId = useRef(0);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const tutorialRef = useRef(false);

  const go = useCallback((s: Screen) => {
    screenRef.current = s;
    setScreen(s);
  }, []);

  const updateSave = useCallback((fn: (s: SaveData) => SaveData) => {
    const next = fn(loadSave());
    writeSave(next);
    setSave(next);
    return next;
  }, []);

  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = ++toastId.current;
    setToasts((list) => [...list.slice(-2), { ...t, id }]);
    window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 2300);
  }, []);

  // ------------------------------------------------------------ engine
  useEffect(() => {
    audio.setMuted(!save.sound);
  }, [save.sound]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const handleGameOver = (r: RunResult) => {
      const distance = Math.floor(r.distance);
      const prev = loadSave();
      const isNewBest = distance > prev.best && distance > 0;
      const newBadges = MILESTONES.filter((m) => distance >= m.m && !prev.badges.includes(m.m));
      const next = updateSave((s) => ({
        ...s,
        best: Math.max(s.best, distance),
        badges: [...s.badges, ...newBadges.map((b) => b.m)],
        totalLeds: s.totalLeds + r.leds,
        runs: s.runs + 1,
      }));
      if (newBadges.length || isNewBest) audio.milestone();
      setResult({ distance, leds: r.leds, best: next.best, isNewBest, newBadges, products: r.products });
      go('over');
    };

    const handleProduct = (p: ProductId) => {
      updateSave((s) => ({ ...s, products: { ...s.products, [p]: (s.products[p] ?? 0) + 1 } }));
      const info = PRODUCTS.find((x) => x.id === p)!;
      pushToast({ title: `${info.name} unlocked!`, subtitle: 'Added to your Collection Shelf', icon: <ProductArt id={p} size={34} />, tone: 'gold' });
    };

    const handlePowerup = (p: PowerupEvent) => {
      const map: Record<PowerupEvent, Omit<Toast, 'id'>> = {
        fan: { title: 'Breeze Boost!', subtitle: 'BLDC fan lift · 6s', icon: <FanIcon size={22} />, tone: 'cyan' },
        boost: { title: 'Energy Full!', subtitle: 'Free Breeze Boost', icon: <BoltIcon size={22} />, tone: 'green' },
        shield: { title: 'Eco Shield On', subtitle: 'Absorbs 1 crash', icon: <ShieldIcon size={22} />, tone: 'green' },
        magnet: { title: 'LED Magnet!', subtitle: 'Pulling all lanes · 8s', icon: <MagnetIcon size={22} />, tone: 'red' },
        shieldBreak: { title: 'Shield Saved You!', icon: <ShieldIcon size={22} />, tone: 'dark' },
      };
      pushToast(map[p]);
    };

    const engine = new GameEngine(el, {
      onHud: setHud,
      onGameOver: handleGameOver,
      onProduct: handleProduct,
      onPowerup: handlePowerup,
      onTunnel: (entering) => {
        if (entering && screenRef.current === 'playing') setTunnelBanner((n) => n + 1);
      },
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [go, pushToast, updateSave]);

  // ------------------------------------------------------------ actions
  const play = useCallback(() => {
    audio.unlock();
    audio.click();
    setResult(null);
    setShelfOpen(false);
    setHud(EMPTY_HUD);
    setToasts([]);
    pausedRef.current = false;
    setPaused(false);
    engineRef.current?.startRun();
    go('playing');
  }, [go]);

  const pause = useCallback(() => {
    if (screenRef.current !== 'playing' || pausedRef.current) return;
    audio.click();
    pausedRef.current = true;
    setPaused(true);
    engineRef.current?.setPaused(true);
  }, []);

  const resume = useCallback(() => {
    audio.unlock();
    audio.click();
    pausedRef.current = false;
    setPaused(false);
    engineRef.current?.setPaused(false);
  }, []);

  const toMenu = useCallback(() => {
    audio.click();
    pausedRef.current = false;
    setPaused(false);
    setResult(null);
    setToasts([]);
    engineRef.current?.toPreview();
    go('start');
  }, [go]);

  const openTutorial = useCallback(() => {
    audio.unlock();
    audio.click();
    setShelfOpen(false);
    tutorialRef.current = true;
    setTutorialOpen(true);
  }, []);

  const finishTutorial = useCallback(() => {
    tutorialRef.current = false;
    setTutorialOpen(false);
    play();
  }, [play]);

  const toggleSound = useCallback(() => {
    audio.unlock();
    updateSave((s) => ({ ...s, sound: !s.sound }));
    window.setTimeout(() => audio.click(), 30);
  }, [updateSave]);

  const share = useCallback(async () => {
    if (!result) return;
    const mode = await shareScoreCard({
      distance: result.distance,
      leds: result.leds,
      best: result.best,
      products: result.products,
    });
    pushToast({
      title: mode === 'native' ? 'Score Card shared!' : 'Score Card downloaded!',
      subtitle: mode === 'native' ? 'Sent with Luker Score Card' : 'Attach image in WhatsApp',
      tone: 'green',
    });
  }, [result, pushToast]);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as Event & { prompt: () => Promise<void> });
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const installApp = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  }, [installPrompt]);

  // keyboard shortcuts + auto-pause when tab hidden
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (screenRef.current !== 'playing') return;
        if (pausedRef.current) resume();
        else pause();
      } else if (e.key === 'Enter') {
        if (tutorialRef.current) return;
        if (screenRef.current === 'start') openTutorial();
        else if (screenRef.current === 'over') play();
      }
    };
    const onVis = () => {
      if (document.hidden) pause();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', pause);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', pause);
    };
  }, [pause, resume, play, openTutorial]);

  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-luker-slate" style={{ touchAction: 'none' }}>
      <div ref={mountRef} className="absolute inset-0" style={{ touchAction: 'none' }} />

      {screen === 'start' && !tutorialOpen && (
        <StartScreen
          save={save}
          canInstall={!!installPrompt}
          onPlay={openTutorial}
          onToggleSound={toggleSound}
          onOpenShelf={() => (audio.unlock(), audio.click(), setShelfOpen(true))}
          onInstall={installApp}
        />
      )}

      {screen === 'playing' && <HUD hud={hud} onPause={pause} />}

      {screen === 'playing' && tunnelBanner > 0 && (
        <div key={tunnelBanner} className="pointer-events-none absolute inset-x-0 top-[26%] z-20 text-center anim-banner">
          <p className="text-[clamp(1.6rem,8vw,3rem)] font-black uppercase tracking-[0.25em] text-white drop-shadow-[0_0_18px_rgba(255,209,102,0.8)]">
            Dark Tunnel
          </p>
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-luker-led">Headlamp on · LEDs light the way</p>
        </div>
      )}

      {/* toasts */}
      <div className="pointer-events-none absolute inset-x-0 top-[13%] z-30 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} className={`glass flex items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-xl anim-toast ${TONE[t.tone]}`}>
            {t.icon && <span className="shrink-0">{t.icon}</span>}
            <div className="leading-tight">
              <p className="text-sm font-black">{t.title}</p>
              {t.subtitle && <p className="text-[11px] font-medium text-white/70">{t.subtitle}</p>}
            </div>
          </div>
        ))}
      </div>

      {screen === 'playing' && paused && (
        <PauseMenu sound={save.sound} onResume={resume} onRestart={play} onMenu={toMenu} onToggleSound={toggleSound} />
      )}

      {screen === 'over' && result && <GameOver data={result} onReplay={play} onMenu={toMenu} onShare={share} />}

      {shelfOpen && <CollectionShelf save={save} onClose={() => setShelfOpen(false)} />}

      {screen === 'start' && tutorialOpen && <Tutorial onDone={finishTutorial} />}
    </div>
  );
}
