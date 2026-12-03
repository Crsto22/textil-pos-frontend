import { memo } from "react"
import { ArrowPathIcon, EyeIcon, PlusIcon } from "@/components/icons/heroicons"

interface ComprobantesHeaderProps {
  canManage: boolean
  onOpenCreate: () => void
  onRefresh?: () => void
}

function ComprobantesHeaderComponent({
  canManage,
  onOpenCreate,
  onRefresh,
}: ComprobantesHeaderProps) {
  const refreshBtn = onRefresh ? (
    <button
      type="button"
      onClick={onRefresh}
      className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-card px-3 text-muted-foreground transition-colors hover:bg-muted"
      title="Recargar lista"
    >
      <ArrowPathIcon className="h-4 w-4" />
    </button>
  ) : null

  if (!canManage) {
    return (
      <div className="flex items-center gap-2">
        {refreshBtn}
        <div className="inline-flex items-center gap-2 rounded-lg border border-brand-line bg-brand-surface px-3 py-2 text-sm font-medium text-brand-ink dark:border-brand-accent/40 dark:bg-brand-surface/30 dark:text-brand-ink">
          <EyeIcon className="h-4 w-4" />
          Modo consulta
        </div>
      </div>
    )
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      {refreshBtn}
      <button
        onClick={onOpenCreate}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand sm:w-auto"
      >
        <PlusIcon className="h-4 w-4" />
        Nueva Configuracion
      </button>
    </div>
  )
}

export const ComprobantesHeader = memo(ComprobantesHeaderComponent)
