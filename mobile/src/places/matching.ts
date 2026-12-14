/**
 * Letters as a reader types them: no case, no accents.
 *
 * The place data spells two of Karnataka's districts Bijāpur and Bīdar, and a
 * phone keyboard does not. Only the marks that sit on Latin letters come off;
 * in Indian scripts the marks are the vowels.
 */
function plain(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * The items whose label holds what was typed, those that start with it first.
 * Nothing typed is no filter at all.
 */
export function matching<T extends { label: string }>(items: T[], typed: string): T[] {
  const letters = plain(typed);
  if (letters === '') return items;
  const starts: T[] = [];
  const holds: T[] = [];
  for (const item of items) {
    const at = plain(item.label).indexOf(letters);
    if (at === 0) starts.push(item);
    else if (at > 0) holds.push(item);
  }
  return [...starts, ...holds];
}
