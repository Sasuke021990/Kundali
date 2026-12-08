import type { ChartHouse, ChartModel } from './model';
import { signName } from './model';

export interface ChartProps {
  model: ChartModel;
  /** Width and height in points; the chart is square. */
  size: number;
  onPressHouse(house: number): void;
}

/** What a screen reader says for one house. */
export function houseLabel(house: ChartHouse): string {
  const who = house.grahas.map((graha) => graha.name).join(', ');
  return `House ${house.house}, ${signName(house.sign)}, ${who || 'empty'}`;
}
