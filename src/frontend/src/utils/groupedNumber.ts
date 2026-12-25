import type { Language } from '@/hooks/useLanguage'

/** Số có dấu ngăn hàng nghìn theo ngôn ngữ: 12.000 hoặc 12,000. */
export const groupedNumber = (value: number, language: Language) =>
  value.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')
