import { Kbd, KbdGroup } from '@/components/ui/kbd'
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useWorkspaceContent } from '@/features/workspace/content'

export function CustomSidebarTrigger() {
  const { workspace } = useWorkspaceContent()
  const { isMobile, open, openMobile } = useSidebar()
  const expanded = isMobile ? openMobile : open
  const label = expanded ? workspace.nav.closeSidebar : workspace.nav.openSidebar
  const trigger = (
    <SidebarTrigger
      aria-expanded={expanded}
      aria-label={label}
      className="size-8 shrink-0 rounded-lg"
    />
  )

  if (isMobile) return trigger

  return (
    <Tooltip delayDuration={1000}>
      <TooltipTrigger asChild>{trigger}</TooltipTrigger>
      <TooltipContent className="px-2 py-1" side="right">
        {label}{' '}
        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <Kbd>b</Kbd>
        </KbdGroup>
      </TooltipContent>
    </Tooltip>
  )
}
