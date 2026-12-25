import { useLanguage } from '@/hooks/useLanguage'
import type { MagnitudeUnit } from '@/types/scenario.types'

export const scenarioContent = {
  vi: {
    notice: 'Đây là giả định. Không thuộc bản phân tích đã khóa và không được chấm điểm.',
    controls: 'Chỉnh giả định',
    magnitude: 'Mức độ',
    units: { PERCENT: '%', BASIS_POINT: ' điểm cơ bản' } as Record<MagnitudeUnit, string>,
    base: (value: string) => `Giá trị gốc: ${value}`,
    magnitudeHint:
      'Mức độ làm mọi điểm đổi cùng tỉ lệ. Muốn thấy thứ hạng đổi, chỉnh đối tượng hoặc miễn trừ.',
    noMagnitude: 'Bài không nêu mức độ nên không chỉnh được.',
    errors: {
      empty: 'Nhập một số.',
      notNumber: 'Chỉ nhập số.',
      range: (min: number, max: number) => `Nhập số từ ${min} đến ${max}.`,
    },
    targets: 'Đối tượng bị áp dụng',
    lastTarget: 'Cần giữ ít nhất một đối tượng nên không bỏ được ô cuối.',
    singleTarget: 'Chính sách chỉ áp dụng cho một đối tượng nên không bỏ bớt được:',
    industries: 'Ngành được miễn trừ',
    reset: 'Đặt lại như bản gốc',
    results: 'Kết quả',
    original: 'Chưa chỉnh gì: bảng đang hiện bản gốc.',
    computing: 'Đang tính lại',
    updated: 'Bảng đang hiện kết quả theo giả định.',
    failed: 'Bảng chưa cập nhật theo lựa chọn hiện tại.',
    invalid: 'Bảng chưa cập nhật vì mức độ chưa hợp lệ.',
    columns: {
      rank: 'Hạng mới',
      change: 'Thay đổi hạng',
      name: 'Tên',
      base: 'Điểm gốc',
      scenario: 'Điểm giả định',
    },
    up: (n: number) => `tăng ${n} hạng`,
    down: (n: number) => `giảm ${n} hạng`,
    same: 'giữ nguyên',
    unaffected: 'Không còn bị ảnh hưởng',
    unranked: 'Không xếp hạng',
    error: 'Không tải được phần giả định',
    pending: 'Giả định dùng được khi bản phân tích hoàn tất.',
  },
  en: {
    notice: 'This is a hypothetical. It is not part of the locked analysis and is not scored.',
    controls: 'Adjust the scenario',
    magnitude: 'Magnitude',
    units: { PERCENT: '%', BASIS_POINT: ' bps' } as Record<MagnitudeUnit, string>,
    base: (value: string) => `Original value: ${value}`,
    magnitudeHint:
      'Magnitude scales every score by the same ratio. To see ranks change, adjust the targets or exemptions.',
    noMagnitude: 'The article does not state a magnitude, so it cannot be adjusted.',
    errors: {
      empty: 'Enter a number.',
      notNumber: 'Enter numbers only.',
      range: (min: number, max: number) => `Enter a number from ${min} to ${max}.`,
    },
    targets: 'Targets covered',
    lastTarget: 'At least one target must stay, so the last box cannot be cleared.',
    singleTarget: 'The policy covers only one target, so none can be removed:',
    industries: 'Exempted industries',
    reset: 'Reset to the original',
    results: 'Results',
    original: 'Nothing adjusted: the table shows the original.',
    computing: 'Recalculating',
    updated: 'The table shows the what-if result.',
    failed: 'The table has not been updated to your current choices.',
    invalid: 'The table has not been updated because the magnitude is not valid.',
    columns: {
      rank: 'New rank',
      change: 'Rank change',
      name: 'Name',
      base: 'Original score',
      scenario: 'What-if score',
    },
    up: (n: number) => `up ${n}`,
    down: (n: number) => `down ${n}`,
    same: 'no change',
    unaffected: 'No longer affected',
    unranked: 'Not ranked',
    error: 'Could not load the scenario settings',
    pending: 'Scenarios are available when the analysis is complete.',
  },
} as const

export function useScenarioContent() {
  return scenarioContent[useLanguage()]
}
