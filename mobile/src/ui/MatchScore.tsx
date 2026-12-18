import type { CompatibilityResult } from '../api/client';
import { copy, fill } from '../copy';
import { MATCH_VERDICT } from '../copy/match';
import { describe } from '../copy/values';
import { standingConcerns } from '../domain/match';
import { KootaList } from './KootaList';
import { PlainHeading } from './PlainHeading';
import { ScoreRing } from './ScoreRing';
import { Term } from './Term';
import { Text } from './Text';
import { Tile } from './Tile';
import { WhyPanel } from './WhyPanel';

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
    <Tile tone="pink" large testID="match-score">
      <ScoreRing
        testID="match-ring"
        share={summary.maximum_score > 0 ? summary.total_score / summary.maximum_score : 0}
        value={fill(copy.matchRingValue, { total: summary.total_score, maximum: summary.maximum_score })}
        label={fill(copy.matchTotal, { total: summary.total_score, maximum: summary.maximum_score })}
      />
      <PlainHeading
        line={fill(describe(MATCH_VERDICT, summary.verdict), {
          total: summary.total_score,
          maximum: summary.maximum_score,
        })}
        term="ashtakoota"
      />
      <Text tone="muted">{fill(copy.matchRoles, { groom: groomName, bride: brideName })}</Text>
      {standingConcerns(result) ? <Text tone="muted">{copy.matchStandingNote}</Text> : null}
      <WhyPanel reasons={[]} testID="match-score-why">
        <Text variant="label" tone="muted">
          {copy.matchScoreTitle}
        </Text>
        <Text>
          <Term name="gunMilan">{copy.matchTermGunMilan}</Term>
        </Text>
        <KootaList breakdown={result.ashtakoota_breakdown} />
      </WhyPanel>
    </Tile>
  );
}
