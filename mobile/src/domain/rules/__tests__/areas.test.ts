import { AREAS, areasOfHouse, RULED_HOUSES } from '../areas';

describe('the five areas and the houses they read', () => {
  it('covers the ten houses the five areas read', () => {
    expect(RULED_HOUSES).toEqual([1, 2, 3, 4, 6, 7, 8, 10, 11, 12]);
  });

  it('maps every ruled house back to the areas that read it', () => {
    for (const house of RULED_HOUSES) expect(areasOfHouse(house).length).toBeGreaterThan(0);
    expect(areasOfHouse(2)).toEqual(['money']);
    expect(areasOfHouse(12)).toEqual(['money']);
    expect(areasOfHouse(1)).toEqual(['self']);
    expect(areasOfHouse(8)).toEqual(['partnership']);
  });

  it('gives houses 5 and 9 to no area yet', () => {
    expect(areasOfHouse(5)).toEqual([]);
    expect(areasOfHouse(9)).toEqual([]);
  });

  it('names a primary house for every area, first one deciding the tie-break', () => {
    for (const area of Object.values(AREAS)) {
      expect(area.primary.length).toBeGreaterThan(0);
    }
    expect(AREAS.money.primary).toEqual([2, 11]);
    expect(AREAS.money.folded).toEqual([12]);
    expect(AREAS.home.folded).toEqual([]);
  });

  it('reads each house once across the five areas, so no rule is counted twice', () => {
    const seen = RULED_HOUSES.flatMap((house) => areasOfHouse(house));
    const everyHouseOfEveryArea = Object.values(AREAS).flatMap((a) => [
      ...a.primary,
      ...a.folded,
    ]);
    expect(seen).toHaveLength(everyHouseOfEveryArea.length);
  });
});
