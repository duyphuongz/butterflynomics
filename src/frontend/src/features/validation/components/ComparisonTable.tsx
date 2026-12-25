import { Chip } from '@/components/common/Feedback'
import { Term } from '@/components/common/WorkspaceTerm'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useValidationContent } from '@/features/validation/content'
import { decimal, share } from '@/features/validation/format'
import type { MethodId, ValidationPeriod } from '@/types/validation.types'

/** Thứ tự cố định, không xếp theo kết quả. */
const ORDER: MethodId[] = ['SYSTEM', 'INDUSTRY', 'SINGLE_FACTOR', 'BFS', 'LLM', 'RANDOM']

const PAD = 'px-2 py-2.5 first:pl-4 last:pr-4'
const CELL = `${PAD} whitespace-normal [overflow-wrap:anywhere]`
// Cột số không bẻ chữ: tên cột và số giữ nguyên, cột tên cách nhận phần còn lại.
const NUMBER = `${PAD} w-[22%] text-end align-top whitespace-nowrap tabular-nums`

export function ComparisonTable({
  methods,
  caption,
}: {
  methods: ValidationPeriod['methods']
  caption: string
}) {
  const t = useValidationContent()
  const number = (value: number | null | undefined, format: (n: number) => string) =>
    value == null ? <span className="text-xs text-ink-muted">{t.unavailable}</span> : format(value)
  return (
    <Table>
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead scope="col" className={CELL}>
            {t.method}
          </TableHead>
          <TableHead scope="col" className={NUMBER}>
            <Term label={t.spearman} hint={t.terms.spearman} />
          </TableHead>
          <TableHead scope="col" className={NUMBER}>
            <Term label={t.precision} hint={t.terms.precision} />
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ORDER.map((id) => {
          const row = methods.find((m) => m.id === id)
          const system = id === 'SYSTEM'
          return (
            <TableRow key={id} className={system ? 'bg-foreground/5 font-semibold' : ''}>
              <TableHead scope="row" className={`${CELL} ${system ? '' : 'font-normal'}`}>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {t.methods[id]}
                  {id === 'SINGLE_FACTOR' && <Chip>{t.baselineMark}</Chip>}
                </span>
                {id === 'LLM' && (
                  <span className="mt-0.5 block text-xs font-normal text-ink-muted">
                    {t.llmNote}
                  </span>
                )}
              </TableHead>
              <TableCell className={NUMBER}>{number(row?.spearman, decimal)}</TableCell>
              <TableCell className={NUMBER}>{number(row?.precisionAt10, share)}</TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
