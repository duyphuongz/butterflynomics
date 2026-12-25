import { PublicFrame } from '@/features/workspace/components/shell/PublicFrame'
import { ValidationPage } from '@/features/validation/components/ValidationPage'

/** Công khai: cùng một đường dẫn, khung đổi theo người xem, giống trang Sổ dự đoán. */
export function Validation() {
  return (
    <PublicFrame>
      <ValidationPage />
    </PublicFrame>
  )
}
