import { useParams } from 'react-router-dom'
import { AnalysisMapPage } from '@/features/workspace/components/analysis/map/AnalysisMapPage'

export function WorkspaceAnalysisMap() {
  const { analysisId } = useParams()
  return analysisId ? <AnalysisMapPage key={analysisId} id={analysisId} /> : null
}
