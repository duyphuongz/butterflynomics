import { useParams } from 'react-router-dom'
import { ScenarioPage } from '@/features/workspace/components/analysis/scenario/ScenarioPage'

export function WorkspaceAnalysisScenario() {
  const { analysisId } = useParams()
  return analysisId ? <ScenarioPage key={analysisId} id={analysisId} /> : null
}
