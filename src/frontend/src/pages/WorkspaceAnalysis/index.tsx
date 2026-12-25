import { useParams } from 'react-router-dom'
import { AnalysisPage } from '@/features/workspace'

export function WorkspaceAnalysis() {
  const { analysisId } = useParams()
  return analysisId ? <AnalysisPage key={analysisId} id={analysisId} /> : null
}
