import { memo } from "react"
import { MagnifyingGlassIcon } from "@/components/icons/heroicons"

interface ClientesSearchProps {
    search: string
    onSearchChange: (value: string) => void
}

function ClientesSearchComponent({ search, onSearchChange }: ClientesSearchProps) {
    return (
        <div className="relative w-full">
            <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
                type="text"
                placeholder="Buscar por nombre, documento o telefono..."
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                className="h-11 w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
            />
        </div>
    )
}

export const ClientesSearch = memo(ClientesSearchComponent)
