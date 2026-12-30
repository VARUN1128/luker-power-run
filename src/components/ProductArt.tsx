import type { ProductId } from '../storage';
import { ChandelierArt, DesignerFanArt, WaterHeaterArt } from './icons';

export function ProductArt({ id, size = 64 }: { id: ProductId; size?: number }) {
  if (id === 'designerFan') return <DesignerFanArt size={size} />;
  if (id === 'chandelier') return <ChandelierArt size={size} />;
  return <WaterHeaterArt size={size} />;
}
