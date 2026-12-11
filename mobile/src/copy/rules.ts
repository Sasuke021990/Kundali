/**
 * One whole sentence per rule the reading layer can state.
 *
 * Keyed by a rule's `sentence` key, which names the house and the case but not
 * the planet: `{planet}` is a value filled at render, the way `{date}` already
 * is elsewhere. The house and the judgement are written into each sentence
 * rather than passed in, because "your {ordinal} house" and a dangling clause
 * are the fragments the project forbids - Hindi and Kannada inflect both, and
 * a sentence assembled at runtime cannot be translated.
 *
 * Houses 6, 8 and 12 appear here only as the design allows: naming the
 * placement and stopping. No sentence states a consequence.
 */

export const RULE_COPY: Record<string, string> = {
  // Family 1: an occupant's dignity.
  'occupant-dignity-1-Exalted': '{planet} sits in your first house, the house of the self, in its strongest sign.',
  'occupant-dignity-1-Own': '{planet} sits in your first house, the house of the self, in a sign it rules.',
  'occupant-dignity-1-Debilitated': '{planet} sits in your first house, the house of the self, in its weakest sign.',
  'occupant-dignity-2-Exalted': '{planet} sits in your second house, the house of earnings and what you keep, in its strongest sign.',
  'occupant-dignity-2-Own': '{planet} sits in your second house, the house of earnings and what you keep, in a sign it rules.',
  'occupant-dignity-2-Debilitated': '{planet} sits in your second house, the house of earnings and what you keep, in its weakest sign.',
  'occupant-dignity-3-Exalted': '{planet} sits in your third house, the house of skill and effort, in its strongest sign.',
  'occupant-dignity-3-Own': '{planet} sits in your third house, the house of skill and effort, in a sign it rules.',
  'occupant-dignity-3-Debilitated': '{planet} sits in your third house, the house of skill and effort, in its weakest sign.',
  'occupant-dignity-4-Exalted': '{planet} sits in your fourth house, the house of home and family, in its strongest sign.',
  'occupant-dignity-4-Own': '{planet} sits in your fourth house, the house of home and family, in a sign it rules.',
  'occupant-dignity-4-Debilitated': '{planet} sits in your fourth house, the house of home and family, in its weakest sign.',
  'occupant-dignity-6-Exalted': '{planet} sits in your sixth house, the house of daily work and obstacles, in its strongest sign.',
  'occupant-dignity-6-Own': '{planet} sits in your sixth house, the house of daily work and obstacles, in a sign it rules.',
  'occupant-dignity-6-Debilitated': '{planet} sits in your sixth house, the house of daily work and obstacles, in its weakest sign.',
  'occupant-dignity-7-Exalted': '{planet} sits in your seventh house, the house of partnership, in its strongest sign.',
  'occupant-dignity-7-Own': '{planet} sits in your seventh house, the house of partnership, in a sign it rules.',
  'occupant-dignity-7-Debilitated': '{planet} sits in your seventh house, the house of partnership, in its weakest sign.',
  'occupant-dignity-8-Exalted': '{planet} sits in your eighth house, the house of what you hold jointly, in its strongest sign.',
  'occupant-dignity-8-Own': '{planet} sits in your eighth house, the house of what you hold jointly, in a sign it rules.',
  'occupant-dignity-8-Debilitated': '{planet} sits in your eighth house, the house of what you hold jointly, in its weakest sign.',
  'occupant-dignity-10-Exalted': '{planet} sits in your tenth house, the house of work and standing, in its strongest sign.',
  'occupant-dignity-10-Own': '{planet} sits in your tenth house, the house of work and standing, in a sign it rules.',
  'occupant-dignity-10-Debilitated': '{planet} sits in your tenth house, the house of work and standing, in its weakest sign.',
  'occupant-dignity-11-Exalted': '{planet} sits in your eleventh house, the house of gains and allies, in its strongest sign.',
  'occupant-dignity-11-Own': '{planet} sits in your eleventh house, the house of gains and allies, in a sign it rules.',
  'occupant-dignity-11-Debilitated': '{planet} sits in your eleventh house, the house of gains and allies, in its weakest sign.',
  'occupant-dignity-12-Exalted': '{planet} sits in your twelfth house, the house of outgoings, in its strongest sign.',
  'occupant-dignity-12-Own': '{planet} sits in your twelfth house, the house of outgoings, in a sign it rules.',
  'occupant-dignity-12-Debilitated': '{planet} sits in your twelfth house, the house of outgoings, in its weakest sign.',

  // Family 2: an occupant combust or retrograde.
  'occupant-combust-1': '{planet} is in your first house, the house of the self, but too close to the Sun to act freely.',
  'occupant-retrograde-1': '{planet} is in your first house, the house of the self, and moving backwards from there.',
  'occupant-combust-2': '{planet} is in your second house, the house of earnings and what you keep, but too close to the Sun to act freely.',
  'occupant-retrograde-2': '{planet} is in your second house, the house of earnings and what you keep, and moving backwards from there.',
  'occupant-combust-3': '{planet} is in your third house, the house of skill and effort, but too close to the Sun to act freely.',
  'occupant-retrograde-3': '{planet} is in your third house, the house of skill and effort, and moving backwards from there.',
  'occupant-combust-4': '{planet} is in your fourth house, the house of home and family, but too close to the Sun to act freely.',
  'occupant-retrograde-4': '{planet} is in your fourth house, the house of home and family, and moving backwards from there.',
  'occupant-combust-6': '{planet} is in your sixth house, the house of daily work and obstacles, but too close to the Sun to act freely.',
  'occupant-retrograde-6': '{planet} is in your sixth house, the house of daily work and obstacles, and moving backwards from there.',
  'occupant-combust-7': '{planet} is in your seventh house, the house of partnership, but too close to the Sun to act freely.',
  'occupant-retrograde-7': '{planet} is in your seventh house, the house of partnership, and moving backwards from there.',
  'occupant-combust-8': '{planet} is in your eighth house, the house of what you hold jointly, but too close to the Sun to act freely.',
  'occupant-retrograde-8': '{planet} is in your eighth house, the house of what you hold jointly, and moving backwards from there.',
  'occupant-combust-10': '{planet} is in your tenth house, the house of work and standing, but too close to the Sun to act freely.',
  'occupant-retrograde-10': '{planet} is in your tenth house, the house of work and standing, and moving backwards from there.',
  'occupant-combust-11': '{planet} is in your eleventh house, the house of gains and allies, but too close to the Sun to act freely.',
  'occupant-retrograde-11': '{planet} is in your eleventh house, the house of gains and allies, and moving backwards from there.',
  'occupant-combust-12': '{planet} is in your twelfth house, the house of outgoings, but too close to the Sun to act freely.',
  'occupant-retrograde-12': '{planet} is in your twelfth house, the house of outgoings, and moving backwards from there.',

  // Family 3: the house lord's dignity.
  'lord-dignity-1-Exalted': 'Your first house, the house of the self, is ruled by {planet}, which stands in its strongest sign.',
  'lord-dignity-1-Own': 'Your first house, the house of the self, is ruled by {planet}, which stands in a sign it rules.',
  'lord-dignity-1-Debilitated': 'Your first house, the house of the self, is ruled by {planet}, which stands in its weakest sign.',
  'lord-dignity-2-Exalted': 'Your second house, the house of earnings and what you keep, is ruled by {planet}, which stands in its strongest sign.',
  'lord-dignity-2-Own': 'Your second house, the house of earnings and what you keep, is ruled by {planet}, which stands in a sign it rules.',
  'lord-dignity-2-Debilitated': 'Your second house, the house of earnings and what you keep, is ruled by {planet}, which stands in its weakest sign.',
  'lord-dignity-3-Exalted': 'Your third house, the house of skill and effort, is ruled by {planet}, which stands in its strongest sign.',
  'lord-dignity-3-Own': 'Your third house, the house of skill and effort, is ruled by {planet}, which stands in a sign it rules.',
  'lord-dignity-3-Debilitated': 'Your third house, the house of skill and effort, is ruled by {planet}, which stands in its weakest sign.',
  'lord-dignity-4-Exalted': 'Your fourth house, the house of home and family, is ruled by {planet}, which stands in its strongest sign.',
  'lord-dignity-4-Own': 'Your fourth house, the house of home and family, is ruled by {planet}, which stands in a sign it rules.',
  'lord-dignity-4-Debilitated': 'Your fourth house, the house of home and family, is ruled by {planet}, which stands in its weakest sign.',
  'lord-dignity-6-Exalted': 'Your sixth house, the house of daily work and obstacles, is ruled by {planet}, which stands in its strongest sign.',
  'lord-dignity-6-Own': 'Your sixth house, the house of daily work and obstacles, is ruled by {planet}, which stands in a sign it rules.',
  'lord-dignity-6-Debilitated': 'Your sixth house, the house of daily work and obstacles, is ruled by {planet}, which stands in its weakest sign.',
  'lord-dignity-7-Exalted': 'Your seventh house, the house of partnership, is ruled by {planet}, which stands in its strongest sign.',
  'lord-dignity-7-Own': 'Your seventh house, the house of partnership, is ruled by {planet}, which stands in a sign it rules.',
  'lord-dignity-7-Debilitated': 'Your seventh house, the house of partnership, is ruled by {planet}, which stands in its weakest sign.',
  'lord-dignity-8-Exalted': 'Your eighth house, the house of what you hold jointly, is ruled by {planet}, which stands in its strongest sign.',
  'lord-dignity-8-Own': 'Your eighth house, the house of what you hold jointly, is ruled by {planet}, which stands in a sign it rules.',
  'lord-dignity-8-Debilitated': 'Your eighth house, the house of what you hold jointly, is ruled by {planet}, which stands in its weakest sign.',
  'lord-dignity-10-Exalted': 'Your tenth house, the house of work and standing, is ruled by {planet}, which stands in its strongest sign.',
  'lord-dignity-10-Own': 'Your tenth house, the house of work and standing, is ruled by {planet}, which stands in a sign it rules.',
  'lord-dignity-10-Debilitated': 'Your tenth house, the house of work and standing, is ruled by {planet}, which stands in its weakest sign.',
  'lord-dignity-11-Exalted': 'Your eleventh house, the house of gains and allies, is ruled by {planet}, which stands in its strongest sign.',
  'lord-dignity-11-Own': 'Your eleventh house, the house of gains and allies, is ruled by {planet}, which stands in a sign it rules.',
  'lord-dignity-11-Debilitated': 'Your eleventh house, the house of gains and allies, is ruled by {planet}, which stands in its weakest sign.',
  'lord-dignity-12-Exalted': 'Your twelfth house, the house of outgoings, is ruled by {planet}, which stands in its strongest sign.',
  'lord-dignity-12-Own': 'Your twelfth house, the house of outgoings, is ruled by {planet}, which stands in a sign it rules.',
  'lord-dignity-12-Debilitated': 'Your twelfth house, the house of outgoings, is ruled by {planet}, which stands in its weakest sign.',
};
