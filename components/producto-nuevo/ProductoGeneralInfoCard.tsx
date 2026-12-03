"use client"

import { GlobeAltIcon } from "@/components/icons/heroicons"

import { Card, CardContent } from "@/components/ui/card"
import { ProductoLabelPreview } from "@/components/producto-nuevo/ProductoLabelPreview"
import { Combobox, type ComboboxOption } from "@/components/ui/combobox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import type { Color } from "@/lib/types/color"
import type { Talla } from "@/lib/types/talla"
import type { ProductoCreateFormState } from "@/lib/types/producto-create"

interface ProductoGeneralInfoCardProps {
  form: ProductoCreateFormState
  categoriaOptions: ComboboxOption[]
  searchCategoria: string
  loadingCategorias: boolean
  errorCategorias: string | null
  selectedCategoriaName?: string
  selectedColorsCount: number
  selectedTallasCount: number
  variantRowsCount: number
  totalSelectedMedia: number
  selectedColors: Color[]
  selectedTallas: Talla[]
  activePreviewColorId: number | null
  activePreviewImageUrl: string | null
  sizeGuidePreviewImageUrl: string | null
  sizeGuideAnalysisStatus?: string | null
  sizeGuideMeasurementType?: string | null
  onOpenImages: () => void
  onOpenColors: () => void
  onOpenTallas: () => void
  onOpenSizeGuide: () => void
  onPreviewColorChange: (idColor: number) => void
  onCategoriaChange: (value: string) => void
  onOpenCategoriaCreate: () => void
  onSearchCategoriaChange: (value: string) => void
  onNombreChange: (value: string) => void
  onDescripcionChange: (value: string) => void
  onPublicarEcommerceChange: (value: boolean) => void
  onPreventaChange: (value: boolean) => void
  onFechaEnvioPreventaChange: (value: string) => void
  canManageEcommerce: boolean
  canCreateCategoria: boolean
  categoriaCreateDisabledReason?: string | null
}

function hasValidId(value: number | null | undefined): value is number {
  return typeof value === "number" && value > 0
}

