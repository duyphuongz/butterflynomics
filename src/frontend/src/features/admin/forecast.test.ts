import { describe, expect, it } from 'vitest'
import { costAxisTicks, costForecast, reachDay } from './forecast'

describe('costAxisTicks', () => {
  it('chọn các mốc tròn và bao phủ chi phí khi chưa đặt ngân sách', () => {
    expect(costAxisTicks(20)).toEqual([0, 10, 20, 30])
    expect(costAxisTicks(0)).toEqual([0, 5, 10, 15])
    expect(costAxisTicks(140)).toEqual([0, 50, 100, 150])
  })
})

describe('reachDay', () => {
  const days = Array.from({ length: 4 }, (_, i) => ({ date: `2026-12-0${i + 1}`, costUsd: 1 }))
  const forecast = costForecast(days, '2026-12-04T12:00:00Z')
  it('đã chạm, dự kiến ngày chạm, và không chạm trong tháng', () => {
    expect(reachDay(4, 4, forecast)).toBe('hit')
    expect(reachDay(10, 4, forecast)).toBe(10)
    expect(reachDay(100, 4, forecast)).toBe('never')
  })
  it('chưa đủ dữ liệu hoặc không tốn gì', () => {
    expect(reachDay(10, 1, costForecast(days.slice(0, 2), '2026-12-02T12:00:00Z'))).toBe('unknown')
    const idle = days.map((day) => ({ ...day, costUsd: 0 }))
    expect(reachDay(10, 0, costForecast(idle, '2026-12-04T12:00:00Z'))).toBe('never')
  })
})
