import cargo from '@/assets/news/cargo.jpg'
import containers from '@/assets/news/containers.jpg'
import eccles from '@/assets/news/eccles.jpg'
import etched from '@/assets/news/etched.jpg'
import harbor from '@/assets/news/harbor.jpg'
import meeting from '@/assets/news/meeting.jpg'
import silicon from '@/assets/news/silicon.jpg'
import vessel from '@/assets/news/vessel.jpg'
import type { EventFamily } from '@/types/workspace.types'

/**
 * Ảnh minh họa theo nhóm chủ đề, lưu cục bộ (nguồn: assets/news/credits.md).
 * Dùng khi trang báo không có ảnh hoặc ảnh không tải được.
 */
const photos: Record<EventFamily, string[]> = {
  TRADE: [containers, vessel, harbor, cargo],
  EXPORT_CONTROL: [etched, silicon],
  INTEREST_RATE: [eccles, meeting],
  OTHER: [harbor, cargo],
}

/** Ảnh thứ `index` của nhóm, hết ảnh thì quay vòng. Ảnh 0 dùng làm ảnh bìa. */
export function topicPhoto(family: EventFamily, index = 0) {
  const list = photos[family]
  return list[index % list.length]
}
