export type ProductId = 'designerFan' | 'chandelier' | 'waterHeater';

export interface SaveData {
  best: number;
  products: Record<ProductId, number>;
  sound: boolean;
  badges: number[];
  totalLeds: number;
  runs: number;
}

export interface Milestone {
  m: number;
  label: string;
  reward: string;
}

export interface ProductInfo {
  id: ProductId;
  name: string;
  tagline: string;
  rarity: 'Rare' | 'Epic' | 'Legendary';
  color: string;
  weight: number;
}

export const MILESTONES: Milestone[] = [
  { m: 500, label: '500m Unlocked!', reward: '10% OFF' },
  { m: 1000, label: '1 km Champion!', reward: '15% OFF' },
  { m: 2000, label: '2 km Legend!', reward: '20% OFF' },
];

export const PRODUCTS: ProductInfo[] = [
  { id: 'designerFan', name: 'Luker Designer Fan', tagline: 'BLDC ceiling fan', rarity: 'Rare', color: '#22c55e', weight: 0.45 },
  { id: 'chandelier', name: 'Luker Chandelier', tagline: 'Crystal LED chandelier', rarity: 'Epic', color: '#ffd166', weight: 0.33 },
  { id: 'waterHeater', name: 'Luker Water Heater', tagline: 'Smart instant geyser', rarity: 'Legendary', color: '#38bdf8', weight: 0.22 },
];

const KEY = 'luker-power-run:v1';

const DEFAULT_SAVE: SaveData = {
  best: 0,
  products: { designerFan: 0, chandelier: 0, waterHeater: 0 },
  sound: true,
  badges: [],
  totalLeds: 0,
  runs: 0,
};

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const p = JSON.parse(raw) as Partial<SaveData>;
    return {
      best: Number(p.best) || 0,
      products: { ...DEFAULT_SAVE.products, ...(p.products ?? {}) },
      sound: p.sound ?? true,
      badges: Array.isArray(p.badges) ? p.badges.filter((b) => typeof b === 'number') : [],
      totalLeds: Number(p.totalLeds) || 0,
      runs: Number(p.runs) || 0,
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function writeSave(data: SaveData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage may be unavailable (private mode) */
  }
}

export function pickProduct(): ProductId {
  let r = Math.random();
  for (const p of PRODUCTS) {
    if (r < p.weight) return p.id;
    r -= p.weight;
  }
  return PRODUCTS[0].id;
}
