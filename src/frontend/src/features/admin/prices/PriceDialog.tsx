import { useId, useState } from 'react'
import { Bad } from '@/components/common/Feedback'
import { Field } from '@/components/common/Field'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { adminDate, usd } from '@/features/admin/format'
import { useLanguage } from '@/hooks/useLanguage'
import type { PriceRow, PricesData } from '@/types/price.types'
import { savePrice } from './api'
import { modelNames, pricesContent } from './content'
import { isUnused, nextMonth, parseMoney, today, weekCost } from './format'
import { useSave } from './useSave'

type Props = {
  row: PriceRow
  onClose: () => void
  onDone: (data: PricesData, text: string) => void
}

export function PriceDialog({ row, onClose, onDone }: Props) {
  const language = useLanguage()
  const t = pricesContent[language]
  const name = modelNames[language][row.model] ?? row.model
  const dateId = useId()
  const [input, setInput] = useState(row.price ? String(row.price.inputUsd) : '')
  const [output, setOutput] = useState(row.price ? String(row.price.outputUsd) : '')
  const [when, setWhen] = useState('now')
  const from = when === 'now' ? today() : nextMonth()
  const { busy, failed, save } = useSave((data) =>
    onDone(data, t.savedPrice(name, adminDate(from, language, true))),
  )

  const inputUsd = parseMoney(input)
  const outputUsd = parseMoney(output)
  const next = inputUsd !== null && outputUsd !== null ? { inputUsd, outputUsd } : null
  const same = row.price?.inputUsd === inputUsd && row.price?.outputUsd === outputUsd && !row.next
  const after = next && usd(weekCost(row, next))

  function estimate() {
    if (isUnused(row)) return t.noUsage
    if (!row.price) return after ? t.costNow(after) : t.enterToEstimate
    const before = usd(weekCost(row, row.price))
    return !after || same ? t.costNow(before) : t.estimate(before, after)
  }

  return (
    <Modal title={t.editPrice(name)} about={t.priceAbout} onClose={onClose} busy={busy}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (next && !same)
            void save(() => savePrice(row.model, next.inputUsd, next.outputUsd, from))
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.input} error={input && inputUsd === null ? t.invalid : undefined}>
            {(props) => (
              <Input
                {...props}
                inputMode="decimal"
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />
            )}
          </Field>
          <Field label={t.output} error={output && outputUsd === null ? t.invalid : undefined}>
            {(props) => (
              <Input
                {...props}
                inputMode="decimal"
                value={output}
                onChange={(event) => setOutput(event.target.value)}
              />
            )}
          </Field>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={dateId} className="font-medium">
            {t.from}
          </label>
          <Select value={when} onValueChange={setWhen}>
            <SelectTrigger id={dateId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="now">{t.now}</SelectItem>
              <SelectItem value="next">
                {t.next}, {adminDate(nextMonth(), language, true)}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="rounded-lg border p-3">
          <p>{estimate()}</p>
          <p className="mt-1 text-xs text-ink-muted">{t.previous}</p>
        </div>
        {failed && (
          <p role="alert">
            <Bad>{t.saveError}</Bad>
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
            {t.cancel}
          </Button>
          <Button type="submit" disabled={busy || !next || same}>
            {t.save}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
