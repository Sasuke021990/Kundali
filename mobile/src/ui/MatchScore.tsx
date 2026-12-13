import type { CompatibilityResult } from '../api/client';
import { copy, fill } from '../copy';
import { MATCH_VERDICT } from '../copy/match';
import { describe } from '../copy/values';
import { standingConcerns } from '../domain/match';
import { Card } from './Card';
import { Term } from './Term';
import { Text } from './Text';

export interface MatchScoreProps {
  result: CompatibilityResult;
  groomName: string;
  brideName: string;
}

/**
 * The total, the band the server put it in, and who stood in which role.
 *
 * The roles are printed with the score rather than only on the pickers above
 * it, because the score depends on them: `compatibility.py:374` says varna and
 * gana are not symmetric, so the same two people in the other order are a
 * different answer. The figures are the server's own `total_score` and
 * `maximum_score` - there is no thirty-six written into the app.
 */
export function MatchScore({ result, groomName, brideName }: MatchScoreProps) {
  const summary = result.gun_milan_summary;
  return (
    <Card testID="match-score">
      <Text variant="label" tone="muted" accessibilityRole="header">
        {copy.matchScoreTitle}
      </Text>
      <Text>
        <Term name="gunMilan">{copy.matchTermGunMilan}</Term>
      </Text>
      <Text>
        <Term name="ashtakoota">{copy.matchTermAshtakoota}</Term>
      </Text>
      <Text variant="title">
        {fill(copy.matchTotal, { total: summary.total_score, maximum: summary.maximum_score })}
      </Text>
      <Text>
        {fill(describe(MATCH_VERDICT, summary.verdict), {
          total: summary.total_score,
          maximum: summary.maximum_score,
        })}
      </Text>
      <Text tone="muted">{fill(copy.matchRoles, { groom: groomName, bride: brideName })}</Text>
      {standingConcerns(result) ? <Text tone="muted">{copy.matchStandingNote}</Text> : null}
    </Card>
  );
}
