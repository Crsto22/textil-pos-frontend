import { memo, useEffect, useState } from "react"
import {
  GlobeAltIcon,
  PencilSquareIcon,
  TrashIcon,
} from "@/components/icons/heroicons"
import { LoaderSpinner } from "@/components/ui/loader-spinner"
import { KimentsLogo } from "@/components/KimentsLogo"
import { Switch } from "@/components/ui/switch"

import { formatMonedaPen, formatRangoPrecioPen } from "@/components/productos/productos.utils"
import type { ProductoResumen, ProductoResumenColor } from "@/lib/types/producto"
import { cn } from "@/lib/utils"

/* ── Helpers ─────────────────────────────────────────────── */

const TALLA_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"]

function tallaSortIndex(nombre: string): number {
  const idx = TALLA_ORDER.indexOf(nombre.toUpperCase())
  return idx === -1 ? 999 : idx
}

function normalizeHexColor(code: string | null | undefined): string {
  const trimmed = String(code ?? "").trim()
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return trimmed
  if (/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return `#${trimmed}`
  return "#a8a29e"
}

function isLightColor(hex: string): boolean {
  const clean = hex.replace("#", "")
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean
  const r = parseInt(full.substring(0, 2), 16)
  const g = parseInt(full.substring(2, 4), 16)
  const b = parseInt(full.substring(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 > 200
}

function getTotalSkus(producto: ProductoResumen): number {
  return producto.colores.flatMap((c) => c.tallas).length
}

function formatPreventaDate(value: string | null | undefined): string {
  if (!value) return ""
  const [year, month, day] = value.split("-")
  return year && month && day ? `${day}/${month}/${year}` : value
}

function getInitialColorIndex(
  producto: ProductoResumen,
  activeColorId?: number | null
): number {
  if (typeof activeColorId === "number" && activeColorId > 0) {
    const idx = producto.colores.findIndex((color) => color.colorId === activeColorId)
    if (idx >= 0) return idx
  }

  const colorWithImageIdx = producto.colores.findIndex(
    (color) => Boolean(color.imagenPrincipal?.url || color.imagenPrincipal?.urlThumb)
  )
  if (colorWithImageIdx >= 0) return colorWithImageIdx

  return 0
}

/* ── Row Component (local state per row) ─────────────────── */

interface ProductoRowProps {
  producto: ProductoResumen
  activeColorId?: number | null
  onEditProducto: (producto: ProductoResumen) => void
  onDeleteProducto: (producto: ProductoResumen) => void
  onToggleEcommerce?: (producto: ProductoResumen, publicarEcommerce: boolean) => void | Promise<boolean>
}

function ProductoRow({
  producto,
  activeColorId = null,
  onEditProducto,
  onDeleteProducto,
  onToggleEcommerce,
}: ProductoRowProps) {
  const [colorActivoIdx, setColorActivoIdx] = useState(() =>
    getInitialColorIndex(producto, activeColorId)
  )
  const [tallaActivaIdx, setTallaActivaIdx] = useState(0)
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    const nextColorIdx = getInitialColorIndex(producto, activeColorId)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setColorActivoIdx(nextColorIdx)
    setTallaActivaIdx(0)
    setImgError(false)
  }, [activeColorId, producto.colores, producto.idProducto])

  const colorActivo: ProductoResumenColor | undefined = producto.colores[colorActivoIdx]
  const fallbackColor = producto.colores.find((color) =>
    Boolean(color.imagenPrincipal?.urlThumb || color.imagenPrincipal?.url)
  )
  const tallas = [...(colorActivo?.tallas ?? [])].sort(
    (a, b) => tallaSortIndex(a.nombre) - tallaSortIndex(b.nombre)
  )
  const tallaActiva = tallas[tallaActivaIdx] ?? null

  const imagenSrc =
    colorActivo?.imagenPrincipal?.url ??
    colorActivo?.imagenPrincipal?.urlThumb ??
    fallbackColor?.imagenPrincipal?.url ??
    fallbackColor?.imagenPrincipal?.urlThumb ??
    null
  const estadoActivo = producto.estado === "ACTIVO"
  const totalSkus = getTotalSkus(producto)

  const precioVariante = tallaActiva?.precio ?? null
  const precioMayor = tallaActiva?.precioMayor ?? null
  const precioOferta = tallaActiva?.precioOferta ?? null

  const stocksSucursal = tallaActiva?.stocksSucursalesVenta ?? []
  const totalStock = stocksSucursal.reduce((sum, s) => sum + s.stock, 0)

  function handleColorClick(idx: number) {
    setColorActivoIdx(idx)
    setTallaActivaIdx(0)
    setImgError(false)
  }

  return (
    <tr className="border-b transition-colors last:border-0 hover:bg-muted/20">
      {/* Producto (imagen + nombre) */}
      <td className="px-4 py-3">
        <div className="flex min-w-[220px] items-center gap-3">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-stone-50 dark:bg-stone-900/40">
            {imagenSrc && !imgError ? (
              <img
                src={imagenSrc}
                alt={`${producto.nombre} - ${colorActivo?.nombre ?? "Color"}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none"
                  setImgError(true)
                }}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <KimentsLogo size="sm" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">{producto.nombre}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <span>
                SKU: {producto.sku || "-"} &middot; {totalSkus} variante{totalSkus !== 1 ? "s" : ""}
              </span>
              {producto.publicarEcommerce && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-surface px-2 py-0.5 text-[10px] font-semibold uppercase text-brand-ink dark:bg-brand-surface/30 dark:text-brand-ink">
                  <GlobeAltIcon className="h-3 w-3" />
                  Ecommerce
                </span>
              )}
              {producto.preventa && (
                <span className="inline-flex rounded-full bg-brand-surface px-2 py-0.5 text-[10px] font-semibold uppercase text-brand-ink dark:bg-brand-surface/30 dark:text-brand-ink">
                  Preventa {formatPreventaDate(producto.fechaEnvioPreventa)}
                </span>
              )}
            </div>
            {onToggleEcommerce && (
              <div className="mt-2 flex w-fit items-center gap-2 rounded-lg border bg-muted/20 px-2 py-1">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Ecommerce
                </span>
                <Switch
                  checked={producto.publicarEcommerce}
                  onCheckedChange={(checked) => {
                    void onToggleEcommerce(producto, checked)
                  }}
                  aria-label={`Mostrar ${producto.nombre} en ecommerce`}
                />
              </div>
            )}
          </div>
        </div>
      </td>

      {/* Categoria */}
      <td className="px-4 py-3 text-muted-foreground">
        {producto.nombreCategoria || "Sin categoria"}
      </td>

      {/* Colores + Tallas */}
      <td className="px-4 py-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {producto.colores.map((color, idx) => {
              const hex = normalizeHexColor(color.hex)
              const light = isLightColor(hex)
              return (
                <button
                  type="button"
                  key={color.colorId}
                  onClick={() => handleColorClick(idx)}
                  title={color.nombre}
                  aria-label={`Seleccionar color ${color.nombre}`}
                  className={cn(
                    "h-5 w-5 rounded-full transition-transform",
                    colorActivoIdx === idx
                      ? "ring-2 ring-brand-accent ring-offset-1 ring-offset-background"
                      : "opacity-85 hover:scale-110",
                    light ? "border border-gray-300 dark:border-gray-500" : "border border-transparent"
                  )}
                  style={{ backgroundColor: hex }}
                />
              )
            })}
          </div>
          {tallas.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tallas.map((talla, idx) => (
                <button
                  type="button"
                  key={talla.tallaId}
                  onClick={() => setTallaActivaIdx(idx)}
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors",
                    tallaActivaIdx === idx
                      ? "border-brand-accent bg-brand-surface text-brand-ink dark:bg-brand-surface/30 dark:text-brand-ink"
                      : "border-muted bg-muted/30 text-muted-foreground hover:bg-muted/60"
                  )}
                >
                  {talla.nombre}
                </button>
              ))}
            </div>
          )}
        </div>
      </td>

      {/* Precio */}
      <td className="px-4 py-3">
        {tallaActiva ? (
          <div className="space-y-1">
            {precioOferta !== null ? (
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-semibold text-red-600 dark:text-red-400">
                  {formatMonedaPen(precioOferta)}
                </span>
                <span className="text-xs text-muted-foreground line-through">
                  {formatMonedaPen(precioVariante)}
                </span>
              </div>
            ) : (
              <span className="font-medium text-foreground">
                {formatMonedaPen(precioVariante)}
              </span>
            )}
            {precioMayor !== null && (
              <span className="inline-block rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                Mayor: {formatMonedaPen(precioMayor)}
              </span>
            )}
          </div>
        ) : (
          <span className="font-medium text-foreground">
            {formatRangoPrecioPen(producto.precioMin, producto.precioMax)}
          </span>
        )}
      </td>

      {/* Stock por sucursal */}
      <td className="px-4 py-3">
        {stocksSucursal.length > 0 ? (
          <div className="min-w-[160px] space-y-0.5 text-xs">
            {stocksSucursal.map((s) => (
              <div key={s.idSucursal} className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{s.nombreSucursal}</span>
                <span className="font-medium text-foreground">{s.stock}</span>
              </div>
            ))}
            {stocksSucursal.length > 1 && (
              <div className="flex items-center justify-between gap-3 border-t pt-0.5">
                <span className="font-semibold text-muted-foreground">Total</span>
                <span className="font-semibold text-foreground">{totalStock}</span>
              </div>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">No disponible en esta sucursal</span>
        )}
      </td>

      {/* Estado */}
      <td className="px-4 py-3">
        <span
          className={cn(
            "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
            estadoActivo
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
              : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
          )}
        >
          {estadoActivo ? "Activo" : "Inactivo"}
        </span>
      </td>

      {/* Acciones */}
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => onEditProducto(producto)}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-brand-surface hover:text-brand-ink dark:hover:bg-brand/10 dark:hover:text-brand-ink"
            title="Editar producto"
          >
            <PencilSquareIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteProducto(producto)}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400"
            title="Eliminar producto"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  )
}

/* ── Table Component ─────────────────────────────────────── */

interface ProductosTableProps {
  productos: ProductoResumen[]
  loading: boolean
  activeColorId?: number | null
  onEditProducto: (producto: ProductoResumen) => void
  onDeleteProducto: (producto: ProductoResumen) => void
  onToggleEcommerce?: (producto: ProductoResumen, publicarEcommerce: boolean) => void | Promise<boolean>
}

function ProductosTableComponent({
  productos,
  loading,
  activeColorId = null,
  onEditProducto,
  onDeleteProducto,
  onToggleEcommerce,
}: ProductosTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40">
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Producto
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Categoria
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Colores / Tallas
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Precio
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Stock
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Estado
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <LoaderSpinner text="Cargando productos..." />
                </td>
              </tr>
            ) : productos.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                  No se encontraron productos
                </td>
              </tr>
            ) : (
              productos.map((producto) => (
                <ProductoRow
                  key={producto.idProducto}
                  producto={producto}
                  activeColorId={activeColorId}
                  onEditProducto={onEditProducto}
                  onDeleteProducto={onDeleteProducto}
                  onToggleEcommerce={onToggleEcommerce}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export const ProductosTable = memo(ProductosTableComponent)
