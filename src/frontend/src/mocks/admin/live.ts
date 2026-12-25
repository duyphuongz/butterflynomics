/**
 * Backend giả của trang Theo dõi trực tiếp (spec 017 mục 2 và 4).
 *
 * Bài mẫu chạy theo mốc thời gian, không theo bộ đếm: tải lại trang vẫn đúng chỗ.
 * Bài người dùng demo gửi thật trong mock cũng hiện ở đây dưới dạng bài USER.
 * Thử lỗi: `bfn.mock.fail` = `live` (tải) hoặc `live-action` (can thiệp).
 * Chạy nhanh gấp 10: `bfn.mock.live` = `fast`.
 */
import type { AnalysisStep } from '@/types/analysis.types'
import type { Me } from '@/types/auth.types'
import type { AdminLive, LiveRun } from '@/types/live.types'
import { DEMO_RUN_MS, demoRuns, stopDemoAnalysis, type DemoRun } from '@/mocks/workspaceMock'
import { fail, ok, unavailable } from '@/mocks/responses'
import { failing } from '@/mocks/mockFlags'
import { stepOrder } from './activity'
import { liveEvents } from './liveEvents'
import { script, secondsOf, writing, type ScriptName } from './liveScripts'
import {
  fastFlag,
  isHolding,
  readControl,
  readState,
  saveControl,
  saveState,
  type Act,
  type Control,
  type SampleRun,
  type SampleState,
} from './liveStore'
import { loadProviders } from './providerStore'

const MAX_CONCURRENT = 3
const MAX_ENDED = 10
const SOON = 2

type Family = NonNullable<LiveRun['family']>
type Models = { lite: string; big: string; mid: string | null }

/** Model đang đặt ở Cấu hình API. `mid` là model dự phòng của bước Viết báo cáo. */
function currentModels(): Models {
  const tasks = loadProviders(false).gemini.config.tasks
  return {
    lite: tasks?.EXTRACT.model ?? 'gemini-3.5-flash-lite',
    big: tasks?.WRITE.model ?? 'big',
    mid: tasks?.WRITE.backupModel ?? null,
  }
}

/** Ghi tên model ngay lúc tạo, để đổi cấu hình sau này không làm đổi nhật ký cũ. */
const named = (acts: Act[], models: Models): Act[] =>
  acts.map((act) =>
    act.model ? { ...act, model: models[act.model as keyof Models] ?? models.big } : act,
  )

function make(
  id: number,
  wanted: ScriptName,
  origin: LiveRun['origin'],
  family: Family,
  queuedAt: number,
  models: Models,
): SampleRun {
  // Không đặt model dự phòng thì bài bị từ chối sẽ hỏng, không tự chuyển được.
  const name = wanted === 'bumpy' && !models.mid ? 'broken' : wanted
  const acts = named(script(name, origin, family), models)
  return {
    id: `live-${id}`,
    origin,
    family,
    status: 'WAITING',
    queuedAt,
    startedAt: null,
    endedAt: null,
    acts,
    seconds: secondsOf(acts),
    outcome: name === 'broken' ? 'FAILED' : 'DONE',
    backup: name === 'bumpy',
  }
}

const adminAct = (t: number, step: AnalysisStep, code: Act['code']): Act => ({
  t,
  step,
  actor: 'ADMIN',
  code,
  params: {},
})

function stopRun(run: SampleRun, t: number, step: AnalysisStep | null) {
  const waiting = run.startedAt === null
  run.startedAt ??= t
  const seconds = (t - run.startedAt) / 1000
  run.acts = [
    ...(waiting ? [] : run.acts.filter((act) => act.t <= seconds)),
    adminAct(seconds, step ?? 'READ', waiting ? 'REMOVED_BY_ADMIN' : 'STOPPED_BY_ADMIN'),
  ]
  run.status = 'STOPPED'
  run.endedAt = t
}

