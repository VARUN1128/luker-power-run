import { PRODUCTS, type ProductId } from '../storage';

export interface ScoreCardInput {
  distance: number;
  leds: number;
  best: number;
  products: ProductId[];
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

export async function generateScoreCardBlob(data: ScoreCardInput): Promise<Blob | null> {
  const S = 1080;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const c = cv.getContext('2d');
  if (!c) return null;

  // Background gradient
  const bg = c.createLinearGradient(0, 0, S, S);
  bg.addColorStop(0, '#0b1220');
  bg.addColorStop(0.55, '#0f172a');
  bg.addColorStop(1, '#091e1a');
  c.fillStyle = bg;
  c.fillRect(0, 0, S, S);

  // Subtle glow accents
  const g1 = c.createRadialGradient(S * 0.5, 220, 20, S * 0.5, 220, 420);
  g1.addColorStop(0, 'rgba(57, 255, 136, 0.22)');
  g1.addColorStop(1, 'rgba(57, 255, 136, 0)');
  c.fillStyle = g1;
  c.fillRect(0, 0, S, S);

  // Border frame
  c.strokeStyle = 'rgba(57, 255, 136, 0.35)';
  c.lineWidth = 6;
  roundRect(c, 36, 36, S - 72, S - 72, 48);
  c.stroke();

  // Luker Logo
  const logo = await loadImage('/luker-logo.png');
  if (logo) {
    const lw = 340;
    const lh = (logo.height / logo.width) * lw;
    c.drawImage(logo, (S - lw) / 2, 64, lw, lh);
  } else {
    c.fillStyle = '#39ff88';
    c.font = '900 64px Outfit, Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('LUKER: POWER RUN', S / 2, 180);
  }

  // Distance hero
  c.textAlign = 'center';
  c.fillStyle = 'rgba(255,255,255,0.6)';
  c.font = '700 28px Outfit, Arial, sans-serif';
  c.fillText('DISTANCE RUN', S / 2, 465);

  c.fillStyle = '#ffffff';
  c.font = '900 148px Outfit, Arial, sans-serif';
  c.fillText(`${data.distance.toLocaleString()}m`, S / 2, 600);

  // Stats pills
  const drawStat = (x: number, label: string, val: string, color: string) => {
    c.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(c, x, 660, 420, 150, 28);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.12)';
    c.lineWidth = 2;
    c.stroke();

    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.font = '700 24px Outfit, Arial, sans-serif';
    c.fillText(label, x + 210, 710);
    c.fillStyle = color;
    c.font = '900 58px Outfit, Arial, sans-serif';
    c.fillText(val, x + 210, 778);
  };

  drawStat(96, 'LEDs COLLECTED', `${data.leds}`, '#ffd166');
  drawStat(564, 'BEST SCORE', `${data.best.toLocaleString()}m`, '#39ff88');

  // Unlocked Luker products
  const unique = [...new Set(data.products)].map((id) => PRODUCTS.find((p) => p.id === id)?.name).filter(Boolean);
  c.fillStyle = unique.length ? '#ffd166' : 'rgba(255,255,255,0.65)';
  c.font = '700 28px Outfit, Arial, sans-serif';
  c.fillText(
    unique.length ? `Unlocked: ${unique.join(' • ')}` : 'Powered by Luker Smart Lighting & Appliances',
    S / 2,
    890,
  );

  // Footer CTA
  c.fillStyle = '#39ff88';
  c.font = '800 30px Outfit, Arial, sans-serif';
  c.fillText('Can you beat my score on Luker: Power Run?', S / 2, 965);

  return new Promise((resolve) => cv.toBlob((b) => resolve(b), 'image/png'));
}

export async function shareScoreCard(data: ScoreCardInput): Promise<'native' | 'whatsapp'> {
  const text = `I ran ${data.distance}m and collected ${data.leds} LEDs on Luker: Power Run! Can you beat my score? ⚡`;
  const blob = await generateScoreCardBlob(data);

  if (blob && typeof navigator.share === 'function') {
    const file = new File([blob], 'luker-power-run-score.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Luker: Power Run', text });
        return 'native';
      } catch {
        // User cancelled or share failed; fall through to WhatsApp link
      }
    }
  }

  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'luker-power-run-score.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  navigator.clipboard?.writeText(text).catch(() => undefined);
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  return 'whatsapp';
}
