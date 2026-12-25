import { useState } from 'react'
import { LoaderCircle, Pause, Play, Plug, RotateCw } from 'lucide-react'
import { Bad, None } from '@/components/common/Feedback'
import { Title } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { ReadError } from '@/components/common/ReadError'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import { AdminBack } from '@/features/admin/components/AdminLink'
import { AdminLoading } from '@/features/admin/components/AdminLoading'
import { useAdminContent } from '@/features/admin/content'
import { getProvider, resumeProvider, testConnection } from '@/features/admin/services/adminApi'
import { useLanguage } from '@/hooks/useLanguage'
import { useResource } from '@/hooks/useResource'
import { ApiError } from '@/services/api/errors'
import type { ConnectionResult, ProblemCode, ProviderDetail } from '@/types/provider.types'
import { useProviderCopy } from './content'
import { stamp } from './fields'
import { KeyDialog, PauseDialog } from './ProviderDialogs'
import { useResumeRefresh } from './useResumeRefresh'
import { ProviderEditor } from './ProviderEditor'
import { ProviderStatus } from './ProviderStatus'

const notice = 'rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10'

export function ProviderPage({ id }: { id: string }) {
  const t = useProviderCopy()
  const lang = useLanguage()
  const admin = useAdminContent()
  const { SAMPLE_LABEL } = useSiteContent()
  const { data, status, refreshing, error, reload, replace } = useResource(() => getProvider(id))
  const [message, setMessage] = useState<string>()
  const [result, setResult] = useState<'busy' | 'failed' | ConnectionResult>()
  const [dialog, setDialog] = useState<'key' | 'pause'>()
  const [resuming, setResuming] = useState(false)
  const busy = result === 'busy' || resuming
  const missing = !data && error instanceof ApiError && error.status === 404
  const provider = missing ? undefined : data
  useResumeRefresh(provider ? [provider] : [], refresh)
  const paused = provider?.status === 'PAUSED'
  function done(updated: ProviderDetail, text: string) {
    replace(updated)
    setDialog(undefined)
    setMessage(text)
    setResult(undefined)
  }
  async function resume() {
    if (!provider || busy) return
    setResuming(true)
    setResult(undefined)
    setMessage(undefined)
    try {
      done(await resumeProvider(provider.id), t.resumed)
    } catch {
      setMessage(t.resumeFailed)
    } finally {
      setResuming(false)
    }
  }
  const sameProblem =
    typeof result === 'object' &&
    !result.ok &&
    !!provider?.problem &&
    provider.problem.code === result.code
  function reason(code: ProblemCode) {
    if (!provider) return t.failed
    return code === 'TIMEOUT'
      ? t.problem.TIMEOUT(provider.config.limits.timeoutSeconds)
      : t.problem[code]
  }
  async function check() {
    if (!provider || busy) return
    setMessage(undefined)
    setResult('busy')
    try {
      setResult(await testConnection(provider.id))
      reload()
    } catch {
      setResult('failed')
    }
  }
  function refresh() {
    setMessage(undefined)
    setResult(undefined)
    reload()
  }
  return (
    <div className="flex shrink-0 flex-col gap-4">
      {__MOCK_API__ && (
        <p role="note" className="text-xs text-ink-muted">
          {SAMPLE_LABEL}
        </p>
      )}
      <AdminBack page="adminProvider" />
      <Title
        key={provider?.id}
        title={provider ? t.names[provider.id] : admin.provider}
        note={
          provider && (
            <>
              {t.uses[provider.id]} · <ProviderStatus provider={provider} />
            </>
          )
        }
        side={
          provider && (
            <div className="grid gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  type="button"
                  aria-describedby="test-cost"
                  disabled={
                    busy ||
                    refreshing ||
                    provider.status === 'PAUSED' ||
                    provider.status === 'NOT_CONFIGURED'
                  }
                  onClick={check}
                >
                  {result === 'busy' ? (
                    <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
                  ) : (
                    <Plug aria-hidden />
                  )}
                  {t.test}
                </Button>
                <Button
                  variant={paused ? 'default' : 'outline'}
                  disabled={busy || refreshing || provider.status === 'NOT_CONFIGURED'}
                  onClick={() => (paused ? void resume() : setDialog('pause'))}
                >
                  {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
                  {paused ? t.resume : t.pause}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label={admin.reload}
                  disabled={busy || refreshing}
                  onClick={refresh}
                >
                  <RotateCw aria-hidden className={refreshing ? 'motion-safe:animate-spin' : ''} />
                </Button>
              </div>
              <span id="test-cost" className="text-xs text-ink-muted">
                {t.cost}
              </span>
            </div>
          )
        }
      />
      {status === 'loading' && <AdminLoading spans={['', '']} />}
      {missing ? (
        <Panel title={t.missing}>
          <None>{t.unknown}</None>
        </Panel>
      ) : (
        error !== undefined && <ReadError error={error} reload={refresh} />
      )}
      {provider && (
        <>
          {provider.problem && !sameProblem && (
            <p className={notice}>
              <Bad>
                {reason(provider.problem.code)} {t.latest} {stamp(provider.problem.at, lang)}.
              </Bad>
            </p>
          )}
          <div role="status" aria-atomic="true" className={result || message ? notice : 'sr-only'}>
            {message ??
              (result === 'busy' ? (
                t.busy
              ) : result === 'failed' ? (
                <Bad>{t.failed}</Bad>
              ) : (
                result &&
                (result.ok && result.latencyMs !== null ? (
                  t.ok(result.latencyMs)
                ) : (
                  <Bad>
                    {result.code ? reason(result.code) : t.failed}
                    {sameProblem &&
                      provider.problem &&
                      ' ' + t.latest + ' ' + stamp(provider.problem.at, lang) + '.'}
                  </Bad>
                ))
              ))}
          </div>
          {dialog === 'pause' && (
            <PauseDialog id={provider.id} onClose={() => setDialog(undefined)} onDone={done} />
          )}
          {dialog === 'key' && (
            <KeyDialog
              id={provider.id}
              onClose={() => {
                setDialog(undefined)
                reload()
              }}
              onDone={done}
            />
          )}
          <ProviderEditor
            onKey={() => setDialog('key')}
            provider={provider}
            replace={replace}
            notify={(msg) => {
              setMessage(msg)
              if (result !== 'busy') setResult(undefined)
            }}
          />
        </>
      )}
    </div>
  )
}