function initial(now: number, empty: boolean, models: Models): SampleState {
  const state: SampleState = {
    schema: 1,
    clock: { real: now, virtual: now, speed: 1 },
    freeAt: now,
    next: 10,
    runs: [],
  }
  if (empty) return state
  const started = (run: SampleRun, secondsAgo: number): SampleRun => ({
    ...run,
    status: 'RUNNING',
    queuedAt: now - secondsAgo * 1000,
    startedAt: now - secondsAgo * 1000,
  })
  const finished = (run: SampleRun, secondsAgo: number): SampleRun => {
    const at = started(run, secondsAgo + run.seconds)
    return { ...at, status: at.outcome, endedAt: at.startedAt! + at.seconds * 1000 }
  }
  const stopped = started(make(9, 'smooth', 'USER', 'TRADE', now, models), 70)
  stopRun(stopped, now - 50_000, 'WRITE')
  state.runs = [
    started(make(1, 'smooth', 'SYSTEM', 'TRADE', now, models), 15),
    started(make(2, 'bumpy', 'SYSTEM', 'EXPORT_CONTROL', now, models), 20),
    started(make(3, 'slow', 'USER', 'TRADE', now, models), 90),
    make(4, 'smooth', 'USER', 'INTEREST_RATE', now, models),
    make(5, 'bumpy', 'SYSTEM', 'TRADE', now, models),
    make(6, 'smooth', 'SYSTEM', 'INTEREST_RATE', now, models),
    finished(make(7, 'smooth', 'SYSTEM', 'EXPORT_CONTROL', now, models), 75),
    finished(make(8, 'broken', 'SYSTEM', 'TRADE', now, models), 110),
    stopped,
  ]
  return state
}

const later: [ScriptName, LiveRun['origin'], Family][] = [
  ['smooth', 'SYSTEM', 'TRADE'],
  ['bumpy', 'USER', 'EXPORT_CONTROL'],
  ['smooth', 'USER', 'TRADE'],
  ['slow', 'SYSTEM', 'INTEREST_RATE'],
  ['broken', 'SYSTEM', 'TRADE'],
]

const waitingOf = (state: SampleState) => state.runs.filter((run) => run.status === 'WAITING')

/** Đưa bài chờ vào chỗ trống rồi thêm bài mới, để trang không đứng im. */
function fill(state: SampleState, t: number, models: Models) {
  const enqueue = () => {
    const [name, origin, family] = later[state.next % later.length]
    state.runs.push(make(state.next++, name, origin, family, t, models))
  }
  while (state.runs.filter((run) => run.status === 'RUNNING').length < MAX_CONCURRENT) {
    if (!waitingOf(state).length) enqueue()
    const run = waitingOf(state)[0]
    run.status = 'RUNNING'
    run.startedAt = t
  }
  while (waitingOf(state).length < SOON) enqueue()
}

const endOf = (run: SampleRun) => run.startedAt! + run.seconds * 1000

/** Đẩy kho tới lúc `now`. Xử lý từng mốc kết thúc theo thứ tự nên nghỉ lâu hay hỏi dày cho cùng kết quả. */
function advance(state: SampleState, holding: boolean, now: number, models: Models) {
  const t = state.clock.virtual + (now - state.clock.real) * state.clock.speed
  state.clock = { real: now, virtual: t, speed: fastFlag() ? 10 : 1 }
  for (;;) {
    const running = state.runs.filter((run) => run.status === 'RUNNING')
    const next = Math.min(...running.map(endOf))
    if (!(next <= t)) break
    for (const run of running.filter((item) => endOf(item) === next)) {
      run.status = run.outcome
      run.endedAt = next
    }
    state.freeAt = next
    if (!holding) fill(state, next, models)
    const old = state.runs
      .filter((run) => run.endedAt !== null)
      .sort((a, b) => b.endedAt! - a.endedAt!)
      .slice(MAX_ENDED)
    if (old.length) state.runs = state.runs.filter((run) => !old.includes(run))
  }
  return t
}

const eventsOf = (run: SampleRun, t: number) =>
  run.startedAt === null ? [] : liveEvents(run.acts, (run.endedAt ?? t) - run.startedAt, run.origin)

const costOf = (events: { costUsd: number | null }[]) =>
  events.reduce((sum, event) => sum + Math.round((event.costUsd ?? 0) * 1000), 0) / 1000

function view(run: SampleRun, state: SampleState): LiveRun {
  const { real, virtual: t, speed } = state.clock
  const events = eventsOf(run, t)
  const step =
    run.status === 'WAITING' || run.status === 'DONE' ? null : (events.at(-1)?.step ?? 'READ')
  return {
    id: run.id,
    origin: run.origin,
    family: run.family,
    status: run.status,
    step,
    startedAt:
      run.startedAt === null
        ? null
        : new Date(Math.round(real + (run.startedAt - t) / speed)).toISOString(),
    durationMs: run.startedAt === null ? null : Math.round((run.endedAt ?? t) - run.startedAt),
    costUsd: costOf(events),
    canUseBackup:
      run.status === 'RUNNING' && step === 'WRITE' && !run.backup && currentModels().mid !== null,
  }
}

