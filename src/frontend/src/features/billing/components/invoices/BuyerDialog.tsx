import { useRef, useState } from 'react'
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
import { ApiError } from '@/services/api/errors'
import type { Buyer } from '@/types/billing.types'
import { saveBuyer } from '../../services/billingApi'
import { useInvoicesContent } from './content'

type Key = 'name' | 'email' | 'taxId' | 'address'
const keys: Key[] = ['name', 'email', 'taxId', 'address']
export function BuyerDialog({
  buyer,
  onClose,
  onDone,
}: {
  buyer: Buyer
  onClose: () => void
  onDone: (buyer: Buyer) => void
}) {
  const t = useInvoicesContent()
  const [value, setValue] = useState(buyer)
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({})
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  const company = value.kind === 'COMPANY'
  const same = JSON.stringify(value) === JSON.stringify(buyer)
  function focusFirst(next: Partial<Record<Key, string>>) {
    const first = keys.find((key) => next[key])
    if (first) window.setTimeout(() => document.getElementById(`buyer-${first}`)?.focus(), 0)
  }
  async function submit() {
    const next: Partial<Record<Key, string>> = {}
    if (!value.name.trim()) next.name = t.nameError
    if (!/^\S+@\S+\.\S+$/.test(value.email)) next.email = t.emailError
    if (company && !/^\d{10}(-\d{3})?$/.test(value.taxId)) next.taxId = t.taxError
    if (company && !value.address.trim()) next.address = t.addressError
    setErrors(next)
    if (Object.keys(next).length) {
      focusFirst(next)
      return
    }
    if (sending.current || same) return
    sending.current = true
    setBusy(true)
    setFailed(false)
    try {
      onDone(await saveBuyer(company ? value : { ...value, taxId: '', address: '' }))
    } catch (error) {
      const issues: Partial<Record<Key, string>> = {}
      if (error instanceof ApiError && error.status === 400) {
        for (const issue of error.details)
          if (keys.includes(issue.field as Key))
            issues[issue.field as Key] = {
              name: t.nameError,
              email: t.emailError,
              taxId: t.taxError,
              address: t.addressError,
            }[issue.field as Key]
      }
      if (Object.keys(issues).length) {
        setErrors(issues)
        focusFirst(issues)
      } else setFailed(true)
    } finally {
      sending.current = false
      setBusy(false)
    }
  }
  function field(key: Key, label: string) {
    return (
      <Field id={`buyer-${key}`} label={label} error={errors[key]}>
        {(props) => (
          <Input
            {...props}
            value={value[key]}
            onChange={(event) => {
              setValue({ ...value, [key]: event.target.value })
              setErrors((old) => ({ ...old, [key]: undefined }))
            }}
          />
        )}
      </Field>
    )
  }
  return (
    <Modal title={t.buyer} about={t.buyerAbout} onClose={onClose} busy={busy}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <Field label={t.issuedTo}>
          {(props) => (
            <Select
              value={value.kind}
              onValueChange={(kind: 'PERSON' | 'COMPANY') => {
                setValue({ ...value, kind })
                setErrors({})
              }}
            >
              <SelectTrigger {...props} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="PERSON">{t.person}</SelectItem>
                <SelectItem value="COMPANY">{t.company}</SelectItem>
              </SelectContent>
            </Select>
          )}
        </Field>
        {field('name', company ? t.companyName : t.personName)}
        {field('email', t.email)}
        {company && (
          <>
            {field('taxId', t.taxId)}
            {field('address', t.address)}
          </>
        )}
        {failed && (
          <p role="alert">
            <Bad>{t.saveError}</Bad>
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
            {t.cancel}
          </Button>
          <Button type="submit" disabled={busy || same}>
            {t.save}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
