import { useState } from 'react'
import { ApiError, NETWORK } from '@/services/api/errors'
import type { Guide, GuideSampleId, GuideTask, GuideTestResult } from '@/types/guide.types'
import { cleanGuide } from './draft'
import { testGuide } from './guideApi'
import { TEXT_MAX, TEXT_MIN } from './tasks'

export type TestSample = GuideSampleId | 'own'
/** guide là đúng nội dung đã gửi đi: người dùng có thể gõ tiếp trong lúc đang chạy. */
export type TestRun = { guide: Guide; sample: TestSample; result: GuideTestResult }
export type TestError = 'failed' | 'timeout' | 'network' | 'paused'

export const TEST_IDS = {
  results: 'guide-test-results',
  error: 'guide-test-error',
  text: 'guide-test-text',
}

/** Chỉ cuộn vùng nội dung của trang: scrollIntoView còn đẩy lệch cả khung ứng dụng. */
function reveal(target: HTMLElement) {
  const scroller = target.closest('.workspace-scroll')
  if (scroller)
    scroller.scrollTop +=
      target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 16
}

/** Đưa focus tới chỗ mới, trừ khi người dùng đang gõ ở ô khác. */
function show(id: string) {
  window.requestAnimationFrame(() => {
    if (document.activeElement?.matches('textarea, input:not([type="radio"])')) return
    const target = document.getElementById(id)
    if (!target) return
    target.focus({ preventScroll: true })
    reveal(target)
  })
}

export function useGuideTest(task: GuideTask) {
  const [sample, setSample] = useState<TestSample>('s1')
  const [text, setText] = useState('')
  const [run, setRun] = useState<TestRun>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<TestError>()
  const [asked, setAsked] = useState(false)

  const long = text.length > TEXT_MAX
  const short = text.trim().length < TEXT_MIN
  const textError = long ? 'long' : asked && short ? 'short' : undefined

  async function start(guide: Guide) {
    if (busy) return
    if (sample === 'own' && (short || long)) {
      setAsked(true)
      const box = document.getElementById(TEST_IDS.text)
      box?.focus({ preventScroll: true })
      if (box) reveal(box)
      return
    }
    const sent = cleanGuide(guide)
    setBusy(true)
    setError(undefined)
    try {
      const result = await testGuide(task, {
        guide: sent,
        ...(sample === 'own' ? { text } : { sampleId: sample }),
      })
      setRun({ guide: sent, sample, result })
      show(TEST_IDS.results)
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : ''
      setError(
        code === 'SERVICE_PAUSED'
          ? 'paused'
          : code === 'TEST_TIMEOUT'
            ? 'timeout'
            : code === NETWORK
              ? 'network'
              : 'failed',
      )
      show(TEST_IDS.error)
    } finally {
      setBusy(false)
    }
  }

  return {
    sample,
    setSample: (next: TestSample) => {
      setSample(next)
      setError(undefined)
    },
    text,
    setText,
    textError,
    run,
    busy,
    error,
    start,
    clear: () => {
      setRun(undefined)
      setError(undefined)
    },
  }
}

export type GuideTest = ReturnType<typeof useGuideTest>
