"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import { CubeIcon, NoSymbolIcon, PlusCircleIcon } from "@/components/icons/heroicons"

import { KimentsLogo } from "@/components/KimentsLogo"
import { formatMonedaPen, formatRangoPrecioPen } from "@/components/productos/productos.utils"
import {
  buildCatalogVariantItems,
  isCatalogVariantAvailable,
  type CatalogVariantItem,
  type SalesSelectionMode,
} from "@/lib/catalog-view"
import { ofertaEstaVigente, obtenerPrecioAplicadoOferta, tienePrecioOfertaValido } from "@/lib/oferta-utils"
import type { ProductoResumen, ProductoResumenTalla } from "@/lib/types/producto"
import { cn } from "@/lib/utils"

interface ProductCardProps {
  product: ProductoResumen
  onAdd?: (product: ProductoResumen, colorId: number | null, tallaId?: number | null) => void
  onAddVariant?: (variant: CatalogVariantItem) => void
  variantItem?: CatalogVariantItem
  onAddStock?: () => void
  cartQty?: number
  selectionMode?: SalesSelectionMode
}

function normalizeHexColor(code: string | null | undefined): string {
  const trimmed = String(code ?? "").trim()
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return trimmed
  if (/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return `#${trimmed}`
  return "#a8a29e"
}

function getDefaultColorId(product: ProductoResumen): number | null {
  const withImage = product.colores.find((color) => color.imagenPrincipal)
  if (withImage) return withImage.colorId
  return product.colores[0]?.colorId ?? null
}

function isVariantInStock(talla: ProductoResumenTalla): boolean {
  const estado = String(talla.estado ?? "ACTIVO").trim().toUpperCase()
  if (estado !== "ACTIVO") return false

  if (typeof talla.stock === "number") {
    return talla.stock > 0
  }

  return true
}

function getPrecioAplicado(talla: ProductoResumenTalla): number | null {
  if (typeof talla.precio !== "number") return null
  return obtenerPrecioAplicadoOferta(talla)
}

function getStockBadgeClass(stock: number | null) {
  if (stock === null) {
    return "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"
  }

  if (stock < 5) {
    return "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
  }

  return "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
}

export default function ProductCard({
  product,
  onAdd,
  onAddVariant,
  variantItem,
  onAddStock,
  cartQty = 0,
  selectionMode = "clasico",
}: ProductCardProps) {
  const isVariantCard = Boolean(variantItem)
  const isQuickMode = !isVariantCard && selectionMode === "rapido"
  const [selectedColorId, setSelectedColorId] = useState<number | null>(() =>
    variantItem?.colorId ?? getDefaultColorId(product)
  )
  const [selectedTallaId, setSelectedTallaId] = useState<number | null>(
    () => variantItem?.tallaId ?? null
  )

  const selectedColor = useMemo(
    () =>
      product.colores.find((color) => color.colorId === (variantItem?.colorId ?? selectedColorId)) ??
      product.colores[0],
    [product.colores, selectedColorId, variantItem?.colorId]
  )

  const variantMap = useMemo(() => {
    const map = new Map<string, CatalogVariantItem>()
    if (isVariantCard) return map

    buildCatalogVariantItems([product]).forEach((variant) => {
      map.set(`${variant.colorId}-${variant.tallaId}`, variant)
    })

    return map
  }, [isVariantCard, product])

  const effectiveSelectedTallaId = useMemo(() => {
    if (isVariantCard) return variantItem?.tallaId ?? null

    const tallas = selectedColor?.tallas ?? []
    if (selectedTallaId !== null && tallas.some((talla) => talla.tallaId === selectedTallaId)) {
      return selectedTallaId
    }

    const firstAvailable = tallas.find((talla) => isVariantInStock(talla))
    return firstAvailable?.tallaId ?? tallas[0]?.tallaId ?? null
  }, [isVariantCard, selectedColor, selectedTallaId, variantItem?.tallaId])

  const selectedVariant = useMemo(() => {
    if (isVariantCard || selectedColorId === null || effectiveSelectedTallaId === null) {
      return null
    }
    return variantMap.get(`${selectedColorId}-${effectiveSelectedTallaId}`) ?? null
  }, [effectiveSelectedTallaId, isVariantCard, selectedColorId, variantMap])

  const imageUrl =
    selectedColor?.imagenPrincipal?.url ||
    product.colores.find((color) => color.imagenPrincipal)?.imagenPrincipal?.url ||
    null
  const estadoActivo = product.estado === "ACTIVO"
  const allVariants = product.colores.flatMap((color) => color.tallas)
  const inStockVariants = allVariants.filter((talla) => isVariantInStock(talla)).length
  const outOfStockVariants = Math.max(0, allVariants.length - inStockVariants)
  const allOutOfStock = allVariants.length > 0 && inStockVariants === 0
  const hasPartialStock = inStockVariants > 0 && outOfStockVariants > 0
  const selectedVariantAvailable =
    selectedVariant !== null && isCatalogVariantAvailable(selectedVariant)
  const canAdd = isVariantCard
    ? estadoActivo && !allOutOfStock
    : estadoActivo && (isQuickMode ? selectedVariantAvailable : !allOutOfStock)

  // Variant-level no-stock detection
  const variantStock = typeof variantItem?.stock === "number" ? variantItem.stock : null
  const variantNoStock = isVariantCard && variantStock !== null && variantStock <= 0
  const selectedVariantStock =
    selectedVariant && typeof selectedVariant.stock === "number"
      ? selectedVariant.stock
      : null
  const displayStock = isVariantCard ? variantStock : selectedVariantStock

  const selectedColorTallas = selectedColor?.tallas ?? []
  const selectedColorDiscountedRegularPrices = selectedColorTallas
    .filter((talla) => tienePrecioOfertaValido(talla) && ofertaEstaVigente(talla))
    .map((talla) => talla.precio as number)
  const selectedColorAppliedPrices = selectedColorTallas
    .map((talla) => getPrecioAplicado(talla))
    .filter((price): price is number => typeof price === "number")

  const selectedColorRegularMin =
    selectedColorDiscountedRegularPrices.length > 0
      ? Math.min(...selectedColorDiscountedRegularPrices)
      : null
  const selectedColorAppliedMin =
    selectedColorAppliedPrices.length > 0 ? Math.min(...selectedColorAppliedPrices) : null
  const showSelectedColorDiscount =
    selectedColorRegularMin !== null &&
    selectedColorAppliedMin !== null &&
    selectedColorAppliedMin < selectedColorRegularMin
  const variantDetailColorHex = normalizeHexColor(variantItem?.colorHex ?? selectedColor?.hex)
  const variantSizeLabel = String(variantItem?.tallaName ?? "").trim() || "-"

  const handleCardClick = () => {
    if (!canAdd) return

    if (isVariantCard) {
      onAdd?.(product, selectedColorId)
      return
    }

    if (isQuickMode) {
      if (selectedVariant && onAddVariant) {
        onAddVariant(selectedVariant)
        return
      }

      onAdd?.(product, selectedColorId, effectiveSelectedTallaId)
      return
    }

    onAdd?.(product, selectedColorId, effectiveSelectedTallaId)
  }

  return (
    <article
      onClick={handleCardClick}
      className={cn(
        "group overflow-hidden rounded-2xl border bg-card shadow-sm transition-all",
        canAdd
          ? "cursor-pointer hover:border-brand-line hover:bg-muted/20 hover:shadow-md dark:hover:border-brand-accent/60"
          : "cursor-not-allowed opacity-85"
      )}
    >
      <div className="relative h-52 w-full overflow-hidden border-b bg-stone-50 dark:bg-stone-900/40">
        {cartQty > 0 && (
          <div className="absolute right-2 top-2 z-20 flex min-w-[22px] items-center justify-center rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-bold leading-none text-white shadow-md ring-2 ring-white dark:ring-stone-900">
            {cartQty}
          </div>
        )}
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.nombre}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, (max-width: 1700px) 33vw, 25vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <KimentsLogo size="sm" />
          </div>
        )}

        {/* Banda "No disponible" - global agotado */}
        {allOutOfStock && !variantNoStock && (
          <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-1.5 bg-rose-600/90 py-1.5 backdrop-blur-sm">
            <NoSymbolIcon className="h-3.5 w-3.5 text-white" />
            <span className="text-xs font-semibold uppercase tracking-wide text-white">
              No disponible
            </span>
          </div>
        )}

        {/* Banda "No disponible" - variante agotada */}
        {variantNoStock && (
          <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-1.5 bg-rose-600/90 py-1.5 backdrop-blur-sm">
            <NoSymbolIcon className="h-3.5 w-3.5 text-white" />
            <span className="text-xs font-semibold uppercase tracking-wide text-white">
              No disponible · Talla {variantSizeLabel}
            </span>
          </div>
        )}

        {/* Botón "Agregar stock" en hover — solo si no hay stock y se pasa callback */}
        {onAddStock && isVariantCard && (allOutOfStock || variantNoStock) && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onAddStock()
            }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 bg-black/40 opacity-0 backdrop-blur-[1px] transition-opacity group-hover:opacity-100"
          >
            <PlusCircleIcon className="h-7 w-7 text-white drop-shadow" />
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-stone-800 shadow">
              Agregar stock
            </span>
          </button>
        )}

        {isVariantCard && !variantNoStock && (
          <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/60 bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-stone-700 shadow-sm backdrop-blur dark:border-stone-700/60 dark:bg-stone-900/85 dark:text-stone-200">
            <span className="text-[9px] text-stone-500 dark:text-stone-400">Talla</span>
            <span className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-700 dark:bg-stone-800 dark:text-stone-200">
              {variantSizeLabel}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wide">
          {!estadoActivo ? (
            <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-red-700 dark:bg-red-900/30 dark:text-red-400">
              Inactivo
            </span>
          ) : allOutOfStock ? (
            <span className="inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400">
              Agotado
            </span>
          ) : (
            <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-bold normal-case tracking-normal text-foreground">
              <span
                className="h-3 w-3 shrink-0 rounded-full border border-black/10 dark:border-white/20"
                style={{ backgroundColor: normalizeHexColor(selectedColor?.hex) }}
              />
              <span className="truncate">{selectedColor?.nombre || "Sin color"}</span>
            </span>
          )}
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
              getStockBadgeClass(displayStock)
            )}
            title={`Stock: ${displayStock ?? "-"}`}
            aria-label={`Stock: ${displayStock ?? "-"}`}
          >
            <CubeIcon className="h-3.5 w-3.5" />
            {displayStock ?? "-"}
          </span>
        </div>

        <div>
          <p className="mb-1 inline-flex rounded-md bg-muted px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
            {product.nombreCategoria || "Sin categoria"}
          </p>
          <h3 className="line-clamp-2 text-base font-semibold text-foreground">{product.nombre}</h3>
          {isVariantCard && variantItem && (
            <div className="mt-1.5 space-y-0.5 text-xs text-muted-foreground">
              <p>
                <span className="font-semibold text-foreground">Talla:</span> {variantItem.tallaName}
              </p>
              <p className="inline-flex items-center gap-1.5">
                <span className="font-semibold text-foreground">Color:</span>
                <span
                  className="h-3 w-3 rounded-full border border-background"
                  style={{ backgroundColor: variantDetailColorHex }}
                />
                <span>{variantItem.colorName}</span>
              </p>
            </div>
          )}
          {selectedVariant ? (
            selectedVariant.displayPrice < selectedVariant.regularPrice ? (
              <>
                <p className="mt-1 text-xs font-semibold text-muted-foreground line-through">
                  {formatMonedaPen(selectedVariant.regularPrice)}
                </p>
                <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatMonedaPen(selectedVariant.displayPrice)}
                </p>
              </>
            ) : (
              <p className="mt-1 text-lg font-semibold text-brand-ink dark:text-brand-ink">
                {formatMonedaPen(selectedVariant.displayPrice)}
              </p>
            )
          ) : showSelectedColorDiscount ? (
            <>
              <p className="mt-1 text-xs font-semibold text-muted-foreground line-through">
                {formatMonedaPen(selectedColorRegularMin)}
              </p>
              <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                {formatMonedaPen(selectedColorAppliedMin)}
              </p>
            </>
          ) : (
            <p className="mt-1 text-lg font-semibold text-brand-ink dark:text-brand-ink">
              {formatRangoPrecioPen(product.precioMin, product.precioMax)}
            </p>
          )}
          {estadoActivo && hasPartialStock && (
            <p className="mt-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
              {outOfStockVariants} variante{outOfStockVariants === 1 ? "" : "s"} sin stock
            </p>
          )}
        </div>

        {!isVariantCard && (
          <div className="flex flex-wrap items-center gap-2">
            {product.colores.map((color) => (
              <button
                type="button"
                key={`${product.idProducto}-${color.colorId}`}
                onClick={(event) => {
                  event.stopPropagation()
                  if (color.colorId !== selectedColorId) {
                    setSelectedTallaId(null)
                  }
                  setSelectedColorId(color.colorId)
                }}
                className={cn(
                  "h-6 w-6 rounded-full border border-black/10 shadow-sm transition-transform dark:border-white/20",
                  selectedColorId === color.colorId
                    ? "ring-2 ring-brand-accent ring-offset-1 ring-offset-background"
                    : "opacity-90 hover:scale-110"
                )}
                style={{ backgroundColor: normalizeHexColor(color.hex) }}
                aria-label={`Seleccionar color ${color.nombre}`}
                aria-pressed={selectedColorId === color.colorId}
                title={color.nombre}
              />
            ))}
          </div>
        )}

        {!isVariantCard && (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {selectedColorTallas.length === 0 ? (
                <span className="rounded-full border px-2.5 py-0.5 text-[10px] text-muted-foreground">
                  Sin tallas
                </span>
              ) : (
                selectedColorTallas.map((talla) => {
                  const variant = selectedColor
                    ? variantMap.get(`${selectedColor.colorId}-${talla.tallaId}`) ?? null
                    : null
                  const available = variant
                    ? isCatalogVariantAvailable(variant)
                    : estadoActivo && isVariantInStock(talla)
                  const selected = available && talla.tallaId === effectiveSelectedTallaId

                  return (
                    <button
                      type="button"
                      key={`${product.idProducto}-${selectedColorId}-${talla.tallaId}`}
                      onClick={(event) => {
                        event.stopPropagation()
                        setSelectedTallaId(talla.tallaId)
                      }}
                      disabled={!available}
                      aria-pressed={selected}
                      title={available ? `Talla ${talla.nombre}` : `Talla ${talla.nombre} - Agotado`}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors",
                        selected
                          ? "border-brand-accent bg-brand-surface text-brand-ink dark:border-brand-accent/70 dark:bg-brand/15 dark:text-brand-ink"
                          : available
                            ? "border-stone-200 bg-muted/50 text-foreground hover:border-stone-300 hover:bg-muted dark:border-stone-700"
                            : "cursor-not-allowed border-rose-200 bg-rose-50 text-rose-400 line-through dark:border-rose-900/40 dark:bg-rose-900/20 dark:text-rose-500"
                      )}
                    >
                      {talla.nombre}
                    </button>
                  )
                })
              )}
            </div>

            <div className="flex items-center gap-1 pt-0.5 text-[10px] font-medium">
              {!estadoActivo ? (
                <span className="text-rose-600 dark:text-rose-400">Producto inactivo</span>
              ) : isQuickMode ? (
                selectedVariantAvailable ? (
                  <span className="inline-flex items-center gap-1 text-brand-ink dark:text-brand-ink">
                    <PlusCircleIcon className="h-3 w-3" />
                    Toca la card para agregar
                  </span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400">
                    Elige una talla con stock
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1 text-stone-500 dark:text-stone-400">
                  Toca la card para abrir el detalle
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  )
}
