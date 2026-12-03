"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons/heroicons"

interface CategoryOption {
  id: number
  name: string
}
interface ColorOption {
  id: number
  name: string
  hex: string | null | undefined
}

interface CategoryFilterProps {
  categories: CategoryOption[]
  colors: ColorOption[]
  activeCategoryId: number | null
  onCategoryChange: (idCategoria: number | null) => void
  categoryPage: number
  categoryTotalPages: number
  onCategoryNextPage: () => void
  onCategoryPrevPage: () => void
  activeColorId: number | null
  onColorChange: (idColor: number | null) => void
  colorPage: number
  colorTotalPages: number
  onColorNextPage: () => void
  onColorPrevPage: () => void
  desktopTwoColumns?: boolean
}

function normalizeHexColor(value: string | null | undefined): string {
  const trimmed = String(value ?? "").trim()
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return trimmed
  if (/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return `#${trimmed}`
  return "#a8a29e"
}

export default function CategoryFilter({
  categories,
  colors,
  activeCategoryId,
  onCategoryChange,
  categoryPage,
  categoryTotalPages,
  onCategoryNextPage,
  onCategoryPrevPage,
  activeColorId,
  onColorChange,
  colorPage,
  colorTotalPages,
  onColorNextPage,
  onColorPrevPage,
  desktopTwoColumns = false,
}: CategoryFilterProps) {
  const safeCategoryPage = Math.max(0, categoryPage)
  const safeTotalCategoryPages = Math.max(1, categoryTotalPages)
  const hasCategoryPagination = safeTotalCategoryPages > 1
  const canGoPrevCategoryPage = safeCategoryPage > 0
  const canGoNextCategoryPage = safeCategoryPage < safeTotalCategoryPages - 1

  const safeColorPage = Math.max(0, colorPage)
  const safeTotalColorPages = Math.max(1, colorTotalPages)
  const hasColorPagination = safeTotalColorPages > 1
  const canGoPrevColorPage = safeColorPage > 0
  const canGoNextColorPage = safeColorPage < safeTotalColorPages - 1
  const useDesktopColumns = desktopTwoColumns && colors.length > 0

  return (
    <div
      className={
        useDesktopColumns
          ? "space-y-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0"
          : "space-y-2"
      }
    >
      {/* ─── Fila categorías — scroll horizontal ─── */}
      <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: "none" }}>
        <button
          onClick={() => onCategoryChange(null)}
          className={[
            "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-150",
            activeCategoryId === null
              ? "bg-stone-900 text-white dark:bg-white dark:text-stone-900 shadow-sm"
              : "bg-white text-stone-600 border border-stone-200 hover:border-stone-300 hover:bg-stone-50 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700 dark:hover:bg-stone-700",
          ].join(" ")}
        >
          Todos
        </button>

        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => onCategoryChange(category.id)}
            className={[
              "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-150",
              activeCategoryId === category.id
                ? "bg-stone-900 text-white dark:bg-white dark:text-stone-900 shadow-sm"
                : "bg-white text-stone-600 border border-stone-200 hover:border-stone-300 hover:bg-stone-50 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700 dark:hover:bg-stone-700",
            ].join(" ")}
          >
            {category.name}
          </button>
        ))}

        {hasCategoryPagination && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={onCategoryPrevPage}
              disabled={!canGoPrevCategoryPage}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition-all duration-150 hover:border-stone-300 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
              title="Categorias anteriores"
              aria-label="Categorias anteriores"
            >
              <ChevronLeftIcon className="h-3.5 w-3.5" />
            </button>
            <span className="text-[10px] font-semibold tabular-nums text-stone-500 dark:text-stone-400">
              {safeCategoryPage + 1}/{safeTotalCategoryPages}
            </span>
            <button
              onClick={onCategoryNextPage}
              disabled={!canGoNextCategoryPage}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition-all duration-150 hover:border-stone-300 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
              title="Siguientes categorias"
              aria-label="Siguientes categorias"
            >
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ─── Fila colores — scroll horizontal ─── */}
      {colors.length > 0 && (
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-0.5" style={{ scrollbarWidth: "none" }}>
          <button
            onClick={() => onColorChange(null)}
            className={[
              "shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all duration-150",
              activeColorId === null
                ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-900"
                : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700",
            ].join(" ")}
          >
            Todos
          </button>

          {colors.map((color) => (
            <button
              key={color.id}
              title={color.name}
              onClick={() => onColorChange(activeColorId === color.id ? null : color.id)}
              className={[
                "h-6 w-6 shrink-0 rounded-full border-2 transition-all duration-150",
                activeColorId === color.id
                  ? "border-brand-accent scale-110 shadow-md"
                  : "border-white dark:border-stone-800 hover:scale-110",
              ].join(" ")}
              style={{ backgroundColor: normalizeHexColor(color.hex) }}
            />
          ))}

          {hasColorPagination && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                onClick={onColorPrevPage}
                disabled={!canGoPrevColorPage}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition-all duration-150 hover:border-stone-300 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
                title="Colores anteriores"
                aria-label="Colores anteriores"
              >
                <ChevronLeftIcon className="h-3.5 w-3.5" />
              </button>
              <span className="text-[10px] font-semibold tabular-nums text-stone-500 dark:text-stone-400">
                {safeColorPage + 1}/{safeTotalColorPages}
              </span>
              <button
                onClick={onColorNextPage}
                disabled={!canGoNextColorPage}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition-all duration-150 hover:border-stone-300 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
                title="Siguientes colores"
                aria-label="Siguientes colores"
              >
                <ChevronRightIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