/** Nhật ký của bài người dùng gửi thật: chia đều các việc trong từng bước của `workspaceMock`. */
function demoEvents(run: DemoRun, now: number, control: Control, models: Models) {
  if (run.startedAt > now && run.endedAt === null) return []
  const stepSeconds = DEMO_RUN_MS / stepOrder.length / 1000
  const acts = named(script('smooth', 'USER', run.family ?? 'OTHER'), models)
  const placed = acts.map((act) => {
    const group = acts.filter((other) => other.step === act.step)
    const offset = stepOrder.indexOf(act.step) + group.indexOf(act) / group.length
    return { ...act, t: offset * stepSeconds }
  })
  if (run.status !== 'FAILED') return liveEvents(placed, elapsedOf(run, now), 'USER')
  const seconds = elapsedOf(run, now) / 1000
  const step = control.stopped[run.id] ?? null
  const done = placed.filter((act) => act.t <= seconds && (seconds > 0 || step !== null))
  const last: Act =
    run.failure === 'STOPPED'
      ? adminAct(seconds, step ?? 'READ', step ? 'STOPPED_BY_ADMIN' : 'REMOVED_BY_ADMIN')
      : {
          t: seconds,
          step: done.at(-1)?.step ?? 'READ',
          actor: 'SYSTEM',
          code: 'RUN_FAILED',
          params: {},
          failed: true,
        }
  return liveEvents([...done, last], elapsedOf(run, now), 'USER')
}

const elapsedOf = (run: DemoRun, now: number) => Math.max(0, (run.endedAt ?? now) - run.startedAt)

function demoView(run: DemoRun, now: number, control: Control, models: Models): LiveRun {
  const started = run.startedAt <= (run.endedAt ?? now)
  const status =
    run.failure === 'STOPPED'
      ? 'STOPPED'
      : run.status === 'COMPLETED'
        ? 'DONE'
        : run.status === 'FAILED'
          ? 'FAILED'
          : started
            ? 'RUNNING'
            : 'WAITING'
  const events = demoEvents(run, now, control, models)
  return {
    id: run.id,
    origin: 'USER',
    family: run.family,
    status,
    step:
      status === 'WAITING' || status === 'DONE'
        ? null
        : (run.step ?? events.at(-1)?.step ?? 'READ'),
    startedAt: started ? new Date(run.startedAt).toISOString() : null,
    durationMs: started ? elapsedOf(run, now) : null,
    costUsd: costOf(events),
    // Bước Viết báo cáo của bài demo chỉ hơn một giây, không kịp đổi model.
    canUseBackup: false,
  }
}

/** Các bài đã kết thúc và giờ thật lúc kết thúc, để mocks/notifications.ts suy ra thông báo. */
export function endedRuns(now: number, empty: boolean) {
  if (empty) return []
  const models = currentModels()
  const state = readState(false) ?? initial(now, false, models)
  advance(state, isHolding(readControl()), now, models)
  saveState(state, false)
  const { real, virtual, speed } = state.clock
  const samples = state.runs.flatMap(({ id, origin, status, endedAt }) =>
    endedAt === null ? [] : [{ id, origin, status, at: real + (endedAt - virtual) / speed }],
  )
  const demos = demoRuns(now).flatMap(({ id, status, failure, endedAt }) =>
    endedAt === null
      ? []
      : [
          {
            id,
            origin: 'USER' as const,
            status:
              failure === 'STOPPED'
                ? ('STOPPED' as const)
                : status === 'FAILED'
                  ? ('FAILED' as const)
                  : ('DONE' as const),
            at: endedAt,
          },
        ],
  )
  return [...samples, ...demos]
}

