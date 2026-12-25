import type { ProviderId } from '@/types/provider.types'

// FETCH_FAILED là lỗi ở trang bài viết, không xác định được một API gây lỗi.
export function providerForError(code: string): ProviderId | undefined {
  if (code.startsWith('PRICE_')) return 'price'
  if (code.startsWith('LLM_') || code.startsWith('GEMINI_')) return 'gemini'
  if (code.startsWith('TINYFISH_')) return 'tinyfish'
  if (code.startsWith('SEC_')) return 'sec'
}
