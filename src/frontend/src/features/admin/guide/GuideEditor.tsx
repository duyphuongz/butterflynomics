import { useState } from 'react'
import { FlaskConical, Text } from 'lucide-react'
import { LeaveDialog } from '@/components/common/LeaveDialog'
import { Modal } from '@/components/common/Modal'
import { Back, Title } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/config/appConfig'
import { useSiteContent } from '@/config/siteContent'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import type { Guide, GuideDetail, GuideFamily, GuideTask, GuideVersion } from '@/types/guide.types'
import { Choice } from './Choice'
import { ConflictDialog } from './ConflictDialog'
import { useGuideContent } from './content'
import { changedFields, fieldId, overLimit, type FieldKey } from './draft'
import { Examples } from './Examples'
import { FamilyButtons } from './FamilyButtons'
import { GuideField } from './GuideField'
import { PromptDialog } from './PromptDialog'
import { PublishDialog } from './PublishDialog'
import { Rules } from './Rules'
import { guideFamilies, guideLengths, guideReaders, taskShape } from './tasks'
import { TestPanel } from './TestPanel'
import { useGuideTest } from './useGuideTest'
import { Versions } from './Versions'
import { WarningList } from './WarningList'
import { findWarnings } from './warnings'

/** ids: khóa ổn định của từng dòng ví dụ, để xóa dòng giữa không lẫn ô. */
type Draft = { guide: Guide; ids: number[] }

const draftOf = (guide: Guide): Draft => ({
  guide: structuredClone(guide),
  ids: guide.examples.map((_, i) => i),
})

