import { useParams } from 'react-router-dom'
import { AdminAnalysisPage } from '@/features/admin/components/AdminAnalysisPage'

export function AdminAnalysis() {
  const { analysisId } = useParams()
  return analysisId ? <AdminAnalysisPage id={analysisId} key={analysisId} /> : null
}
