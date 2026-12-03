import { memo } from "react"
import { PlusIcon } from "@/components/icons/heroicons"

interface TallasHeaderProps {
  onOpenCreate: () => void
}

function TallasHeaderComponent({ onOpenCreate }: TallasHeaderProps) {
  return (
    <div className="shrink-0">
      <button
        onClick={onOpenCreate}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand sm:w-auto"
      >
        <PlusIcon className="h-4 w-4" />
        Nueva Talla
      </button>
    </div>
  )
}

export const TallasHeader = memo(TallasHeaderComponent)