export function liveRequest(
  method: string,
  url: URL,
  body: Record<string, unknown>,
  user: Me,
  now = Date.now(),
  empty = false,
): Response {
  if (failing(method === 'GET' ? 'live' : 'live-action')) return unavailable()
  const models = currentModels()
  const control = readControl()
  const state = readState(empty) ?? initial(now, empty, models)
  const t = empty ? now : advance(state, isHolding(control), now, models)
  const demos = () => (empty ? [] : demoRuns(now))
  const save = () => {
    saveState(state, empty)
    saveControl(control)
  }
  const answer = () => {
    const samples = state.runs.map((run) => ({ row: view(run, state), end: run.endedAt }))
    // Mốc kết thúc của bài mẫu tính theo đồng hồ mẫu, đổi về giờ thật để xếp chung với bài demo.
    const { real, virtual, speed } = state.clock
    const all = [
      ...samples.map(({ row, end }) => ({
        row,
        end: end === null ? 0 : real + (end - virtual) / speed,
      })),
      ...demos().map((run) => ({
        row: demoView(run, now, control, models),
        end: run.endedAt ?? 0,
      })),
    ]
    const rows = (status: LiveRun['status']) =>
      all.filter(({ row }) => row.status === status).map(({ row }) => row)
    const place = (id: string) => {
      const index = control.first.indexOf(id)
      return index < 0 ? Infinity : index
    }
    const live: AdminLive = {
      holding: isHolding(control),
      maxConcurrent: MAX_CONCURRENT,
      running: rows('RUNNING'),
      waiting: rows('WAITING').sort((a, b) =>
        place(a.id) < place(b.id) ? -1 : place(a.id) > place(b.id) ? 1 : 0,
      ),
      ended: all
        .filter(({ row }) => row.status !== 'RUNNING' && row.status !== 'WAITING')
        .sort((a, b) => b.end - a.end)
        .slice(0, MAX_ENDED)
        .map(({ row }) => row),
    }
    return ok(live)
  }
  const done = (action: Control['log'][number]['action'], runId: string | null) => {
    control.log.push({
      id: `live-action-${control.log.length + 1}`,
      at: new Date(now).toISOString(),
      by: user.email,
      action,
      runId,
    })
    save()
    return answer()
  }
  const finished = () => fail(409, 'RUN_FINISHED', 'The run has already changed state')

  if (url.pathname === '/api/admin/live' && method === 'GET') {
    save()
    return answer()
  }

  if (url.pathname === '/api/admin/live/hold' && method === 'POST') {
    if (typeof body.holding !== 'boolean')
      return fail(400, 'VALIDATION_FAILED', 'Invalid data', [
        { field: 'holding', message: 'must be true or false' },
      ])
    if (body.holding === isHolding(control)) return answer()
    if (body.holding) control.holds.push({ from: now, to: null })
    else {
      control.holds.at(-1)!.to = now
      if (!empty) fill(state, t, models)
    }
    return done(body.holding ? 'HOLD' : 'RELEASE', null)
  }

  const [, id, part] =
    /^\/api\/admin\/live\/([^/]+)\/(events|stop|use-backup|move-first)$/.exec(url.pathname) ?? []
  const run = state.runs.find((item) => item.id === id)
  const demo = demos().find((item) => item.id === id)
  if (!id || (part === 'events') !== (method === 'GET') || (!run && !demo))
    return fail(404, 'NOT_FOUND', 'Run not found')

  if (part === 'events') {
    const after = Number(url.searchParams.get('after') ?? 0) || 0
    const events = run ? eventsOf(run, t) : demoEvents(demo!, now, control, models)
    save()
    return ok({ items: events.filter((event) => event.seq > after) })
  }

  const row = run ? view(run, state) : demoView(demo!, now, control, models)
  if (part === 'stop') {
    if (row.status !== 'RUNNING' && row.status !== 'WAITING') return finished()
    if (run) {
      stopRun(run, t, row.step)
      if (row.status === 'RUNNING' && !isHolding(control)) fill(state, t, models)
    } else {
      if (stopDemoAnalysis(id, now) !== 'STOPPED') return finished()
      control.stopped[id] = row.status === 'WAITING' ? null : row.step
    }
    return done(row.status === 'WAITING' ? 'REMOVE' : 'STOP', id)
  }
  if (part === 'use-backup') {
    if (!run || !row.canUseBackup) return finished()
    const seconds = (t - run.startedAt!) / 1000
    run.acts = [
      ...run.acts.filter((act) => act.t <= seconds),
      adminAct(seconds, 'WRITE', 'BACKUP_BY_ADMIN'),
      ...named(writing(seconds + 1, 'mid'), models),
    ]
    run.seconds = secondsOf(run.acts)
    run.outcome = 'DONE'
    run.backup = true
    return done('BACKUP', id)
  }
  if (row.status !== 'WAITING') return finished()
  control.first = [id, ...control.first.filter((item) => item !== id)].slice(0, 20)
  if (run) state.runs = [run, ...state.runs.filter((item) => item !== run)]
  return done('MOVE_FIRST', id)
}
