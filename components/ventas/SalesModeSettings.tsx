"use client"

import { useCallback, useSyncExternalStore, useState, type ComponentType } from "react"
import {
  BoltIcon,
  CheckCircleIcon,
  Cog6ToothIcon,
  Squares2X2Icon,
} from "@/components/icons/heroicons"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { SalesSelectionMode } from "@/lib/catalog-view"
import { cn } from "@/lib/utils"

interface SalesModeSettingsProps {
  value: SalesSelectionMode
  onChange: (value: SalesSelectionMode) => void
}

interface SalesModeOption {
  value: SalesSelectionMode
  label: string
  description: string
  Icon: ComponentType<{ className?: string }>
}

const HINT_STORAGE_KEY = "textil-pos:salesModeHintSeen"
const HINT_EVENT_NAME = "salesModeHintSeenChanged"

function readHintSeen() {
  if (typeof window === "undefined") return true

  try {
    return window.localStorage.getItem(HINT_STORAGE_KEY) === "1"
  } catch {
    return true
  }
}

function subscribeHint(callback: () => void) {
  window.addEventListener("storage", callback)
  window.addEventListener(HINT_EVENT_NAME, callback)

  return () => {
    window.removeEventListener("storage", callback)
    window.removeEventListener(HINT_EVENT_NAME, callback)
  }
}

function useHintSeen() {
  return useSyncExternalStore(subscribeHint, readHintSeen, () => true)
}

const OPTIONS: SalesModeOption[] = [
  {
    value: "clasico",
    label: "Modo clásico",
    description: "Toca la card para abrir el detalle y elegir la cantidad.",
    Icon: Squares2X2Icon,
  },
  {
    value: "rapido",
    label: "Modo rápido",
    description: "Elige color y talla en la card. Toca la card para agregar al pedido.",
    Icon: BoltIcon,
  },
]

export default function SalesModeSettings({ value, onChange }: SalesModeSettingsProps) {
  const [open, setOpen] = useState(false)
  const hintSeen = useHintSeen()

  const markHintSeen = useCallback(() => {
    if (typeof window === "undefined") return

    try {
      window.localStorage.setItem(HINT_STORAGE_KEY, "1")
      window.dispatchEvent(new Event(HINT_EVENT_NAME))
    } catch {}
  }, [])

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)

    if (nextOpen && !hintSeen) {
      markHintSeen()
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Configurar modo de selección"
          title="Modo de selección"
          className="relative hidden h-7 w-7 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 transition-colors hover:bg-stone-50 hover:text-stone-700 sm:inline-flex dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400 dark:hover:bg-stone-700/60 dark:hover:text-stone-200"
        >
          <Cog6ToothIcon className="h-4 w-4" />
          {!hintSeen && (
            <span
              aria-hidden="true"
              className="absolute -right-2 -top-2 flex h-4 w-4 animate-pulse items-center justify-center rounded-full bg-amber-500 text-[10px] font-black leading-none text-white shadow-sm ring-2 ring-white dark:ring-stone-900"
            >
              !
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-80 p-3">
        <div className="mb-2 px-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">
            Modo de selección
          </p>
        </div>

        <div className="space-y-1.5">
          {OPTIONS.map((option) => {
            const active = option.value === value

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                }}
                aria-pressed={active}
                className={cn(
                  "flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors",
                  active
                    ? "border-brand-accent bg-brand-surface dark:border-brand-accent/70 dark:bg-brand/10"
                    : "border-stone-200 bg-white hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900/40 dark:hover:bg-stone-800/70"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                    active
                      ? "bg-brand text-white"
                      : "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"
                  )}
                >
                  <option.Icon className="h-4 w-4" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        active
                          ? "text-brand-ink dark:text-brand-ink"
                          : "text-stone-800 dark:text-stone-100"
                      )}
                    >
                      {option.label}
                    </span>
                    {active && (
                      <CheckCircleIcon className="h-4 w-4 shrink-0 text-brand-ink dark:text-brand-ink" />
                    )}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-stone-500 dark:text-stone-400">
                    {option.description}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <p className="mt-2 px-1 text-[10px] text-stone-400 dark:text-stone-500">
          Se guarda para este navegador.
        </p>
      </PopoverContent>
    </Popover>
  )
}
