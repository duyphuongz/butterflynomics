import { useSyncExternalStore } from 'react'

export type Language = 'vi' | 'en'

const key = 'bfn.language'
const listeners = new Set<() => void>()

const metadata = {
  vi: {
    title: 'Butterflynomics · Một tin kinh tế, cả một chuỗi tác động',
    description:
      'Butterflynomics đọc một sự kiện kinh tế, lần theo từng mắt xích tới ngành và doanh nghiệp, mỗi liên kết kèm bằng chứng. Công cụ phân tích và học tập, không phải lời khuyên đầu tư.',
    locale: 'vi_VN',
  },
  en: {
    title: 'Butterflynomics · One economic event, a chain of effects',
    description:
      'Trace how economic events affect industries and companies, with evidence for each link. Butterflynomics is an educational analysis tool and does not provide investment advice.',
    locale: 'en_US',
  },
}

export function getLanguage(): Language {
  return document.documentElement.lang === 'en' ? 'en' : 'vi'
}

function applyLanguage(language: Language) {
  document.documentElement.lang = language
  const { title, description, locale } = metadata[language]
  document.title = title
  document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  document.querySelector('meta[property="og:locale"]')?.setAttribute('content', locale)
  listeners.forEach((notify) => notify())
}

export function initializeLanguage() {
  let language: Language = 'vi'
  try {
    if (localStorage.getItem(key) === 'en') language = 'en'
  } catch {
    // Trình duyệt có thể chặn lưu trữ.
  }
  applyLanguage(language)
}

export function setLanguage(language: Language) {
  applyLanguage(language)
  try {
    localStorage.setItem(key, language)
  } catch {
    // Vẫn giữ lựa chọn trong tài liệu đang mở.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useLanguage() {
  return useSyncExternalStore(subscribe, getLanguage)
}
