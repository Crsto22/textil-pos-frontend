"use client"

import type { ComponentType } from "react"
import { QueueListIcon, Squares2X2Icon } from "@/components/icons/heroicons"

import type { CatalogViewMode } from "@/lib/catalog-view"
import { cn } from "@/lib/utils"

interface CatalogViewToggleProps {
  value: CatalogViewMode
  onChange: (nextValue: CatalogViewMode) => void
  iconSet?: "default" | "productos" | "ventas"
}

interface CatalogViewToggleOption {
  value: CatalogViewMode
  label: string
  Icon?: ComponentType<{ className?: string }>
  svgSrc?: string
}

const DEFAULT_OPTIONS: CatalogViewToggleOption[] = [
  {
    value: "productos" as const,
    label: "Productos",
    Icon: Squares2X2Icon,
  },
  {
    value: "variantes" as const,
    label: "Variantes",
    Icon: QueueListIcon,
  },
]

const PRODUCTOS_OPTIONS: CatalogViewToggleOption[] = [
  {
    value: "productos",
    label: "Global",
    svgSrc: "/svg/filtro-global.svg",
  },
  {
    value: "variantes",
    label: "Variantes",
    svgSrc: "/svg/filtro-variantes.svg",
  },
]

function SvgMaskIcon({
  src,
  className,
}: {
  src: string
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("block bg-current", className)}
      style={{
        maskImage: `url(${src})`,
        maskRepeat: "no-repeat",
        maskPosition: "center",
        maskSize: "contain",
        WebkitMaskImage: `url(${src})`,
        WebkitMaskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        WebkitMaskSize: "contain",
      }}
    />
  )
}

export default function CatalogViewToggle({
  value,
  onChange,
  iconSet = "default",
}: CatalogViewToggleProps) {
  const options =
    iconSet === "productos" || iconSet === "ventas"
      ? PRODUCTOS_OPTIONS
      : DEFAULT_OPTIONS

  return (
    <div className="inline-flex h-[54px] items-center rounded-[26px] border border-stone-200 bg-stone-50/90 p-1 shadow-sm dark:border-stone-700 dark:bg-stone-900/70">
      {options.map((option) => {
        const active = option.value === value

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-label={`Cambiar vista a ${option.label.toLowerCase()}`}
            title={option.label}
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-[22px] transition-all duration-200",
              active
                ? "bg-white text-stone-900 shadow-[0_8px_20px_rgba(15,23,42,0.12)] dark:bg-stone-800 dark:text-stone-50"
                : "text-stone-400 hover:bg-white hover:text-stone-700 dark:text-stone-500 dark:hover:bg-stone-800 dark:hover:text-stone-200"
            )}
          >
            {option.Icon ? (
              <option.Icon className="h-5 w-5" />
            ) : option.svgSrc ? (
              <SvgMaskIcon src={option.svgSrc} className="h-5 w-5" />
            ) : null}
            <span className="sr-only">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
