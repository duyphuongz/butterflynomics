import type { ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/config/siteContent'
import { Changes, type Change } from './Changes'
import { Modal } from './Modal'

export function Review({
  list,
  notes = [],
  about,
  onClose,
  onSave,
  saving = false,
  disabled = false,
  children,
}: {
  list: Change[]
  notes?: string[]
  about: string
  onClose: () => void
  onSave: () => void
  saving?: boolean
  disabled?: boolean
  children?: ReactNode
}) {
  const { edit } = useSiteContent()
  return (
    <Modal
      busy={saving}
      title={edit.review(list.length)}
      about={about}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
            {edit.back}
          </Button>
          <Button type="button" disabled={saving || disabled || !list.length} onClick={onSave}>
            {edit.save}
          </Button>
        </>
      }
    >
      <Changes list={list} />
      {notes.length > 0 && (
        <div className="rounded-lg border p-3">
          <h3 className="flex items-center gap-1.5 font-medium">
            <CircleAlert aria-hidden className="size-4 dark:text-caution" />
            {edit.warning}
          </h3>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}
      {children}
    </Modal>
  )
}