export function GuideEditor({
  task,
  detail,
  replace,
}: {
  task: GuideTask
  detail: GuideDetail
  replace: (detail: GuideDetail) => void
}) {
  const t = useGuideContent()
  const { edit } = useSiteContent()
  const copy = t.tasks[task]
  const shape = taskShape[task]
  const base = (detail.versions.find((v) => v.version === detail.current) ?? detail.versions[0])
    .guide
  // Bản đang sửa chỉ nằm trong bộ nhớ của trang. Chưa sửa gì thì hiện bản đang dùng.
  const [edits, setEdits] = useState<Draft>()
  const [family, setFamily] = useState<GuideFamily>(guideFamilies[0])
  const [prompt, setPrompt] = useState(false)
  const [dialog, setDialog] = useState<'publish' | 'conflict'>()
  /** Phiên bản vừa bấm "Dùng lại": nhiều bản giống nhau thì ghi đúng bản này. */
  const [picked, setPicked] = useState<number>()
  const [overwrite, setOverwrite] = useState<GuideVersion>()
  const [notice, setNotice] = useState('')
  const test = useGuideTest(task)
  const draft = edits ?? draftOf(base)
  const { guide } = draft
  const count = changedFields(task, base, guide).length
  const blocker = useUnsavedChanges(count > 0)
  const over = overLimit(task, guide)

  const same = (other: Guide) => changedFields(task, other, guide).length === 0
  const older = count ? detail.versions.filter((v) => same(v.guide)) : []
  const restoredFrom = (older.find((v) => v.version === picked) ?? older[0])?.version
  const { run } = test
  const tested = !!run && same(run.guide)
  const ready = !over.length && (restoredFrom !== undefined || tested)
  /** Lần chạy thử cho thấy máy chủ đang dùng bản mới hơn trang. */
  const newer = run && run.result.current.version > detail.current ? run.result.current.version : 0
  const status = over.length
    ? t.publish.status.overLimit
    : restoredFrom !== undefined
      ? t.publish.status.restore(restoredFrom)
      : tested
        ? t.publish.status.tested
        : run
          ? t.publish.status.stale
          : t.publish.status.untested

  const change = (part: Partial<Guide>, ids = draft.ids) => {
    setNotice('')
    setEdits({ guide: { ...guide, ...part }, ids })
  }
  const focusTitle = () => window.requestAnimationFrame(() => document.querySelector('h1')?.focus())

  function goTo(field: FieldKey) {
    setPrompt(false)
    if (field.startsWith('family.')) setFamily(field.slice('family.'.length) as GuideFamily)
    // Đợi hộp thoại đóng và loại tin được hiện rồi mới chuyển focus.
    window.requestAnimationFrame(() => document.getElementById(fieldId(field))?.focus())
  }
  function discard() {
    setEdits(undefined)
    setPicked(undefined)
    setNotice('')
    document.querySelector('h1')?.focus()
  }
  function load(version: GuideVersion) {
    setOverwrite(undefined)
    setEdits(draftOf(version.guide))
    setPicked(version.version)
    setNotice(t.versions.loaded(version.version))
    focusTitle()
  }
  function saved(version: GuideVersion) {
    replace({ ...detail, current: version.version, versions: [version, ...detail.versions] })
    setDialog(undefined)
    setEdits(undefined)
    setPicked(undefined)
    test.clear()
    const done = task === 'WRITE_REPORT' ? t.publish.savedReport : t.publish.saved
    setNotice(done(version.version))
    focusTitle()
  }
  function continueOn(latest: GuideDetail, next: Guide) {
    const fresh = latest.versions.find((v) => v.version === latest.current)!.guide
    replace(latest)
    setEdits(changedFields(task, fresh, next).length ? draftOf(next) : undefined)
    setDialog(undefined)
    setNotice(t.conflict.kept(latest.current))
    focusTitle()
  }
  function untested() {
    setDialog(undefined)
    test.clear()
    setNotice(t.publish.untested)
    focusTitle()
  }

  return (
    <>
      <Back to={ROUTES.adminGuide}>{t.title}</Back>
      <Title
        title={copy.name}
        note={copy.about + ' · ' + t.inUse(detail.current)}
        side={
          <Button type="button" variant="outline" onClick={() => setPrompt(true)}>
            <Text aria-hidden />
            {t.viewPrompt}
          </Button>
        }
      />
      <div role="status" className="empty:hidden">
        {notice && (
          <p className="rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">{notice}</p>
        )}
        {newer > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">
            <p>{t.conflict.notice(newer)}</p>
            <Button type="button" size="sm" variant="outline" onClick={() => setDialog('conflict')}>
              {t.conflict.look}
            </Button>
          </div>
        )}
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <Panel title={t.main} note={t.mainNote}>
            <div className="p-4">
              <GuideField
                hideLabel
                field="main"
                label={t.main}
                value={guide.main}
                onChange={(main) => change({ main })}
              />
            </div>
          </Panel>
          {shape.families && (
            <Panel title={t.familiesTitle} note={t.familiesNote}>
              <div className="px-4 pt-3">
                <FamilyButtons
                  value={family}
                  onChange={setFamily}
                  marked={guideFamilies.filter((name) => over.includes('family.' + name))}
                />
              </div>
              <div className="p-4">
                <GuideField
                  key={family}
                  hideLabel
                  field={'family.' + family}
                  label={t.familyLabel(t.familyNames[family])}
                  value={guide.families[family] ?? ''}
                  onChange={(value) => change({ families: { ...guide.families, [family]: value } })}
                />
              </div>
            </Panel>
          )}
          {shape.items.length > 0 && (
            <Panel title={copy.itemsTitle} note={copy.itemsNote}>
              <div className="grid gap-4 p-4">
                {shape.items.map((item) => (
                  <GuideField
                    key={item}
                    short
                    row
                    field={'item.' + item}
                    label={copy.items[item]}
                    value={guide.items[item] ?? ''}
                    onChange={(value) => change({ items: { ...guide.items, [item]: value } })}
                  />
                ))}
              </div>
            </Panel>
          )}
          {shape.style && (
            <Panel title={t.style}>
              <div className="grid gap-4 p-4">
                <Choice
                  legend={t.reader}
                  name="guide-reader"
                  value={guide.reader}
                  options={guideReaders.map((value) => ({ value, label: t.readers[value] }))}
                  onChange={(reader) => change({ reader })}
                />
                <Choice
                  legend={t.length}
                  name="guide-length"
                  value={guide.length}
                  options={guideLengths.map((value) => ({ value, label: t.lengths[value] }))}
                  onChange={(length) => change({ length })}
                />
              </div>
            </Panel>
          )}
          <Examples
            rows={guide.examples.map((example, i) => ({ ...example, id: draft.ids[i] }))}
            onChange={(rows) =>
              change(
                { examples: rows.map(({ good, bad }) => ({ good, bad })) },
                rows.map((row) => row.id),
              )
            }
          />
        </div>
        <div className="grid min-w-0 gap-4">
          <TestPanel
            task={task}
            test={test}
            guide={guide}
            usage={detail.usage}
            stale={!!run && !tested}
            over={over.length > 0}
          />
          <WarningList task={task} list={findWarnings(task, guide)} onGoTo={goTo} />
          <Versions
            task={task}
            current={detail.current}
            versions={detail.versions}
            onReuse={(version) => (count > 0 ? setOverwrite(version) : load(version))}
          />
          <Rules rules={detail.rules} />
        </div>
      </div>
      {count > 0 && (
        <div className="sticky bottom-0 z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl bg-popover px-4 py-3 shadow-lg ring-1 ring-foreground/15">
          <p role="status" className="min-w-0">
            <span className="font-medium">{t.changed(count)}</span>
            <span id="guide-bar-status" className="block text-xs">
              {status}
            </span>
            <span className="block text-xs text-ink-muted">{t.unsaved}</span>
          </p>
          {/* Ở 375px ba nút phải đứng một hàng để thanh không che quá nửa màn. */}
          <div className="flex flex-wrap gap-1 sm:gap-2">
            <Button type="button" variant="ghost" className="max-sm:px-1.5" onClick={discard}>
              {t.discard}
            </Button>
            {!ready && (
              <Button
                type="button"
                variant="outline"
                disabled={test.busy || over.length > 0}
                onClick={() => test.start(guide)}
              >
                <FlaskConical aria-hidden className="max-sm:hidden" />
                {t.test.run}
              </Button>
            )}
            <Button
              type="button"
              disabled={!ready}
              aria-describedby="guide-bar-status"
              onClick={() => setDialog('publish')}
            >
              {t.publish.action}
            </Button>
          </div>
        </div>
      )}
      {prompt && (
        <PromptDialog
          task={task}
          guide={guide}
          initialFamily={family}
          onClose={() => setPrompt(false)}
          onGoTo={goTo}
        />
      )}
      {dialog === 'publish' && ready && (
        <PublishDialog
          task={task}
          detail={detail}
          base={base}
          guide={guide}
          proof={restoredFrom !== undefined ? { restoredFrom } : { testId: run!.result.testId }}
          onClose={() => setDialog(undefined)}
          onSaved={saved}
          onConflict={() => setDialog('conflict')}
          onUntested={untested}
        />
      )}
      {dialog === 'conflict' && (
        <ConflictDialog
          task={task}
          base={base}
          guide={guide}
          restoring={restoredFrom !== undefined}
          onClose={() => setDialog(undefined)}
          onContinue={continueOn}
        />
      )}
      {overwrite && (
        <Modal
          title={t.versions.reuseTitle(overwrite.version)}
          about={t.versions.reuseAbout}
          onClose={() => setOverwrite(undefined)}
        >
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOverwrite(undefined)}>
              {edit.back}
            </Button>
            <Button type="button" variant="destructive" onClick={() => load(overwrite)}>
              {t.versions.overwrite}
            </Button>
          </div>
        </Modal>
      )}
      <LeaveDialog blocker={blocker} />
    </>
  )
}
