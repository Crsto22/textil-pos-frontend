import { memo } from "react"
import { MagnifyingGlassIcon } from "@/components/icons/heroicons"

interface SucursalesSearchProps {
  search: string
  onSearchChange: (value: string) => void
}

function SucursalesSearchComponent({
  search,
  onSearchChange,
}: SucursalesSearchProps) {
  return (
    <div className="relative w-full">
      <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="text"
        placeholder="Buscar por nombre de sucursal..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        className="w-full rounded-lg border bg-background py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
      />
    </div>
  )
}

export const SucursalesSearch = memo(SucursalesSearchComponent)
