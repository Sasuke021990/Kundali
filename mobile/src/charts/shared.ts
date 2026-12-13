import { grahaName } from '../copy';
import type { ChartHouse, ChartModel } from './model';
import { signName } from './model';

export interface ChartProps {
  model: ChartModel;
  /** Width and height in points; the chart is square. */
  size: number;
  onPressHouse(house: number): void;
  /**
   * Defaults to the style's own name. The flattened Chart draws the birth
   * chart and its navamsha on one screen, so the two need telling apart.
   */
  testID?: string;
}

/** What a screen reader says for one house. */
export function houseLabel(house: ChartHouse): string {
  const who = house.grahas.map((graha) => grahaName(graha.name)).join(', ');
  return `House ${house.house}, ${signName(house.sign)}, ${who || 'empty'}`;
}
