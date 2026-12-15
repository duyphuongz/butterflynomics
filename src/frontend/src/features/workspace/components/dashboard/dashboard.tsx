import { ChannelBreakdownChart } from '@/features/workspace/components/dashboard/channel-breakdown-chart'
import { ConversationVolumeChart } from '@/features/workspace/components/dashboard/conversation-volume-chart'
import { CsatResponsesChart } from '@/features/workspace/components/dashboard/csat-responses-chart'
import { FirstReplyTimeChart } from '@/features/workspace/components/dashboard/first-reply-time-chart'
import { RecentConversations } from '@/features/workspace/components/dashboard/recent-conversations'
import { DashboardStats } from '@/features/workspace/components/dashboard/stats'
import { SupportActivity } from '@/features/workspace/components/dashboard/support-activity'
import { TeamOnDuty } from '@/features/workspace/components/dashboard/team-on-duty'

export function Dashboard() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <DashboardStats />
      <ConversationVolumeChart />
      <ChannelBreakdownChart />
      <CsatResponsesChart />
      <FirstReplyTimeChart />
      <TeamOnDuty />
      <RecentConversations />
      <SupportActivity />
    </div>
  )
}
