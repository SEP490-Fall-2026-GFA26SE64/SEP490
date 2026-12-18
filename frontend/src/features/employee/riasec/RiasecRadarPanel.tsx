import type { Recommendation, Scores } from './riasecApi'
import { RiasecScoreRadar } from './RiasecScoreRadar'

export function RiasecRadarPanel({ scores, comparison }: { scores: Scores; comparison?: Recommendation['position'] }) {
  return <section aria-label="RIASEC" className="flex min-w-0 flex-1 flex-col">
    <RiasecScoreRadar scores={scores} comparison={comparison} />
  </section>
}