export function ProductoGeneralInfoCard({
  form,
  categoriaOptions,
  searchCategoria,
  loadingCategorias,
  errorCategorias,
  selectedCategoriaName,
  selectedColorsCount,
  selectedTallasCount,
  variantRowsCount,
  totalSelectedMedia,
  selectedColors,
  selectedTallas,
  activePreviewColorId,
  activePreviewImageUrl,
  sizeGuidePreviewImageUrl,
  sizeGuideAnalysisStatus,
  sizeGuideMeasurementType,
  onOpenImages,
  onOpenColors,
  onOpenTallas,
  onOpenSizeGuide,
  onPreviewColorChange,
  onCategoriaChange,
  onOpenCategoriaCreate,
  onSearchCategoriaChange,
  onNombreChange,
  onDescripcionChange,
  onPublicarEcommerceChange,
  onPreventaChange,
  onFechaEnvioPreventaChange,
  canManageEcommerce,
  canCreateCategoria,
  categoriaCreateDisabledReason,
}: ProductoGeneralInfoCardProps) {
  const trimmedSearchCategoria = searchCategoria.trim()
  const categoriaCreateActionLabel = !canCreateCategoria
    ? (categoriaCreateDisabledReason ?? "No se puede crear la categoria")
    : trimmedSearchCategoria
      ? `Crear categoria "${trimmedSearchCategoria}"`
      : "Nueva categoria"

  return (
    <Card className="gap-0 rounded-[28px] border-0 bg-muted/30 py-0 shadow-none dark:bg-muted/10">
      <CardContent className="space-y-6 px-5 py-5">
        <ProductoLabelPreview
          productName={form.nombre}
          selectedColors={selectedColors}
          selectedTallas={selectedTallas}
          activeColorId={activePreviewColorId}
          previewImageUrl={activePreviewImageUrl}
          sizeGuidePreviewImageUrl={sizeGuidePreviewImageUrl}
          hasSucursal
          onOpenImages={onOpenImages}
          onOpenColors={onOpenColors}
          onOpenTallas={onOpenTallas}
          onOpenSizeGuide={onOpenSizeGuide}
          onActiveColorChange={onPreviewColorChange}
        />

        {sizeGuidePreviewImageUrl && sizeGuideAnalysisStatus && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-background/80 px-4 py-3 text-xs">
            <span className="font-semibold text-foreground">Análisis de guía:</span>
            <span
              className={
                sizeGuideAnalysisStatus === "AVAILABLE"
                  ? "rounded-full bg-emerald-100 px-2.5 py-1 font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                  : sizeGuideAnalysisStatus === "FAILED"
                    ? "rounded-full bg-red-100 px-2.5 py-1 font-medium text-red-700 dark:bg-red-950 dark:text-red-300"
                    : "rounded-full bg-amber-100 px-2.5 py-1 font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300"
              }
            >
              {sizeGuideAnalysisStatus === "AVAILABLE"
                ? "Disponible"
                : sizeGuideAnalysisStatus === "FAILED"
                  ? "No se pudo interpretar"
                  : "Procesando"}
            </span>
            {sizeGuideAnalysisStatus === "AVAILABLE" && sizeGuideMeasurementType && (
              <span className="text-muted-foreground">
                {sizeGuideMeasurementType === "INDETERMINADO"
                  ? "Tipo de medida no indicado"
                  : `Medidas de ${sizeGuideMeasurementType === "CUERPO" ? "cuerpo" : "prenda"}`}
              </span>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label
            htmlFor="producto-create-page-categoria"
            className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground"
          >
            Categoria *
          </Label>
          <Combobox
            id="producto-create-page-categoria"
            value={hasValidId(form.idCategoria) ? String(form.idCategoria) : ""}
            options={categoriaOptions}
            searchValue={searchCategoria}
            onSearchValueChange={onSearchCategoriaChange}
            onValueChange={onCategoriaChange}
            placeholder="Selecciona categoria"
            searchPlaceholder="Buscar categoria..."
            emptyMessage="No se encontraron categorias"
            loading={loadingCategorias}
            loadingMessage="Buscando categorias..."
            onCreateAction={() => onOpenCategoriaCreate()}
            createActionLabel={categoriaCreateActionLabel}
            createActionDisabled={!canCreateCategoria}
          />
          {errorCategorias && <p className="text-xs text-red-500">{errorCategorias}</p>}
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="producto-create-page-nombre"
            className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground"
          >
            Nombre del producto *
          </Label>
          <Input
            id="producto-create-page-nombre"
            placeholder="Ej. Polo Algodon Pima"
            value={form.nombre}
            onChange={(event) => onNombreChange(event.target.value)}
            className="h-12 rounded-2xl shadow-none"
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="producto-create-page-descripcion"
            className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground"
          >
            Descripcion
          </Label>
          <Textarea
            id="producto-create-page-descripcion"
            rows={4}
            placeholder="Pima 100%..."
            value={form.descripcion}
            onChange={(event) => onDescripcionChange(event.target.value)}
            className="min-h-[116px] resize-none rounded-2xl shadow-none"
          />
        </div>

        {canManageEcommerce && (
          <div className="space-y-3 rounded-2xl border bg-background/80 px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <Label
                  htmlFor="producto-create-page-ecommerce"
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-ink dark:text-brand-ink"
                >
                  <GlobeAltIcon className="h-4 w-4" />
                  Mostrar en ecommerce
                </Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  Quedara visible cuando exista stock en la sucursal ecommerce activa.
                </p>
              </div>
              <Switch
                id="producto-create-page-ecommerce"
                checked={form.publicarEcommerce}
                onCheckedChange={onPublicarEcommerceChange}
                aria-label="Mostrar producto en ecommerce"
              />
            </div>

            <div className="border-t pt-3">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <Label
                    htmlFor="producto-create-page-preventa"
                    className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground"
                  >
                    Preventa
                  </Label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Muestra la fecha desde la que se enviara en ecommerce.
                  </p>
                </div>
                <Switch
                  id="producto-create-page-preventa"
                  checked={form.preventa}
                  onCheckedChange={onPreventaChange}
                  aria-label="Producto en preventa"
                />
              </div>
              {form.preventa && (
                <Input
                  type="date"
                  value={form.fechaEnvioPreventa}
                  onChange={(event) => onFechaEnvioPreventaChange(event.target.value)}
                  className="mt-3 h-10 rounded-xl shadow-none"
                  aria-label="Fecha de envio de preventa"
                />
              )}
            </div>
          </div>
        )}

        <div className="rounded-2xl bg-background/80 p-4">
          <p className="text-[11px] italic leading-5 text-muted-foreground">
            El SKU, precios y stock por sucursal se gestionan por variante en la matriz central.
          </p>
          <p className="mt-2 text-[11px] text-muted-foreground">
            {selectedCategoriaName || "Sin categoria"} | {selectedColorsCount} colores |{" "}
            {selectedTallasCount} tallas | {variantRowsCount} variantes | {totalSelectedMedia} imagenes
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
