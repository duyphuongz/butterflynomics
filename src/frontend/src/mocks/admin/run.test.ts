import { expect, it } from 'vitest'
import { at, promptAt, stepOrder } from './activity'
import { aiFor } from './ai'
import { adminData } from './data'
import { graphNodes } from './graphRecords'
import { runFor } from './run'

it.each(['alerts', 'healthy', 'no-budget'] as const)(
  'đối chiếu toàn bộ lượt và từng bước trong kịch bản %s',
  (scenario) => {
    const data = adminData(scenario)
    expect(data.runs.length).toBeGreaterThan(20)
    for (const row of data.runs) {
      const run = runFor(data, row.id)!
      const charges = data.charges.filter((c) => c.runId === row.id)
      expect(run.steps.map((s) => s.step)).toEqual(stepOrder)
      expect(run.steps.reduce((sum, s) => sum + (s.durationMs ?? 0), 0)).toBe(row.durationMs)
      expect(run.costUsd).toBe(charges.reduce((sum, c) => sum + c.cents, 0) / 100)
      expect(run.citations).toEqual(row.citations)
      for (const s of run.steps) {
        const charge = charges.find((c) => c.task === s.step)
        expect(s.calls).toBe(charge?.calls ?? 0)
        expect(s.model).toBe(charge?.model ?? null)
        expect(s.retries).toBe(Math.max(0, s.calls - 1))
        expect(s.durationMs).toBe(row.steps.find((r) => r.step === s.step)?.durationMs ?? null)
      }
      if (row.origin === 'USER') {
        expect(run.content).toBeNull()
        continue
      }
      const { uncited, links, topNodes } = run.content!
      expect(uncited.filter((c) => c.dropped)).toHaveLength(run.citations?.dropped ?? 0)
      expect(uncited.filter((c) => !c.dropped)).toHaveLength(run.citations?.speculative ?? 0)
      expect(uncited.every((c) => !!c.text)).toBe(true)
      for (const node of [...topNodes, ...links.map((l) => l.node).filter((n) => n !== null)]) {
        expect(Object.values(graphNodes)).toContainEqual(node)
      }
      const extract = run.steps[1]
      expect(extract.counts.mentions).toBe(links.length)
      expect(extract.counts.linked).toBe(links.filter((l) => l.node).length)
    }
    for (const filter of ['all', 'failed', 'low'] as const)
      for (const row of aiFor(data, '30d', filter).analyses) {
        expect(runFor(data, row.id)).toMatchObject(row)
      }
  },
)
it('đổi hướng dẫn đúng giờ và không cắt lịch sử theo kỳ', () => {
  const data = adminData('alerts')
  expect(promptAt('WRITE', at(10, 9, 29))).toBe('v5')
  expect(promptAt('WRITE', at(10, 9, 30))).toBe('v6')
  expect(promptAt('WRITE', at(22, 7, 59))).toBe('v6')
  expect(promptAt('WRITE', at(22, 8))).toBe('v7')
  expect(promptAt('EXTRACT', at(12, 16, 9))).toBe('v2')
  expect(promptAt('EXTRACT', at(12, 16, 10))).toBe('v3')
  for (const { createdAt, steps } of data.runs)
    for (const { step, promptVersion } of steps) {
      if (step === 'WRITE' || step === 'EXTRACT')
        expect(promptVersion).toBe(promptAt(step, createdAt))
    }
  for (const range of ['24h', '7d', '30d'] as const) {
    const list = aiFor(data, range, 'all').promptVersions
    expect(list[0]).toMatchObject({ name: 'v7', from: at(22, 8), to: null })
    if (range !== '24h')
      expect(list[1]).toMatchObject({ name: 'v6', from: at(10, 9, 30), to: at(22, 8) })
  }
})
