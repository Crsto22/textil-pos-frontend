"use client"

import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeftIcon,
  ArrowPathIcon,
  BuildingStorefrontIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ClipboardDocumentListIcon,
  ClockIcon,
  CubeIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PlusIcon,
  ShoppingBagIcon,
  TagIcon,
  TicketIcon,
  UserCircleIcon,
  XMarkIcon,
  QrCodeIcon,
} from "@/components/icons/heroicons"
import { LoaderSpinner } from "@/components/ui/loader-spinner"
import { toast } from "sonner"

import { formatMonedaPen } from "@/components/productos/productos.utils"
import { ClienteEditDialog } from "@/components/clientes/modals/ClienteEditDialog"
import { ProductosPagination } from "@/components/productos/ProductosPagination"
import { ClienteCreateDialog } from "@/components/clientes/modals/ClienteCreateDialog"
import CatalogViewToggle from "@/components/ventas/CatalogViewToggle"
import CategoryFilter from "@/components/ventas/CategoryFilter"
import CartItem, { type CartItemData } from "@/components/ventas/CartItem"
import ClientSelect, { type ClientSelection } from "@/components/ventas/ClientSelect"
import ClientSelectSheetContent from "@/components/ventas/ClientSelectSheetContent"
import ProductModal, { type SelectedVariant } from "@/components/ventas/ProductModal"
import SalesModeSettings from "@/components/ventas/SalesModeSettings"
import PaymentMethod, {
  type PaymentKey,
} from "@/components/ventas/PaymentMethod"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Combobox, type ComboboxOption } from "@/components/ui/combobox"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useAuth } from "@/lib/auth/auth-context"
import { roleCanManageStock } from "@/lib/auth/roles"
import ProductCard from "@/components/ventas/ProductCard"
import { authFetch } from "@/lib/auth/auth-fetch"
import {
  buildCatalogVariantCartSelection,
  type CatalogVariantItem,
  type CatalogVariantSelection,
} from "@/lib/catalog-view"
import { useCatalogoVariantes } from "@/lib/hooks/useCatalogoVariantes"
import { useCatalogViewMode } from "@/lib/hooks/useCatalogViewMode"
import { useClienteCreate } from "@/lib/hooks/useClienteCreate"
import { useComprobanteOptions } from "@/lib/hooks/useComprobanteOptions"
import { useMetodosPagoActivos } from "@/lib/hooks/useMetodosPagoActivos"
import { useProductos } from "@/lib/hooks/useProductos"
import { useSalesSelectionMode } from "@/lib/hooks/useSalesSelectionMode"
import { useSucursalOptions } from "@/lib/hooks/useSucursalOptions"
import { useBarcodeScan } from "@/lib/hooks/useBarcodeScan"
import { AgregarStockModal } from "@/components/stock/AgregarStockModal"
import { useGlobalBarcodeScanner } from "@/lib/hooks/useGlobalBarcodeScanner"
import { buildSucursalComboboxOption } from "@/lib/sucursal"
import type { Categoria, PageResponse as CategoriaPageResponse } from "@/lib/types/categoria"
import type { Cliente, ClienteCreatePrefill, ClienteUpdateRequest } from "@/lib/types/cliente"
import type { Color, PageResponse as ColorPageResponse } from "@/lib/types/color"
import type { ProductoResumen } from "@/lib/types/producto"
import type { VentaLineaPrecioTipo } from "@/lib/types/venta-price"
import type { VentaCreateRequest, VentaInsertResponse } from "@/lib/types/venta"
import type { VarianteEscanearResponse } from "@/lib/types/variante"
import {
  appliesIgvForComprobante,
  calculateIncludedIgvAmount,
} from "@/lib/venta-tax"
import { openVentaDocument, getVentaDownloadConfig } from "@/lib/venta-documents"

const DEFAULT_CLIENT: ClientSelection = { idCliente: null, nombre: "Cliente Generico" }
const DEFAULT_IGV_PORCENTAJE = 18

type DiscountMode = "none" | "percent" | "amount"
type DiscountTypeOption = { value: DiscountMode; label: string }

interface DiscountState {
  mode: DiscountMode
  value: string
}

const DISCOUNT_MODE_OPTIONS: DiscountTypeOption[] = [
  { value: "percent", label: "%" },
  { value: "amount", label: "S/" },
]

function createEmptyDiscountState(): DiscountState {
  return { mode: "none", value: "" }
}

function LiveClock() {
  const [time, setTime] = useState("")

  useEffect(() => {
    const tick = () =>
      setTime(
        new Date().toLocaleTimeString("es-PE", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      )

    tick()
    const intervalId = setInterval(tick, 1000)
    return () => clearInterval(intervalId)
  }, [])

  return (
    <span className="flex items-center gap-1.5 text-xs font-semibold tabular-nums text-stone-500 dark:text-stone-400">
      <ClockIcon className="h-3.5 w-3.5" />
      {time}
    </span>
  )
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-stone-100 bg-white shadow-sm dark:border-stone-700/60 dark:bg-stone-800/80 ${className}`}
    >
      {children}
    </div>
  )
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">
      {children}
    </p>
  )
}

function hasValidSucursalId(idSucursal?: number | null): idSucursal is number {
  return typeof idSucursal === "number" && idSucursal > 0
}

interface CategoryFilterOption {
  id: number
  name: string
}

interface ColorFilterOption {
  id: number
  name: string
  hex: string | null | undefined
}

async function parseJsonSafe(response: Response) {
  return response.json().catch(() => null)
}

function parseDiscountValue(value: string) {
  const parsed = Number(value.replace(",", "."))
  return Number.isFinite(parsed) ? parsed : 0
}

function normalizePaymentDateTime(value: string) {
  const trimmedValue = value.trim()
  if (!trimmedValue) return null
  return trimmedValue.length === 16 ? `${trimmedValue}:00` : trimmedValue
}

function getTodayLocalDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, "0")
  const day = String(today.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function buildPaymentDateTime(date: string, time: string) {
  const trimmedDate = date.trim()
  const trimmedTime = time.trim()
  if (!trimmedDate || !trimmedTime) return null
  return normalizePaymentDateTime(`${trimmedDate}T${trimmedTime}`)
}

function getPaymentMeridiem(time: string) {
  const hour = Number(time.split(":")[0])
  if (!Number.isFinite(hour)) return ""
  return hour >= 12 ? "PM" : "AM"
}

function getNormalizedDiscountValue(
  mode: DiscountMode,
  rawValue: number,
  subtotal: number
) {
  if (mode === "percent") {
    return Math.min(100, Math.max(0, rawValue))
  }

  if (mode === "amount") {
    return Math.min(subtotal, Math.max(0, rawValue))
  }

  return 0
}

function getDiscountAmount(
  mode: DiscountMode,
  normalizedValue: number,
  subtotal: number
) {
  if (mode === "percent") {
    return subtotal * (normalizedValue / 100)
  }

  if (mode === "amount") {
    return normalizedValue
  }

  return 0
}

function getDiscountType(mode: DiscountMode) {
  if (mode === "percent") return "PORCENTAJE" as const
  if (mode === "amount") return "MONTO" as const
  return null
}

function mapColorFilters(payload: unknown): ColorFilterOption[] {
  const pageData = payload as ColorPageResponse<Color> | null
  const content = Array.isArray(pageData?.content) ? pageData.content : []

  return content
    .filter((color) => {
      if (typeof color?.idColor !== "number" || color.idColor <= 0) return false
      const estado = String(color?.estado ?? "").trim().toUpperCase()
      return !estado || estado === "ACTIVO"
    })
    .map((color) => {
      const name = color.nombre?.trim()
      return {
        id: color.idColor,
        name: name && name.length > 0 ? name : `Color #${color.idColor}`,
        hex: color.codigo,
      }
    })
}

function mapCategoryFilters(payload: unknown): CategoryFilterOption[] {
  const pageData = payload as CategoriaPageResponse<Categoria> | null
  const content = Array.isArray(pageData?.content) ? pageData.content : []

  return content
    .filter((categoria) => {
      if (typeof categoria?.idCategoria !== "number" || categoria.idCategoria <= 0) {
        return false
      }
      const estado = String(categoria?.estado ?? "").trim().toUpperCase()
      return !estado || estado === "ACTIVO"
    })
    .map((categoria) => {
      const name = categoria.nombreCategoria?.trim()
      return {
        id: categoria.idCategoria,
        name: name && name.length > 0 ? name : `Categoria #${categoria.idCategoria}`,
      }
    })
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null
}

function extractVentaInsertResponse(payload: unknown): VentaInsertResponse | null {
  const source = asRecord(payload)
  if (!source) return null

  const nestedCandidates = [source.response, source.data, source.venta]
    .map((value) => asRecord(value))
    .filter((value): value is Record<string, unknown> => value !== null)

  const candidates = [source, ...nestedCandidates]

  for (const candidate of candidates) {
    const idVenta = Number(candidate.idVenta ?? candidate.id_venta ?? candidate.id)
    if (!Number.isFinite(idVenta) || idVenta <= 0) continue

    return {
      idVenta,
      sunatEstado:
        typeof candidate.sunatEstado === "string" && candidate.sunatEstado.trim()
          ? candidate.sunatEstado
          : null,
      sunatXmlNombre:
        typeof candidate.sunatXmlNombre === "string" && candidate.sunatXmlNombre.trim()
          ? candidate.sunatXmlNombre
          : null,
      sunatZipNombre:
        typeof candidate.sunatZipNombre === "string" && candidate.sunatZipNombre.trim()
          ? candidate.sunatZipNombre
          : null,
      sunatCdrNombre:
        typeof candidate.sunatCdrNombre === "string" && candidate.sunatCdrNombre.trim()
          ? candidate.sunatCdrNombre
          : null,
    }
  }

  return null
}

function buildVentaDetalleDescripcion(item: CartItemData): string {
  const parts = [item.nombre.trim(), item.color.trim(), item.talla.trim()].filter(Boolean)
  return parts.join(" ").trim() || item.nombre
}

function normalizeStockLimit(stockDisponible?: number | null) {
  if (typeof stockDisponible !== "number" || !Number.isFinite(stockDisponible)) {
    return null
  }

  return Math.max(0, Math.trunc(stockDisponible))
}

function hasAvailableStock(stockDisponible?: number | null) {
  const stockLimit = normalizeStockLimit(stockDisponible)
  return stockLimit === null || stockLimit > 0
}

function clampCartQuantity(cantidad: number, stockDisponible?: number | null) {
  const normalizedQuantity = Math.max(1, Math.trunc(cantidad))
  const stockLimit = normalizeStockLimit(stockDisponible)

  if (stockLimit === null || stockLimit < 1) {
    return normalizedQuantity
  }

  return Math.min(normalizedQuantity, stockLimit)
}

function toClienteFromSelection(selection: ClientSelection): Cliente | null {
  if (selection.idCliente === null) return null

  return {
    idCliente: selection.idCliente,
    tipoDocumento: selection.tipoDocumento ?? "SIN_DOC",
    nroDocumento: selection.nroDocumento ?? "",
    nombres: selection.nombre,
    telefono: selection.telefono ?? "",
    correo: selection.correo ?? "",
    direccion: selection.direccion ?? "",
    estado: selection.estado ?? "ACTIVO",
    fechaCreacion: "",
    idEmpresa: null,
    nombreEmpresa: "",
    idUsuarioCreacion: null,
    nombreUsuarioCreacion: "",
  }
}

export default function VentasPage() {
  const router = useRouter()
  const { user } = useAuth()
  const isAdmin = user?.rol === "ADMINISTRADOR"
  const canManageStock = roleCanManageStock(user?.rol)
  const userHasSucursal = hasValidSucursalId(user?.idSucursal)
  const userSucursales = user?.sucursalesPermitidas ?? []
  const hasMultipleSucursales = !isAdmin && userSucursales.length > 1
  const [catalogViewMode, setCatalogViewMode] = useCatalogViewMode()
  const isVariantView = catalogViewMode === "variantes"
  const [selectionMode, setSelectionMode] = useSalesSelectionMode()

  const [selectedSucursalId, setSelectedSucursalId] = useState<number | null>(
    userHasSucursal ? user.idSucursal : null
  )
  const [pendingSucursalChange, setPendingSucursalChange] = useState<string | null>(null)
  const [addProductSheetOpen, setAddProductSheetOpen] = useState(false)
  const [sucursalSheetOpen, setSucursalSheetOpen] = useState(false)
  const [comprobanteSheetOpen, setComprobanteSheetOpen] = useState(false)
  const [clienteSheetOpen, setClienteSheetOpen] = useState(false)
  const [sheetSearchSucursal, setSheetSearchSucursal] = useState("")
  const [sheetSearchComprobante, setSheetSearchComprobante] = useState("")
  const [stockModalOpen, setStockModalOpen] = useState(false)
  const [stockModalSession, setStockModalSession] = useState(0)
  const [stockModalDefaults, setStockModalDefaults] = useState<{
    idSucursal?: number | null
    codigoBarras?: string | null
    query?: string | null
  }>({})

  const {
    sucursales,
    getSucursalById,
    getSucursalOptionById,
    loadingSucursales,
    errorSucursales,
    searchSucursal,
    setSearchSucursal,
  } = useSucursalOptions(isAdmin)

  const nonAdminSucursalVentaOptions = useMemo<ComboboxOption[]>(
    () =>
      hasMultipleSucursales
        ? userSucursales
            .filter((s) => !s.tipoSucursal || s.tipoSucursal === "VENTA")
            .map((s) => ({ value: String(s.idSucursal), label: s.nombreSucursal }))
        : [],
    [hasMultipleSucursales, userSucursales],
  )

  const sucursalesVenta = useMemo(
    () => sucursales.filter((sucursal) => sucursal.tipo === "VENTA"),
    [sucursales]
  )

  const sucursalesVentaIds = useMemo(
    () => new Set(sucursalesVenta.map((sucursal) => sucursal.idSucursal)),
    [sucursalesVenta]
  )

  const defaultAdminSucursalId = useMemo(
    () =>
      isAdmin &&
      hasValidSucursalId(user?.idSucursal) &&
      sucursalesVentaIds.has(user.idSucursal)
        ? user.idSucursal
        : null,
    [isAdmin, sucursalesVentaIds, user]
  )

  const effectiveSelectedSucursalId =
    hasValidSucursalId(selectedSucursalId) &&
    (isAdmin ? sucursalesVentaIds.has(selectedSucursalId) : true)
      ? selectedSucursalId
      : isAdmin
        ? defaultAdminSucursalId
        : userHasSucursal
          ? user.idSucursal
          : null

  const hasSelectedSucursal = hasValidSucursalId(effectiveSelectedSucursalId)
  const resolvedSucursalId = isAdmin
    ? hasSelectedSucursal
      ? effectiveSelectedSucursalId
      : null
    : hasMultipleSucursales
      ? hasSelectedSucursal
        ? effectiveSelectedSucursalId
        : null
      : userHasSucursal
        ? user?.idSucursal ?? null
        : null

  const {
    search: searchProductos,
    setSearch: setSearchProductos,
    idCategoriaFilter: idCategoriaFilterProductos,
    idColorFilter: idColorFilterProductos,
    conOfertaFilter: conOfertaFilterProductos,
    setIdCategoriaFilter: setIdCategoriaFilterProductos,
    setIdColorFilter: setIdColorFilterProductos,
    setConOfertaFilter: setConOfertaFilterProductos,
    displayedProductos,
    displayedTotalElements: displayedTotalElementsProductos,
    displayedTotalPages: displayedTotalPagesProductos,
    displayedPage: displayedPageProductos,
    displayedLoading: displayedLoadingProductos,
    setDisplayedPage: setDisplayedPageProductos,
    error: errorProductosListado,
    refreshCurrentView: refreshProductosView,
  } = useProductos(!isVariantView && resolvedSucursalId !== null, resolvedSucursalId, true, true)
  const {
    search: searchVariantes,
    setSearch: setSearchVariantes,
    idCategoriaFilter: idCategoriaFilterVariantes,
    idColorFilter: idColorFilterVariantes,
    conOfertaFilter: conOfertaFilterVariantes,
    setIdCategoriaFilter: setIdCategoriaFilterVariantes,
    setIdColorFilter: setIdColorFilterVariantes,
    setConOfertaFilter: setConOfertaFilterVariantes,
    displayedCatalogVariants,
    displayedTotalElements: displayedTotalElementsVariantes,
    displayedTotalPages: displayedTotalPagesVariantes,
    displayedPage: displayedPageVariantes,
    displayedLoading: displayedLoadingVariantes,
    setDisplayedPage: setDisplayedPageVariantes,
    error: errorVariantesListado,
    refreshCurrentView: refreshVariantesView,
  } = useCatalogoVariantes(isVariantView && resolvedSucursalId !== null, resolvedSucursalId, true, true)
  const {
    search: sheetSearch,
    setSearch: setSheetSearch,
    idCategoriaFilter: sheetIdCategoriaFilter,
    idColorFilter: sheetIdColorFilter,
    conOfertaFilter: sheetConOfertaFilter,
    setIdCategoriaFilter: setSheetIdCategoriaFilter,
    setIdColorFilter: setSheetIdColorFilter,
    setConOfertaFilter: setSheetConOfertaFilter,
    displayedCatalogVariants: sheetCatalogVariants,
    displayedTotalElements: sheetTotalElements,
    displayedTotalPages: sheetTotalPages,
    displayedPage: sheetPage,
    displayedLoading: sheetLoading,
    setDisplayedPage: setSheetPage,
    error: sheetError,
    refreshCurrentView: refreshSheetView,
  } = useCatalogoVariantes(addProductSheetOpen && resolvedSucursalId !== null, resolvedSucursalId, true, true)
  const [cart, setCart] = useState<CartItemData[]>([])
  const [selectedPayment, setSelectedPayment] = useState<PaymentKey | null>(null)
  const [paymentOperationCode, setPaymentOperationCode] = useState("")
  const [paymentDate, setPaymentDate] = useState(() => getTodayLocalDate())
  const [paymentTime, setPaymentTime] = useState("")
  const [paymentDateTimeError, setPaymentDateTimeError] = useState("")
  const paymentMeridiem = getPaymentMeridiem(paymentTime)
  const [selectedClient, setSelectedClient] = useState<ClientSelection>(DEFAULT_CLIENT)
  const [missingClientDialogOpen, setMissingClientDialogOpen] = useState(false)
  const [clientSelectOpenSignal, setClientSelectOpenSignal] = useState(0)
  const [editClientTarget, setEditClientTarget] = useState<Cliente | null>(null)
  const [clientCreatePrefill, setClientCreatePrefill] = useState<ClienteCreatePrefill | null>(null)
  const [isClientCreateOpen, setIsClientCreateOpen] = useState(false)
  const [isPaymentDrawerOpen, setIsPaymentDrawerOpen] = useState(false)
  const [discount, setDiscount] = useState<DiscountState>(() => createEmptyDiscountState())
  const [discountDraft, setDiscountDraft] = useState<DiscountState>(() => createEmptyDiscountState())
  const [isDiscountEditorActive, setIsDiscountEditorActive] = useState(false)
  const [selectedComprobanteId, setSelectedComprobanteId] = useState("")
  const [submittingVenta, setSubmittingVenta] = useState(false)
  const [autoOpenDoc, setAutoOpenDoc] = useState(
    () => typeof window !== "undefined" ? localStorage.getItem("pos_auto_open_doc") !== "0" : true
  )
  const [autoOpenDocType, setAutoOpenDocType] = useState<"pdf" | "ticket">(
    () => {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("pos_auto_open_doc_type")
        return stored === "ticket" ? "ticket" : "pdf"
      }
      return "pdf"
    }
  )
  const [modalProduct, setModalProduct] = useState<ProductoResumen | null>(null)
  const [modalVariantSelection, setModalVariantSelection] = useState<CatalogVariantSelection | null>(null)
  const [categoriasDisponibles, setCategoriasDisponibles] = useState<CategoryFilterOption[]>([])
  const [categoryPage, setCategoryPage] = useState(0)
  const [categoryTotalPages, setCategoryTotalPages] = useState(1)
  const [coloresDisponibles, setColoresDisponibles] = useState<ColorFilterOption[]>([])
  const [colorPage, setColorPage] = useState(0)
  const [colorTotalPages, setColorTotalPages] = useState(1)
  const handleBarcodeScanSuccess = useCallback(
    (data: VarianteEscanearResponse) => {
      const priceOptions: import("@/lib/types/venta-price").VentaLineaPrecioOption[] = [
        { type: "normal", label: "Precio Unidad", precio: data.precio, description: "Precio regular" },
      ]

      if (
        typeof data.precioOferta === "number" &&
        data.precioOferta > 0 &&
        data.precioOferta < data.precio &&
        data.precioVigente === data.precioOferta
      ) {
        const expDesc =
          data.ofertaFin
            ? `Hasta ${new Date(data.ofertaFin).toLocaleDateString("es-PE")}`
            : "Oferta vigente"
        priceOptions.push({ type: "oferta", label: "Precio Oferta", precio: data.precioOferta, description: expDesc })
      }

      if (typeof data.precioMayor === "number" && data.precioMayor > 0) {
        priceOptions.push({ type: "mayor", label: "Precio por Mayor", precio: data.precioMayor, description: "Precio por mayor" })
      }

      const defaultType = priceOptions.some((o) => o.type === "oferta") ? "oferta" as const : "normal" as const
      const selectedPrice = priceOptions.find((o) => o.type === defaultType)?.precio ?? data.precioVigente

      const imageUrl = data.imagenPrincipal?.url ?? data.imagenPrincipal?.urlThumb ?? null

      setCart((previous) => {
        const index = previous.findIndex((item) => item.varianteId === data.idProductoVariante)
        if (index >= 0) {
          return previous.map((item, idx) => {
            if (idx !== index) return item
            return {
              ...item,
              cantidad: clampCartQuantity(item.cantidad + 1, data.stock),
              precio: selectedPrice,
              precioSeleccionado: item.precioSeleccionado ?? defaultType,
              preciosDisponibles: priceOptions,
              stockDisponible: data.stock,
              imageUrl: imageUrl ?? item.imageUrl ?? null,
            }
          })
        }

        return [
          ...previous,
          {
            id: data.producto.idProducto,
            varianteId: data.idProductoVariante,
            nombre: data.producto.nombre,
            precio: selectedPrice,
            precioSeleccionado: defaultType,
            preciosDisponibles: priceOptions,
            cantidad: 1,
            stockDisponible: data.stock,
            talla: data.talla.nombre,
            color: data.color.nombre,
            imageUrl,
          },
        ]
      })


      toast.success(`${data.producto.nombre} - ${data.color.nombre} ${data.talla.nombre} agregado`)
    },
    []
  )

  const openStockModal = useCallback((defaults: {
    idSucursal?: number | null
    codigoBarras?: string | null
    query?: string | null
  }) => {
    setStockModalDefaults(defaults)
    setStockModalSession((prev) => prev + 1)
    setStockModalOpen(true)
  }, [])

  const handleBarcodeScanError = useCallback(
    (message: string, context?: import("@/lib/hooks/useBarcodeScan").BarcodeScanErrorContext) => {
      const isStockError = /no tiene stock disponible/i.test(message)
      if (isStockError && context && canManageStock) {
        toast.error(message, {
          description: "Puedes registrar una entrada de stock.",
          action: {
            label: "Agregar stock",
            onClick: () => openStockModal({
              idSucursal: context.idSucursal,
              codigoBarras: context.codigoBarras,
            }),
          },
        })
      } else {
        toast.error(message)
      }
    },
    [canManageStock, openStockModal]
  )

  const { scan: scanBarcode, scanning: scanningBarcode } = useBarcodeScan({
    idSucursal: resolvedSucursalId,
    onSuccess: handleBarcodeScanSuccess,
    onError: handleBarcodeScanError,
  })

  const { active: scannerActive, toggle: toggleScanner } = useGlobalBarcodeScanner({
    onScan: scanBarcode,
  })

  const { createCliente } = useClienteCreate({
    successMessage: "Cliente creado y seleccionado",
  })


  useEffect(() => {
    const fetchCategorias = async () => {
      if (resolvedSucursalId === null) {
        setCategoriasDisponibles([])
        setCategoryTotalPages(1)
        return
      }

      try {
        const params = new URLSearchParams({ page: String(categoryPage) })
        if (resolvedSucursalId) params.set("idSucursal", String(resolvedSucursalId))
        const response = await authFetch(`/api/categoria/listar?${params.toString()}`)
        const data = await parseJsonSafe(response)

        if (!response.ok) {
          setCategoriasDisponibles([])
          setCategoryTotalPages(1)
          return
        }

        const pageData = data as CategoriaPageResponse<Categoria> | null
        const totalPages =
          typeof pageData?.totalPages === "number" && pageData.totalPages > 0
            ? pageData.totalPages
            : 1

        if (categoryPage > totalPages - 1) {
          setCategoryPage(Math.max(0, totalPages - 1))
          return
        }

        setCategoriasDisponibles(mapCategoryFilters(data))
        setCategoryTotalPages(totalPages)
      } catch {
        setCategoriasDisponibles([])
        setCategoryTotalPages(1)
      }
    }

    void fetchCategorias()
  }, [categoryPage, resolvedSucursalId])

  useEffect(() => {
    const fetchColores = async () => {
      if (resolvedSucursalId === null) {
        setColoresDisponibles([])
        setColorTotalPages(1)
        return
      }

      try {
        const response = await authFetch(`/api/color/listar?page=${colorPage}`)
        const data = await parseJsonSafe(response)

        if (!response.ok) {
          setColoresDisponibles([])
          setColorTotalPages(1)
          return
        }

        const pageData = data as ColorPageResponse<Color> | null
        const totalPages =
          typeof pageData?.totalPages === "number" && pageData.totalPages > 0
            ? pageData.totalPages
            : 1

        if (colorPage > totalPages - 1) {
          setColorPage(Math.max(0, totalPages - 1))
          return
        }

        setColoresDisponibles(mapColorFilters(data))
        setColorTotalPages(totalPages)
      } catch {
        setColoresDisponibles([])
        setColorTotalPages(1)
      }
    }

    void fetchColores()
  }, [colorPage, resolvedSucursalId])

  const sucursalVentaOptions = useMemo<ComboboxOption[]>(
    () => sucursalesVenta.map((sucursal) => buildSucursalComboboxOption(sucursal)),
    [sucursalesVenta]
  )

  const sucursalComboboxOptions = useMemo<ComboboxOption[]>(
    () => {
      if (!hasSelectedSucursal) return sucursalVentaOptions

      const selectedSucursal = getSucursalById(effectiveSelectedSucursalId)
      const selectedOption =
        selectedSucursal?.tipo === "VENTA"
          ? buildSucursalComboboxOption(selectedSucursal)
          : getSucursalOptionById(effectiveSelectedSucursalId)

      return !sucursalVentaOptions.some(
        (option) => option.value === String(effectiveSelectedSucursalId)
      )
        ? [selectedOption, ...sucursalVentaOptions]
        : sucursalVentaOptions
    },
    [
      effectiveSelectedSucursalId,
      getSucursalById,
      getSucursalOptionById,
      hasSelectedSucursal,
      sucursalVentaOptions,
    ]
  )

  const {
    comprobantes,
    comprobanteOptions,
    loadingComprobantes,
    errorComprobantes,
    searchComprobante,
    setSearchComprobante,
  } = useComprobanteOptions({
    enabled: true,
    habilitadoVenta: true,
  })
  const {
    methods: activeMetodosPago,
    error: errorMetodosPago,
  } = useMetodosPagoActivos({
    enabled: resolvedSucursalId !== null,
    idSucursal: resolvedSucursalId,
  })

  const effectiveSelectedComprobanteId = useMemo(() => {
    if (comprobanteOptions.length === 0) return ""
    const exists = comprobanteOptions.some(
      (option) => option.value === selectedComprobanteId
    )
    return exists ? selectedComprobanteId : comprobanteOptions[0].value
  }, [comprobanteOptions, selectedComprobanteId])

  const selectedComprobante = useMemo(
    () =>
      comprobantes.find(
        (item) => String(item.idComprobante) === effectiveSelectedComprobanteId
      ) ?? null,
    [comprobantes, effectiveSelectedComprobanteId]
  )
  const clienteTipoDocumentoFilter = useMemo(() => {
    const tipoComprobante = selectedComprobante?.tipoComprobante?.trim().toUpperCase()
    return tipoComprobante === "FACTURA" ? "RUC" : null
  }, [selectedComprobante?.tipoComprobante])
  const requiresRucClient = clienteTipoDocumentoFilter === "RUC"
  const selectedClientHasRuc =
    selectedClient.idCliente !== null &&
    selectedClient.tipoDocumento?.trim().toUpperCase() === "RUC"
  const clientFieldPlaceholder = requiresRucClient
    ? "Elige un cliente con RUC"
    : "Cliente Generico"
  const clientSearchPlaceholder = requiresRucClient
    ? "Buscar cliente por RUC o razon social..."
    : "Buscar cliente..."
  const showIgvSummary = useMemo(
    () => appliesIgvForComprobante(selectedComprobante?.tipoComprobante),
    [selectedComprobante?.tipoComprobante]
  )
  const safeCategoryPage = Math.max(
    0,
    Math.min(categoryPage, Math.max(0, categoryTotalPages - 1))
  )
  const canGoPrevCategoryPage = safeCategoryPage > 0
  const canGoNextCategoryPage = safeCategoryPage < categoryTotalPages - 1

  const handleNextCategoryPage = useCallback(() => {
    if (!canGoNextCategoryPage) return
    setCategoryPage((previous) => previous + 1)
  }, [canGoNextCategoryPage])

  const handlePrevCategoryPage = useCallback(() => {
    if (!canGoPrevCategoryPage) return
    setCategoryPage((previous) => Math.max(0, previous - 1))
  }, [canGoPrevCategoryPage])

  const safeColorPage = Math.max(0, Math.min(colorPage, Math.max(0, colorTotalPages - 1)))
  const canGoPrevColorPage = safeColorPage > 0
  const canGoNextColorPage = safeColorPage < colorTotalPages - 1

  const handleNextColorPage = useCallback(() => {
    if (!canGoNextColorPage) return
    setColorPage((previous) => previous + 1)
  }, [canGoNextColorPage])

  const handlePrevColorPage = useCallback(() => {
    if (!canGoPrevColorPage) return
    setColorPage((previous) => Math.max(0, previous - 1))
  }, [canGoPrevColorPage])

  const cartQtyByProduct = useMemo(() => {
    const quantities = new Map<number, number>()

    cart.forEach((item) => {
      quantities.set(item.id, (quantities.get(item.id) ?? 0) + item.cantidad)
    })

    return quantities
  }, [cart])
  const search = isVariantView ? searchVariantes : searchProductos
  const idCategoriaFilter = isVariantView ? idCategoriaFilterVariantes : idCategoriaFilterProductos
  const idColorFilter = isVariantView ? idColorFilterVariantes : idColorFilterProductos
  const conOfertaFilter = isVariantView ? conOfertaFilterVariantes : conOfertaFilterProductos
  const shouldShowCatalogFilters = resolvedSucursalId !== null
  const displayedTotalElements = isVariantView
    ? displayedTotalElementsVariantes
    : displayedTotalElementsProductos
  const displayedTotalPages = isVariantView
    ? displayedTotalPagesVariantes
    : displayedTotalPagesProductos
  const displayedPage = isVariantView ? displayedPageVariantes : displayedPageProductos
  const displayedLoading = isVariantView ? displayedLoadingVariantes : displayedLoadingProductos
  const errorProductos = isVariantView ? errorVariantesListado : errorProductosListado
  const refreshCurrentView = isVariantView ? refreshVariantesView : refreshProductosView
  const visibleCatalogCount = isVariantView
    ? displayedCatalogVariants.length
    : displayedProductos.length

  const currentSucursalDisplayName = useMemo(() => {
    if (isAdmin) {
      if (!hasSelectedSucursal) return "Selecciona sucursal"
      const found = sucursalComboboxOptions.find(
        (o) => o.value === String(effectiveSelectedSucursalId)
      )
      return found?.label || `Sucursal #${effectiveSelectedSucursalId}`
    }
    if (hasMultipleSucursales) {
      if (!hasSelectedSucursal) return "Selecciona sucursal"
      const found = nonAdminSucursalVentaOptions.find(
        (o) => o.value === String(effectiveSelectedSucursalId)
      )
      return found?.label || user?.nombreSucursal || `Sucursal #${effectiveSelectedSucursalId}`
    }
    return userHasSucursal
      ? user?.nombreSucursal || `Sucursal #${user?.idSucursal}`
      : "Sin sucursal asignada"
  }, [isAdmin, hasMultipleSucursales, userHasSucursal, user, hasSelectedSucursal, sucursalComboboxOptions, effectiveSelectedSucursalId, nonAdminSucursalVentaOptions])

  const currentComprobanteDisplayName = useMemo(() => {
    if (!selectedComprobante) {
      if (loadingComprobantes) return "Cargando..."
      return "Selecciona comprobante"
    }
    return `${selectedComprobante.tipoComprobante} ${selectedComprobante.serie}`
  }, [selectedComprobante, loadingComprobantes])

  const sucursalSheetOptions = isAdmin
    ? [{ value: "", label: "Todas las sucursales" }, ...sucursalComboboxOptions]
    : hasMultipleSucursales
      ? nonAdminSucursalVentaOptions
      : []

  const filteredSucursalSheetOptions = useMemo(() => {
    if (!sheetSearchSucursal.trim()) return sucursalSheetOptions
    const lower = sheetSearchSucursal.toLowerCase()
    return sucursalSheetOptions.filter((o) => o.label.toLowerCase().includes(lower))
  }, [sucursalSheetOptions, sheetSearchSucursal])

  useEffect(() => {
    if (!requiresRucClient) return
    if (selectedClientHasRuc) return
    if (selectedClient.idCliente === null) return

    setSelectedClient(DEFAULT_CLIENT)
  }, [requiresRucClient, selectedClient.idCliente, selectedClientHasRuc])

  const filteredComprobanteSheetOptions = useMemo(() => {
    if (!sheetSearchComprobante.trim()) return comprobanteOptions
    const lower = sheetSearchComprobante.toLowerCase()
    return comprobanteOptions.filter((o) => o.label.toLowerCase().includes(lower))
  }, [comprobanteOptions, sheetSearchComprobante])

  const subtotal = cart.reduce((sum, item) => sum + item.precio * item.cantidad, 0)
  const totalItems = cart.reduce((sum, item) => sum + item.cantidad, 0)
  const parsedDiscountValue = parseDiscountValue(discount.value)
  const normalizedDiscountValue = useMemo(
    () => getNormalizedDiscountValue(discount.mode, parsedDiscountValue, subtotal),
    [discount.mode, parsedDiscountValue, subtotal]
  )
  const discountAmount = useMemo(() => {
    return getDiscountAmount(discount.mode, normalizedDiscountValue, subtotal)
  }, [discount.mode, normalizedDiscountValue, subtotal])
  const total = Math.max(0, subtotal - discountAmount)
  const payloadDiscountValue = normalizedDiscountValue
  const payloadDiscountType = useMemo(() => {
    return payloadDiscountValue > 0 ? getDiscountType(discount.mode) : null
  }, [discount.mode, payloadDiscountValue])
  const parsedDiscountDraftValue = parseDiscountValue(discountDraft.value)
  const normalizedDiscountDraftValue = useMemo(
    () => getNormalizedDiscountValue(discountDraft.mode, parsedDiscountDraftValue, subtotal),
    [discountDraft.mode, parsedDiscountDraftValue, subtotal]
  )
  const discountDraftAmount = useMemo(() => {
    return getDiscountAmount(discountDraft.mode, normalizedDiscountDraftValue, subtotal)
  }, [discountDraft.mode, normalizedDiscountDraftValue, subtotal])
  const draftTotal = Math.max(0, subtotal - discountDraftAmount)
  const visibleDiscountAmount = isDiscountEditorActive ? discountDraftAmount : discountAmount
  const selectedMetodoPago = useMemo(() => {
    if (!selectedPayment || !activeMetodosPago) return null
    return activeMetodosPago.find((method) => method.nombre === selectedPayment) ?? null
  }, [activeMetodosPago, selectedPayment])
  const requiresOperationCode = selectedMetodoPago?.requiereCodigoOperacion === true
  const requiresPaymentDate = selectedMetodoPago?.requiereFechaPago === true
  const requiresPaymentTime = selectedMetodoPago?.requiereHoraPago === true
  const requiresPaymentDateTime = requiresPaymentDate || requiresPaymentTime
  const canContinueToPayment =
    cart.length > 0 &&
    resolvedSucursalId !== null &&
    selectedComprobante !== null &&
    (!requiresRucClient || selectedClientHasRuc)
  const hasValidPaymentOperationCode = paymentOperationCode.trim().length > 0
  const hasValidPaymentDate = paymentDate.trim().length > 0
  const hasValidPaymentTime = paymentTime.trim().length > 0
  const hasValidPaymentDateTime =
    (!requiresPaymentDateTime || hasValidPaymentDate) &&
    (!requiresPaymentTime || hasValidPaymentTime)
  const canConfirm =
    canContinueToPayment &&
    selectedPayment !== null &&
    selectedMetodoPago !== null &&
    (!requiresOperationCode || hasValidPaymentOperationCode) &&
    hasValidPaymentDateTime

  const continueHint = useMemo(() => {
    if (cart.length === 0) return "Agrega al menos una variante"
    if (resolvedSucursalId === null) {
      return isAdmin || hasMultipleSucursales
        ? "Selecciona una sucursal"
        : "Tu usuario no tiene sucursal asignada"
    }
    if (selectedComprobante === null) {
      if (loadingComprobantes) return "Cargando tipos de comprobante..."
      if (errorComprobantes) return errorComprobantes
      return "Selecciona un tipo de comprobante"
    }
    if (requiresRucClient && !selectedClientHasRuc) {
      return "Selecciona un cliente con RUC para emitir factura"
    }
    return ""
  }, [
    cart.length,
    errorComprobantes,
    hasMultipleSucursales,
    isAdmin,
    loadingComprobantes,
    requiresRucClient,
    resolvedSucursalId,
    selectedClientHasRuc,
    selectedComprobante,
  ])
  const paymentHint = useMemo(() => {
    if (errorMetodosPago) return errorMetodosPago
    if (!activeMetodosPago) return "Cargando metodos de pago..."
    if (activeMetodosPago.length === 0) return "No hay metodos de pago activos"
    if (selectedPayment === null) return "Selecciona un metodo de pago"
    if (selectedMetodoPago === null) return "Selecciona un metodo de pago valido"
    if (requiresOperationCode && !paymentOperationCode.trim()) return "Ingresa el codigo de operacion"
    if (requiresPaymentDateTime && !paymentDate.trim()) return "Ingresa la fecha de operacion"
    if (requiresPaymentTime && !paymentTime.trim()) return "Ingresa la hora de operacion"
    return ""
  }, [
    activeMetodosPago,
    errorMetodosPago,
    paymentDate,
    paymentOperationCode,
    paymentTime,
    requiresOperationCode,
    requiresPaymentDateTime,
    requiresPaymentTime,
    selectedMetodoPago,
    selectedPayment,
  ])
  const isPaymentStepActive = isPaymentDrawerOpen
  const footerTotal = isDiscountEditorActive && !isPaymentStepActive ? draftTotal : total
  const footerIgv = useMemo(
    () => calculateIncludedIgvAmount(footerTotal, DEFAULT_IGV_PORCENTAJE),
    [footerTotal]
  )
  const isPrimaryActionDisabled = isPaymentStepActive
    ? !canConfirm || submittingVenta
    : !canContinueToPayment || submittingVenta
  const primaryActionHint = isPaymentStepActive ? paymentHint : continueHint

  useEffect(() => {
    setSelectedPayment(null)
    setPaymentOperationCode("")
    setPaymentDate(getTodayLocalDate())
    setPaymentTime("")
    setPaymentDateTimeError("")
  }, [resolvedSucursalId])

  useEffect(() => {
    if (!selectedPayment || !activeMetodosPago) return
    const exists = activeMetodosPago.some((method) => method.nombre === selectedPayment)
    if (!exists) {
      setSelectedPayment(null)
      setPaymentOperationCode("")
      setPaymentDate(getTodayLocalDate())
      setPaymentTime("")
      setPaymentDateTimeError("")
    }
  }, [activeMetodosPago, selectedPayment])

  const applySucursalChange = useCallback((value: string) => {
    const nextValue = Number(value)
    setSelectedSucursalId(Number.isFinite(nextValue) ? nextValue : null)
    setCategoryPage(0)
    setColorPage(0)
    setIdCategoriaFilterProductos(null)
    setIdColorFilterProductos(null)
    setIdCategoriaFilterVariantes(null)
    setIdColorFilterVariantes(null)
    setCart([])
  }, [setIdCategoriaFilterProductos, setIdColorFilterProductos, setIdCategoriaFilterVariantes, setIdColorFilterVariantes])

  const handleSucursalChange = useCallback((value: string) => {
    if (cart.length > 0) {
      setPendingSucursalChange(value)
      return
    }
    applySucursalChange(value)
  }, [cart.length, applySucursalChange])

  const handleConfirmSucursalChange = useCallback(() => {
    if (pendingSucursalChange !== null) {
      applySucursalChange(pendingSucursalChange)
      setPendingSucursalChange(null)
    }
  }, [pendingSucursalChange, applySucursalChange])

  const handleCancelSucursalChange = useCallback(() => {
    setPendingSucursalChange(null)
  }, [])

  const handleSearchChange = useCallback(
    (value: string) => {
      if (isVariantView) {
        setSearchVariantes(value)
        return
      }

      setSearchProductos(value)
    },
    [isVariantView, setSearchProductos, setSearchVariantes]
  )

  const handleCategoriaFilterChange = useCallback(
    (value: number | null) => {
      if (isVariantView) {
        setIdCategoriaFilterVariantes(value)
        return
      }

      setIdCategoriaFilterProductos(value)
    },
    [isVariantView, setIdCategoriaFilterProductos, setIdCategoriaFilterVariantes]
  )

  const handleColorFilterChange = useCallback(
    (value: number | null) => {
      if (isVariantView) {
        setIdColorFilterVariantes(value)
        return
      }

      setIdColorFilterProductos(value)
    },
    [isVariantView, setIdColorFilterProductos, setIdColorFilterVariantes]
  )

  const handleConOfertaFilterChange = useCallback(
    (value: boolean) => {
      if (isVariantView) {
        setConOfertaFilterVariantes(value)
        return
      }

      setConOfertaFilterProductos(value)
    },
    [isVariantView, setConOfertaFilterProductos, setConOfertaFilterVariantes]
  )

  const handleDisplayedPageChange = useCallback(
    (value: number | ((previous: number) => number)) => {
      if (isVariantView) {
        setDisplayedPageVariantes(value)
        return
      }

      setDisplayedPageProductos(value)
    },
    [isVariantView, setDisplayedPageProductos, setDisplayedPageVariantes]
  )

  const handleClientCreateOpenChange = useCallback((open: boolean) => {
    setIsClientCreateOpen(open)
    if (!open) {
      setClientCreatePrefill(null)
    }
  }, [])

  const handleClientCreateRequest = useCallback((prefill: ClienteCreatePrefill) => {
    setClientCreatePrefill(prefill)
    setIsClientCreateOpen(true)

  }, [])

  const handleClientCreated = useCallback((client: Cliente) => {
    setSelectedClient({
      idCliente: client.idCliente,
      nombre: client.nombres,
      tipoDocumento: client.tipoDocumento,
      nroDocumento: client.nroDocumento,
      telefono: client.telefono,
      correo: client.correo,
      direccion: client.direccion,
      estado: client.estado,
    })

  }, [])

  const handleSelectClientAndClose = useCallback((client: ClientSelection) => {
    setSelectedClient(client)
    setClienteSheetOpen(false)
  }, [])

  const handleEditSelectedClient = useCallback(() => {
    const target = toClienteFromSelection(selectedClient)
    if (!target) return
    setEditClientTarget(target)
  }, [selectedClient])

  const handleUpdateClientFromVenta = useCallback(
    async (id: number, payload: ClienteUpdateRequest) => {
      try {
        const response = await authFetch(`/api/cliente/actualizar/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })

        const data = await parseJsonSafe(response)
        if (!response.ok) {
          throw new Error(
            (data && typeof data.message === "string" && data.message) ||
              "No se pudo actualizar el cliente"
          )
        }

        toast.success(
          (data && typeof data.message === "string" && data.message) ||
            "Cliente actualizado exitosamente"
        )

        setSelectedClient((previous) =>
          previous.idCliente === id
            ? {
                ...previous,
                nombre: payload.nombres,
                tipoDocumento: payload.tipoDocumento,
                nroDocumento: payload.nroDocumento,
                telefono: payload.telefono,
                correo: payload.correo,
                direccion: payload.direccion,
                estado: payload.estado,
              }
            : previous
        )

        setEditClientTarget((previous) =>
          previous?.idCliente === id
            ? {
                ...previous,
                ...payload,
                idCliente: id,
                nombres: payload.nombres,
              }
            : previous
        )

        return true
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "No se pudo actualizar el cliente"
        )
        return false
      }
    },
    []
  )

  const closeModal = useCallback(() => {
    setModalProduct(null)
    setModalVariantSelection(null)
  }, [])

  const openProductModal = useCallback(
    (producto: ProductoResumen, colorId: number | null = null, tallaId: number | null = null) => {
      setModalVariantSelection(
        colorId !== null ? { colorId, tallaId: tallaId ?? 0 } : null
      )
      setModalProduct(producto)
    },
    []
  )

  const addVariantToCart = useCallback((variant: SelectedVariant) => {
    if (!hasAvailableStock(variant.stockDisponible)) {
      toast.error(`"${variant.nombre}" no tiene stock disponible`, {
        description: canManageStock ? "Puedes registrar una entrada de stock." : undefined,
        action: canManageStock ? {
          label: "Agregar stock",
          onClick: () => openStockModal({ idSucursal: resolvedSucursalId, query: variant.nombre }),
        } : undefined,
      })
      return
    }

    setCart((previous) => {
      const index = previous.findIndex((item) => item.varianteId === variant.varianteId)

      if (index >= 0) {
        return previous.map((item, idx) => {
          if (idx !== index) return item
          const stockDisponible = variant.stockDisponible ?? item.stockDisponible ?? null
          return {
            ...item,
            cantidad: clampCartQuantity(item.cantidad + variant.cantidad, stockDisponible),
            precio: variant.precio,
            precioSeleccionado: variant.precioSeleccionado,
            preciosDisponibles: variant.preciosDisponibles,
            stockDisponible,
            imageUrl: variant.imageUrl ?? item.imageUrl ?? null,
          }
        })
      }

      return [
        ...previous,
        {
          id: variant.id,
          varianteId: variant.varianteId,
          nombre: variant.nombre,
          precio: variant.precio,
          precioSeleccionado: variant.precioSeleccionado,
          preciosDisponibles: variant.preciosDisponibles,
          cantidad: clampCartQuantity(variant.cantidad, variant.stockDisponible),
          stockDisponible: variant.stockDisponible,
          talla: variant.talla,
          color: variant.color,
          imageUrl: variant.imageUrl ?? null,
        },
      ]
    })
  }, [canManageStock, openStockModal, resolvedSucursalId])

  const handleEditCartItemPrice = useCallback((item: CartItemData, newPrice: number) => {
    setCart((previous) =>
      previous.map((current) => {
        if (item.varianteId && current.varianteId) {
          return current.varianteId === item.varianteId
            ? { ...current, precio: newPrice, precioSeleccionado: "editado" }
            : current
        }
        return current.id === item.id && current.talla === item.talla && current.color === item.color
          ? { ...current, precio: newPrice, precioSeleccionado: "editado" }
          : current
      })
    )
  }, [])

  const handleSelectCatalogVariant = useCallback((variant: CatalogVariantItem) => {
    if (!variant.variantId || variant.variantId <= 0) {
      toast.error("La variante seleccionada no tiene un identificador valido.")
      return
    }

    const nextItem = buildCatalogVariantCartSelection(variant)

    if (!hasAvailableStock(nextItem.stockDisponible)) {
      toast.error(`"${variant.productName}" no tiene stock disponible`, {
        description: canManageStock ? "Puedes registrar una entrada de stock." : undefined,
        action: canManageStock ? {
          label: "Agregar stock",
          onClick: () => openStockModal({ idSucursal: resolvedSucursalId, query: variant.productName }),
        } : undefined,
      })
      return
    }

    setCart((previous) => {
      const index = previous.findIndex((item) => item.varianteId === nextItem.varianteId)

      if (index >= 0) {
        return previous.map((item, idx) => {
          if (idx !== index) return item

          const stockDisponible = nextItem.stockDisponible ?? item.stockDisponible ?? null

          return {
            ...item,
            cantidad: clampCartQuantity(item.cantidad + 1, stockDisponible),
            precioSeleccionado: item.precioSeleccionado ?? nextItem.precioSeleccionado,
            preciosDisponibles: item.preciosDisponibles ?? nextItem.preciosDisponibles,
            stockDisponible,
            imageUrl: item.imageUrl ?? nextItem.imageUrl ?? null,
          }
        })
      }

      return [...previous, nextItem]
    })

  }, [router])


  const handleSelectCartItemPrice = useCallback(
    (targetItem: CartItemData, priceType: VentaLineaPrecioTipo) => {
      setCart((previous) =>
        previous.map((item) => {
          const isSameItem =
            targetItem.varianteId && item.varianteId
              ? item.varianteId === targetItem.varianteId
              : item.id === targetItem.id &&
                item.talla === targetItem.talla &&
                item.color === targetItem.color

          if (!isSameItem) return item

          const selectedOption =
            item.preciosDisponibles?.find((option) => option.type === priceType) ?? null

          if (!selectedOption) return item

          return {
            ...item,
            precio: selectedOption.precio,
            precioSeleccionado: priceType,
          }
        })
      )

    },
    []
  )

  const updateQty = useCallback(
    (id: number, talla: string, color: string, delta: number, varianteId?: number) => {
      setCart((previous) =>
        previous.map((item) => {
          const isSameItem =
            varianteId && item.varianteId
              ? item.varianteId === varianteId
              : item.id === id && item.talla === talla && item.color === color

          if (!isSameItem) return item
          const nextQuantity =
            delta > 0
              ? clampCartQuantity(item.cantidad + delta, item.stockDisponible)
              : Math.max(1, item.cantidad + delta)

          return { ...item, cantidad: nextQuantity }
        })
      )
    },
    []
  )

  const removeFromCart = useCallback(
    (id: number, talla: string, color: string, varianteId?: number) => {
      setCart((previous) =>
        previous.filter((item) => {
          if (varianteId && item.varianteId) {
            return item.varianteId !== varianteId
          }

          return !(item.id === id && item.talla === talla && item.color === color)
        })
      )
    },
    []
  )

  const handleOpenDiscountEditor = useCallback(() => {
    setDiscountDraft(
      discount.mode === "none"
        ? {
            mode: "percent",
            value: "",
          }
        : { ...discount }
    )
    setIsDiscountEditorActive(true)

  }, [discount])

  const handleDiscountDraftModeChange = useCallback((mode: DiscountMode) => {
    setDiscountDraft((previous) => ({
      mode,
      value: previous.value,
    }))

  }, [])

  const handleDiscountDraftValueChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setDiscountDraft((previous) => ({
      ...previous,
      value: event.target.value,
    }))

  }, [])

  const handlePaymentOperationCodeChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setPaymentOperationCode(event.target.value)

    },
    []
  )

  const handlePaymentDateChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setPaymentDate(event.target.value)
      setPaymentDateTimeError("")

    },
    []
  )

  const handlePaymentTimeChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setPaymentTime(event.target.value)
      setPaymentDateTimeError("")

    },
    []
  )

  const commitDiscountDraft = useCallback(() => {
    if (normalizedDiscountDraftValue <= 0) {
      setDiscount(createEmptyDiscountState())
    } else {
      setDiscount({
        mode: discountDraft.mode,
        value: String(normalizedDiscountDraftValue),
      })
    }
    setIsDiscountEditorActive(false)

  }, [discountDraft.mode, normalizedDiscountDraftValue])

  const handleApplyDiscount = useCallback(() => {
    commitDiscountDraft()
  }, [commitDiscountDraft])

  const handleOpenPaymentDrawer = useCallback(() => {
    if (!canContinueToPayment || submittingVenta) return

    if (isDiscountEditorActive) {
      commitDiscountDraft()
    }

    setPaymentDateTimeError("")
    setPaymentDate((previous) => previous || getTodayLocalDate())

    setIsPaymentDrawerOpen(true)

  }, [
    canContinueToPayment,
    commitDiscountDraft,
    isDiscountEditorActive,
    submittingVenta,
  ])

  const handleReturnToCart = useCallback(() => {
    setIsPaymentDrawerOpen(false)

  }, [])

  const resetVentaDraft = useCallback(() => {
    setCart([])
    setSelectedPayment(null)
    setPaymentOperationCode("")
    setPaymentDate(getTodayLocalDate())
    setPaymentTime("")
    setPaymentDateTimeError("")
    setSelectedClient(DEFAULT_CLIENT)
    setIsPaymentDrawerOpen(false)
    setDiscount(createEmptyDiscountState())
    setDiscountDraft(createEmptyDiscountState())
    setIsDiscountEditorActive(false)

  }, [])

  const handleChooseClientFromWarning = useCallback(() => {
    setMissingClientDialogOpen(false)

    const shouldUseMobileSheet =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 639px)").matches

    if (shouldUseMobileSheet) {
      setIsPaymentDrawerOpen(false)
      setClienteSheetOpen(true)
      return
    }

    setClientSelectOpenSignal((previous) => previous + 1)
  }, [])

  const handleFinalizarVenta = useCallback(async (skipMissingClientWarning = false) => {
    if (!canConfirm || submittingVenta || !selectedPayment) return

    if (!skipMissingClientWarning && selectedClient.idCliente === null) {
      setMissingClientDialogOpen(true)
      return
    }

    const invalidItem = cart.find(
      (item) => typeof item.varianteId !== "number" || item.varianteId <= 0
    )

    if (invalidItem) {
      toast.error(`El item "${invalidItem.nombre}" no tiene idProductoVariante valido. Vuelve a seleccionarlo.`)
      return
    }

    if (!resolvedSucursalId) {
      toast.error("Debe seleccionar una sucursal para registrar la venta.")
      return
    }

    if (!selectedMetodoPago) {
      toast.error("Debe seleccionar un metodo de pago valido.")
      return
    }

    if (!selectedComprobante) {
      toast.error("Debe seleccionar un tipo de comprobante valido.")
      return
    }

    if (requiresOperationCode && !paymentOperationCode.trim()) {
      toast.error("Debe ingresar el codigo de operacion.")
      return
    }

    let normalizedPaymentDateTime: string | null = null
    if (requiresPaymentDateTime) {
      const effectivePaymentTime = requiresPaymentTime ? paymentTime : paymentTime || "00:00"
      normalizedPaymentDateTime = buildPaymentDateTime(paymentDate, effectivePaymentTime)
      if (!normalizedPaymentDateTime) {
        const message = requiresPaymentTime
          ? "Debe ingresar la fecha y hora del pago."
          : "Debe ingresar la fecha del pago."
        setPaymentDateTimeError(message)
        toast.error(message)
        return
      }
    }

    setSubmittingVenta(true)

    const ventaPromise = (async () => {
      const body: VentaCreateRequest = {
        idSucursal: resolvedSucursalId,
        idCliente: selectedClient.idCliente,
        tipoComprobante: selectedComprobante.tipoComprobante,
        serie: selectedComprobante.serie,
        moneda: "PEN",
        formaPago: "CONTADO",
        igvPorcentaje: DEFAULT_IGV_PORCENTAJE,
        descuentoTotal: payloadDiscountValue,
        tipoDescuento: payloadDiscountType,
        detalles: cart.map((item) => ({
          idProductoVariante: item.varianteId as number,
          descripcion: buildVentaDetalleDescripcion(item),
          cantidad: item.cantidad,
          unidadMedida: "NIU",
          codigoTipoAfectacionIgv: "10",
          precioUnitario: item.precio,
          descuento: 0,
        })),
        pagos: [
          {
            idMetodoPago: selectedMetodoPago.idMetodoPago,
            monto: total,
            codigoOperacion: requiresOperationCode ? paymentOperationCode.trim() : null,
            fecha: normalizedPaymentDateTime,
          },
        ],
      }

      const response = await authFetch("/api/venta/insertar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        const message =
          data && typeof data === "object" && "message" in data && typeof data.message === "string"
            ? data.message
            : data && typeof data === "object" && "error" in data && typeof data.error === "string"
              ? data.error
              : `Error ${response.status} al registrar la venta`
        throw new Error(message)
      }

      const ventaResponse = extractVentaInsertResponse(data)
      return {
        ventaId: ventaResponse?.idVenta ?? null,
        sunatEstado: ventaResponse?.sunatEstado ?? null,
      }
    })()

    toast.promise(ventaPromise, {
      loading: "Registrando venta...",
      success: ({ ventaId, sunatEstado }) => ({
        message: sunatEstado
          ? `Venta registrada - SUNAT ${sunatEstado}`
          : "Venta registrada",
        action: {
          label: ventaId ? "Ver venta" : "Ver historial",
          onClick: () => {
            router.push(ventaId ? `/ventas/historial/${ventaId}` : "/ventas/historial")
          },
        },
      }),
      error: (error) =>
        error instanceof Error
          ? error.message
          : "No se pudo conectar con el servidor. Intente nuevamente.",
    })

    void ventaPromise
      .then(({ ventaId }) => {
        resetVentaDraft()
        void refreshCurrentView()
        if (autoOpenDoc && ventaId) {
          void openVentaDocument(
            getVentaDownloadConfig(autoOpenDocType === "ticket" ? "ticket" : "comprobante", { idVenta: ventaId })
          )
        }
      })
      .catch(() => {
        // El feedback de error ya lo maneja toast.promise.
      })
      .finally(() => {
        setSubmittingVenta(false)
      })
  }, [
    canConfirm,
    cart,
    paymentDate,
    paymentOperationCode,
    paymentTime,
    refreshCurrentView,
    resolvedSucursalId,
    resetVentaDraft,
    router,
    selectedClient.idCliente,
    selectedComprobante,
    payloadDiscountType,
    payloadDiscountValue,
    selectedMetodoPago,
    selectedPayment,
    submittingVenta,
    total,
    autoOpenDoc,
    autoOpenDocType,
    requiresOperationCode,
    requiresPaymentDateTime,
    requiresPaymentTime,
  ])

  return (
    <>
      <ProductModal
        product={modalProduct}
        initialSelection={modalVariantSelection}
        idSucursal={resolvedSucursalId}
        onClose={closeModal}
        onConfirm={addVariantToCart}
      />

      <ClienteCreateDialog
        open={isClientCreateOpen}
        onOpenChange={handleClientCreateOpenChange}
        onCreate={createCliente}
        prefill={clientCreatePrefill}
        onCreated={handleClientCreated}
      />

      <ClienteEditDialog
        open={editClientTarget !== null}
        cliente={editClientTarget}
        onOpenChange={(open) => {
          if (!open) setEditClientTarget(null)
        }}
        onUpdate={handleUpdateClientFromVenta}
      />

      <Dialog
        open={pendingSucursalChange !== null}
        onOpenChange={(open) => { if (!open) handleCancelSucursalChange() }}
      >
        <DialogContent showCloseButton={false} className="max-w-sm">
          <DialogHeader>
            <DialogTitle>¿Cambiar sucursal?</DialogTitle>
            <DialogDescription>
              Tienes{" "}
              <span className="font-semibold text-stone-700 dark:text-stone-200">
                {cart.length} {cart.length === 1 ? "producto" : "productos"}
              </span>{" "}
              en el pedido actual. Al cambiar de sucursal se eliminará el pedido completo porque el stock es diferente por sucursal.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancelSucursalChange}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleConfirmSucursalChange}>
              Cambiar sucursal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={missingClientDialogOpen} onOpenChange={setMissingClientDialogOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-w-md gap-0 overflow-hidden rounded-2xl border-amber-100 p-0 shadow-2xl dark:border-amber-500/20"
        >
          <div className="border-b border-amber-100 bg-amber-50 px-6 py-5 dark:border-amber-500/20 dark:bg-amber-500/10">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
                <ExclamationTriangleIcon className="h-5 w-5" />
              </span>
              <DialogHeader className="gap-1 text-left">
                <DialogTitle>Venta sin cliente asociado</DialogTitle>
                <DialogDescription className="text-amber-800/80 dark:text-amber-200/80">
                  Se registrara como Cliente Generico.
                </DialogDescription>
              </DialogHeader>
            </div>
          </div>

          <div className="px-6 py-4">
            <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-600 dark:border-stone-700 dark:bg-stone-900/60 dark:text-stone-300">
              Puedes elegir un cliente o continuar sin asociarlo.
            </div>
          </div>

          <DialogFooter className="px-6 pb-6">
            <Button
              type="button"
              variant="outline"
              onClick={handleChooseClientFromWarning}
              disabled={submittingVenta}
            >
              Elegir cliente
            </Button>
            <Button
              type="button"
              onClick={() => {
                setMissingClientDialogOpen(false)
                void handleFinalizarVenta(true)
              }}
              disabled={submittingVenta}
              className="bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
            >
              Registrar sin cliente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="flex h-[calc(100vh-7rem)] min-h-0 gap-5">
        <div className="hidden sm:flex min-h-0 min-w-0 flex-[7] flex-col gap-3">
          <div className="flex shrink-0 flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder={
                    isVariantView
                      ? "Buscar por SKU, nombre, color o talla..."
                      : "Buscar por nombre, SKU o categoria..."
                  }
                  value={search}
                  onChange={(event) => handleSearchChange(event.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white py-3 pl-10 pr-4 text-sm shadow-sm transition-all placeholder:text-stone-400 focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20 dark:border-stone-700 dark:bg-stone-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleConOfertaFilterChange(!conOfertaFilter)}
                  className={`inline-flex h-11 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-brand-accent/20 ${
                    conOfertaFilter
                      ? "border-brand-accent bg-brand-surface text-brand-ink dark:border-brand-accent/70 dark:bg-brand/10 dark:text-brand-ink"
                      : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700/70"
                  }`}
                  title="Mostrar solo productos y variantes con oferta"
                  aria-pressed={conOfertaFilter}
                >
                  <TagIcon className="h-4 w-4" />
                  {conOfertaFilter ? "Ofertas activas" : "Solo ofertas"}
                </button>
                <button
                  type="button"
                  onClick={toggleScanner}
                  className={`inline-flex h-11 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-brand-accent/20 ${
                    scannerActive
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500/70 dark:bg-emerald-500/10 dark:text-emerald-200"
                      : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700/70"
                  }`}
                  title="Escanear codigo de barras"
                  aria-pressed={scannerActive}
                >
                  <QrCodeIcon className="h-4 w-4" />
                  Escaner
                  {scanningBarcode && (
                    <ArrowPathIcon className="h-3.5 w-3.5 animate-spin" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => { void refreshCurrentView() }}
                  disabled={displayedLoading}
                  title="Recargar catalogo"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-600 transition-all hover:bg-stone-50 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700/70"
                  aria-label="Recargar catalogo"
                >
                  <ArrowPathIcon className={`h-4 w-4 ${displayedLoading ? "animate-spin" : ""}`} />
                </button>
                <CatalogViewToggle
                  value={catalogViewMode}
                  onChange={setCatalogViewMode}
                  iconSet="ventas"
                />
              </div>
            </div>

            {shouldShowCatalogFilters ? (
              <>
                <div className="rounded-xl border border-stone-100 bg-white px-3.5 py-3 shadow-sm dark:border-stone-700/60 dark:bg-stone-800/60">
                  <CategoryFilter
                    categories={categoriasDisponibles}
                    colors={coloresDisponibles}
                    activeCategoryId={idCategoriaFilter}
                    onCategoryChange={handleCategoriaFilterChange}
                    activeColorId={idColorFilter}
                    onColorChange={handleColorFilterChange}
                    categoryPage={safeCategoryPage}
                    categoryTotalPages={categoryTotalPages}
                    onCategoryNextPage={handleNextCategoryPage}
                    onCategoryPrevPage={handlePrevCategoryPage}
                    colorPage={safeColorPage}
                    colorTotalPages={colorTotalPages}
                    onColorNextPage={handleNextColorPage}
                    onColorPrevPage={handlePrevColorPage}
                    desktopTwoColumns
                  />
                </div>

                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Mostrando {visibleCatalogCount} {isVariantView ? "variante(s)" : "producto(s)"} en esta pagina.
                </p>
              </>
            ) : null}
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pb-4">
            {resolvedSucursalId === null ? (
              <div className="flex h-full flex-col items-center justify-center py-20 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-100 dark:bg-stone-700">
                  <BuildingStorefrontIcon className="h-7 w-7 text-stone-400 dark:text-stone-500" />
                </div>
                <p className="mt-4 text-sm font-semibold text-stone-600 dark:text-stone-300">
                  Selecciona una sucursal
                </p>
                <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">
                  Elige una sucursal para ver el catalogo de productos
                </p>
              </div>
            ) : displayedLoading ? (
              <div className="flex h-full items-center justify-center">
                <LoaderSpinner text="Cargando catalogo..." />
              </div>
            ) : errorProductos ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <CubeIcon className="h-12 w-12 text-rose-200 dark:text-rose-800" />
                <p className="text-sm font-semibold text-stone-500">{errorProductos}</p>
                <button
                  onClick={() => {
                    void refreshCurrentView()
                  }}
                  className="text-xs text-brand-ink hover:underline"
                >
                  Reintentar
                </button>
              </div>
            ) : isVariantView ? (
              displayedCatalogVariants.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
                  {displayedCatalogVariants.map((variant) => (
                    <ProductCard
                      key={variant.key}
                      product={variant.product}
                      variantItem={variant}
                      onAdd={() => handleSelectCatalogVariant(variant)}
                      onAddStock={canManageStock && variant.stock !== null && variant.stock <= 0 ? () => {
                        openStockModal({
                          idSucursal: resolvedSucursalId,
                          codigoBarras: variant.codigoBarras ?? null,
                          query: !variant.codigoBarras ? `${variant.productName} ${variant.tallaName}` : null,
                        })
                      } : undefined}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center py-24 text-center">
                  <CubeIcon className="mb-3 h-12 w-12 text-stone-200 dark:text-stone-700" />
                  <p className="text-sm font-semibold text-stone-400">Sin resultados</p>
                </div>
              )
            ) : displayedProductos.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
                {displayedProductos.map((producto) => (
                  <ProductCard
                    key={producto.idProducto}
                    product={producto}
                    onAdd={openProductModal}
                    onAddVariant={handleSelectCatalogVariant}
                    selectionMode={selectionMode}
                    cartQty={cartQtyByProduct.get(producto.idProducto) ?? 0}
                  />
                ))}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-24 text-center">
                <CubeIcon className="mb-3 h-12 w-12 text-stone-200 dark:text-stone-700" />
                <p className="text-sm font-semibold text-stone-400">Sin resultados</p>
              </div>
            )}

            {!displayedLoading && !errorProductos && (
              <ProductosPagination
                totalElements={displayedTotalElements}
                totalPages={displayedTotalPages}
                page={displayedPage}
                onPageChange={handleDisplayedPageChange}
                itemLabel={isVariantView ? "variantes" : "productos"}
              />
            )}
          </div>
        </div>

        <div className="flex min-h-0 w-full sm:min-w-[340px] sm:max-w-[450px] sm:flex-[3.4] flex-col gap-2">
          <div className="flex shrink-0 items-center justify-between gap-2 py-1">
            <h2 className="text-xs font-bold uppercase tracking-widest text-stone-500 dark:text-stone-400">
              Panel de Venta
            </h2>
            <div className="flex items-center gap-2">
              <LiveClock />
              <SalesModeSettings value={selectionMode} onChange={setSelectionMode} />
            </div>
          </div>

          {/* ─── Selectores MOBILE — filas tapeables ─── */}
          <div className="sm:hidden shrink-0 flex flex-col gap-2">
            {/* Sucursal + Comprobante en 2 columnas */}
            <div className="grid grid-cols-2 gap-2">
              {isAdmin || hasMultipleSucursales ? (
                <button
                  type="button"
                  onClick={() => { setSheetSearchSucursal(""); setSucursalSheetOpen(true) }}
                  className="flex items-center gap-2 rounded-2xl border border-stone-100 bg-white px-3 py-2.5 text-left transition hover:bg-stone-50 shadow-sm dark:border-stone-700/60 dark:bg-stone-800/80 dark:hover:bg-stone-700/40"
                >
                  <BuildingStorefrontIcon className="h-4 w-4 shrink-0 text-brand-ink" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">Sucursal</p>
                    <p className={`truncate text-xs font-medium ${hasSelectedSucursal ? "text-stone-800 dark:text-stone-100" : "text-stone-400 dark:text-stone-500"}`}>
                      {currentSucursalDisplayName}
                    </p>
                  </div>
                  <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-stone-300 dark:text-stone-600" />
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-2xl border border-stone-100 bg-white px-3 py-2.5 shadow-sm dark:border-stone-700/60 dark:bg-stone-800/80">
                  <BuildingStorefrontIcon className="h-4 w-4 shrink-0 text-brand-ink" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">Sucursal</p>
                    <p className="truncate text-xs font-medium text-stone-800 dark:text-stone-100">{currentSucursalDisplayName}</p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => { setSheetSearchComprobante(""); setComprobanteSheetOpen(true) }}
                disabled={resolvedSucursalId === null}
                className="flex items-center gap-2 rounded-2xl border border-stone-100 bg-white px-3 py-2.5 text-left transition hover:bg-stone-50 shadow-sm disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700/60 dark:bg-stone-800/80 dark:hover:bg-stone-700/40"
              >
                <ClipboardDocumentListIcon className="h-4 w-4 shrink-0 text-brand-ink" />
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">Comprobante</p>
                  <p className={`truncate text-xs font-medium ${selectedComprobante ? "text-stone-800 dark:text-stone-100" : "text-stone-400 dark:text-stone-500"}`}>
                    {currentComprobanteDisplayName}
                  </p>
                </div>
                <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-stone-300 dark:text-stone-600" />
              </button>
            </div>

            {/* Abrir comprobante toggle */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-stone-100 bg-white px-3 py-2.5 shadow-sm dark:border-stone-700/60 dark:bg-stone-800/80">
              <div className="flex items-center gap-2 min-w-0">
                <TicketIcon className="h-3.5 w-3.5 shrink-0 text-brand-ink" />
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">Abrir al confirmar</p>
                  <p className="text-xs font-medium text-stone-700 dark:text-stone-200">
                    {autoOpenDoc ? (autoOpenDocType === "ticket" ? "Ticket" : "PDF") : "Desactivado"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {autoOpenDoc && (
                  <div className="flex items-center gap-0.5 rounded-lg border border-stone-100 bg-stone-50 p-0.5 dark:border-stone-700 dark:bg-stone-900/50">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoOpenDocType("pdf")
                        localStorage.setItem("pos_auto_open_doc_type", "pdf")
                      }}
                      className={[
                        "rounded-md px-2 py-0.5 text-[10px] font-bold transition-all",
                        autoOpenDocType === "pdf"
                          ? "bg-white text-brand-ink shadow-sm dark:bg-stone-800 dark:text-brand-ink"
                          : "text-stone-400",
                      ].join(" ")}
                    >
                      PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoOpenDocType("ticket")
                        localStorage.setItem("pos_auto_open_doc_type", "ticket")
                      }}
                      className={[
                        "rounded-md px-2 py-0.5 text-[10px] font-bold transition-all",
                        autoOpenDocType === "ticket"
                          ? "bg-white text-amber-700 shadow-sm dark:bg-stone-800 dark:text-amber-400"
                          : "text-stone-400",
                      ].join(" ")}
                    >
                      Ticket
                    </button>
                  </div>
                )}
                <Switch
                  checked={autoOpenDoc}
                  onCheckedChange={(checked) => {
                    setAutoOpenDoc(checked)
                    localStorage.setItem("pos_auto_open_doc", checked ? "1" : "0")
                  }}
                />
              </div>
            </div>

            {/* Cliente — fila completa */}
            <div className="flex items-center gap-2 rounded-2xl border border-stone-100 bg-white px-3 py-2.5 shadow-sm dark:border-stone-700/60 dark:bg-stone-800/80">
              <button
                type="button"
                onClick={() => setClienteSheetOpen(true)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-1 py-0.5 text-left transition hover:bg-stone-50 dark:hover:bg-stone-700/40"
              >
                <UserCircleIcon className="h-4 w-4 shrink-0 text-emerald-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">Cliente</p>
                  <p className={`truncate text-sm font-medium ${
                    selectedClient.idCliente === null
                      ? "text-stone-500 dark:text-stone-400"
                      : "text-stone-800 dark:text-stone-100"
                  }`}>
                    {selectedClient.idCliente === null ? clientFieldPlaceholder : selectedClient.nombre}
                  </p>
                </div>
                <ChevronRightIcon className="h-4 w-4 shrink-0 text-stone-300 dark:text-stone-600" />
              </button>
              {selectedClient.idCliente !== null && (
                <button
                  type="button"
                  onClick={handleEditSelectedClient}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-500 transition hover:border-stone-300 hover:bg-white hover:text-stone-700 dark:border-stone-700 dark:bg-stone-900/40 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                  aria-label="Editar datos del cliente"
                  title="Editar datos del cliente"
                >
                  <PencilSquareIcon className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* ─── Selectores DESKTOP — comboboxes ─── */}
          <div className="hidden sm:flex shrink-0 flex-col gap-2 px-1">
            <div className="flex items-center gap-2">
              <SectionLabel>Sucursal</SectionLabel>
              <div className="flex-1">
                {isAdmin || hasMultipleSucursales ? (
                  <Combobox
                    id="venta-sucursal"
                    value={hasSelectedSucursal ? String(effectiveSelectedSucursalId) : ""}
                    options={isAdmin ? sucursalComboboxOptions : nonAdminSucursalVentaOptions}
                    searchValue={searchSucursal}
                    onSearchValueChange={setSearchSucursal}
                    onValueChange={handleSucursalChange}
                    placeholder={isAdmin ? "Selecciona sucursal" : "Sucursal"}
                    searchPlaceholder="Buscar sucursal..."
                    emptyMessage="No se encontraron sucursales"
                    loading={loadingSucursales}
                  />
                ) : (
                  <div className="flex h-9 items-center rounded-md border border-stone-200 bg-stone-50 px-3 dark:border-stone-700 dark:bg-stone-800">
                    <span className="truncate text-xs font-medium text-stone-500 dark:text-stone-300">
                      {userHasSucursal
                        ? user?.nombreSucursal || `Sucursal #${user?.idSucursal}`
                        : "Sin sucursal asignada"}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-400 dark:text-stone-500">
                    Abrir doc
                  </span>
                  <Switch
                    checked={autoOpenDoc}
                    onCheckedChange={(checked) => {
                      setAutoOpenDoc(checked)
                      localStorage.setItem("pos_auto_open_doc", checked ? "1" : "0")
                    }}
                  />
                </div>
                {autoOpenDoc && (
                  <div className="flex items-center gap-0.5 rounded-lg border border-stone-200 bg-stone-50 p-0.5 dark:border-stone-700 dark:bg-stone-900/50">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoOpenDocType("pdf")
                        localStorage.setItem("pos_auto_open_doc_type", "pdf")
                      }}
                      className={[
                        "rounded-md px-2.5 py-1 text-[10px] font-bold transition-all",
                        autoOpenDocType === "pdf"
                          ? "bg-white text-brand-ink shadow-sm dark:bg-stone-800 dark:text-brand-ink"
                          : "text-stone-400 hover:text-stone-600",
                      ].join(" ")}
                    >
                      PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoOpenDocType("ticket")
                        localStorage.setItem("pos_auto_open_doc_type", "ticket")
                      }}
                      className={[
                        "rounded-md px-2.5 py-1 text-[10px] font-bold transition-all",
                        autoOpenDocType === "ticket"
                          ? "bg-white text-amber-700 shadow-sm dark:bg-stone-800 dark:text-amber-400"
                          : "text-stone-400 hover:text-stone-600",
                      ].join(" ")}
                    >
                      Ticket
                    </button>
                  </div>
                )}
              </div>
            </div>
            {isAdmin && errorSucursales && (
              <p className="text-[11px] text-red-500">{errorSucursales}</p>
            )}

            <div className="flex items-center gap-2">
              <SectionLabel>Comprobante</SectionLabel>
              <div className="flex-1">
                <Combobox
                  id="venta-comprobante"
                  value={effectiveSelectedComprobanteId}
                  options={comprobanteOptions}
                  searchValue={searchComprobante}
                  onSearchValueChange={setSearchComprobante}
                  onValueChange={setSelectedComprobanteId}
                  placeholder={
                    resolvedSucursalId ? "Selecciona comprobante" : "Selecciona sucursal primero"
                  }
                  searchPlaceholder="Buscar comprobante..."
                  emptyMessage={
                    resolvedSucursalId
                      ? "No hay comprobantes activos para esta sucursal"
                      : "Selecciona una sucursal"
                  }
                  loading={loadingComprobantes}
                  loadingMessage="Cargando comprobantes..."
                  disabled={resolvedSucursalId === null}
                />
              </div>
            </div>
            {errorComprobantes && (
              <p className="text-[11px] text-red-500">{errorComprobantes}</p>
            )}

            <div className="flex items-center gap-2">
              <SectionLabel>Cliente</SectionLabel>
              <div className="flex-1">
                <ClientSelect
                  selected={selectedClient}
                  onSelect={setSelectedClient}
                  onCreateClientRequest={handleClientCreateRequest}
                  tipoDocumentoFilter={clienteTipoDocumentoFilter}
                  placeholder={clientFieldPlaceholder}
                  searchPlaceholder={clientSearchPlaceholder}
                  openSignal={clientSelectOpenSignal}
                />
              </div>
              {selectedClient.idCliente !== null && (
                <button
                  type="button"
                  onClick={handleEditSelectedClient}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-500 transition hover:border-stone-300 hover:bg-white hover:text-stone-700 dark:border-stone-700 dark:bg-stone-900/40 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                  aria-label="Editar datos del cliente"
                  title="Editar datos del cliente"
                >
                  <PencilSquareIcon className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAddProductSheetOpen(true)}
            className="sm:hidden flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-line bg-brand-surface px-4 py-2.5 text-sm font-semibold text-brand-ink transition hover:bg-brand-surface dark:border-brand-accent/30 dark:bg-brand/10 dark:text-brand-ink dark:hover:bg-brand/20"
          >
            <PlusIcon className="h-4 w-4" />
            Agregar Producto
          </button>

          <div className="relative min-h-0 flex-1 overflow-hidden">
            <div
              className={[
                "flex h-full w-[200%] will-change-transform transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
                isPaymentStepActive ? "-translate-x-1/2" : "translate-x-0",
              ].join(" ")}
            >
              <div className="flex min-h-0 w-1/2 shrink-0 flex-col gap-2 px-0.5">
                <Card className="flex min-h-0 flex-1 flex-col">
                  <div className="flex shrink-0 items-center justify-between border-b border-stone-100 px-4 pb-3 pt-3.5 dark:border-stone-700/60">
                    <SectionLabel>Pedido Actual</SectionLabel>
                    <span
                      className={[
                        "rounded-full px-2 py-0.5 text-[10px] font-bold",
                        totalItems > 0
                          ? "bg-brand-surface text-brand-ink dark:bg-brand-surface/30 dark:text-brand-ink"
                          : "bg-stone-100 text-stone-400 dark:bg-stone-700",
                      ].join(" ")}
                    >
                      {totalItems} {totalItems === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <div
                    className="min-h-0 flex-1 overflow-y-auto px-4"
                    style={{ scrollbarWidth: "none" }}
                  >
                    {cart.length === 0 ? (
                      <div className="flex h-full flex-col items-center justify-center gap-2 py-8 text-center">
                        <ShoppingBagIcon className="h-9 w-9 text-stone-200 dark:text-stone-700" />
                        <p className="max-w-[150px] text-xs font-medium leading-snug text-stone-400 dark:text-stone-600">
                          {isVariantView
                            ? "Haz click en una variante para agregar"
                            : "Haz click en un producto para agregar"}
                        </p>
                      </div>
                    ) : (
                      cart.map((item, index) => (
                        <CartItem
                          key={`${item.id}-${item.varianteId}-${index}`}
                          item={item}
                          onIncrease={(id) =>
                            updateQty(id, item.talla, item.color, 1, item.varianteId)
                          }
                          onDecrease={(id) =>
                            updateQty(id, item.talla, item.color, -1, item.varianteId)
                          }
                          onRemove={(id) =>
                            removeFromCart(id, item.talla, item.color, item.varianteId)
                          }
                          onSelectPrice={handleSelectCartItemPrice}
                          onEditPrice={handleEditCartItemPrice}
                          showPriceTypeBadge
                        />
                      ))
                    )}
                  </div>

                  {cart.length > 0 && (
                    <div className="flex shrink-0 justify-between border-t border-stone-100 px-4 py-2.5 text-xs text-stone-400 dark:border-stone-700/60">
                      <span>
                        {totalItems} articulo{totalItems !== 1 ? "s" : ""}
                      </span>
                      <span className="tabular-nums font-semibold text-stone-600 dark:text-stone-300">
                        {formatMonedaPen(total)}
                      </span>
                    </div>
                  )}
                </Card>
              </div>

              <div className="flex min-h-0 w-1/2 shrink-0 flex-col gap-2 px-0.5">
                <div className="flex shrink-0 items-center justify-between px-1">
                  <div>
                    <SectionLabel>Metodo de Pago</SectionLabel>
                    <p className="mt-1 text-sm font-semibold text-stone-800 dark:text-stone-100">
                      Selecciona el metodo y confirma la venta
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleReturnToCart}
                    className="rounded-full"
                  >
                    <ArrowLeftIcon className="h-4 w-4" />
                    Volver
                  </Button>
                </div>

                <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
                  <div className="flex-1 overflow-y-auto px-4 py-4">
                    <PaymentMethod
                      selected={selectedPayment}
                      onSelect={setSelectedPayment}
                      methods={activeMetodosPago}
                      variant="drawer"
                    />

                    <div className="mt-4 grid grid-cols-1 gap-3">
                      {requiresOperationCode && (
                      <div className="space-y-2">
                        <label
                          htmlFor="venta-codigo-operacion"
                          className="text-sm font-medium text-stone-700 dark:text-stone-200"
                        >
                          Codigo de operacion
                        </label>
                        <input
                          id="venta-codigo-operacion"
                          type="text"
                          value={paymentOperationCode}
                          onChange={handlePaymentOperationCodeChange}
                          placeholder="Ingrese el codigo"
                          className="h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 dark:border-stone-700 dark:bg-stone-900/70 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-brand-accent dark:focus:ring-brand-accent/20"
                        />
                      </div>
                      )}

                      {requiresPaymentDateTime && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm font-medium text-stone-700 dark:text-stone-200">
                          <span>Fecha y hora del pago de la operación</span>
                          <Badge
                            variant="secondary"
                            className="h-5 px-1.5 text-[10px] uppercase tracking-wide"
                          >
                            Obligatorio
                          </Badge>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <label
                              htmlFor="venta-fecha-pago"
                              className="text-xs font-medium text-stone-500 dark:text-stone-400"
                            >
                              Fecha
                            </label>
                            <input
                              id="venta-fecha-pago"
                              type="date"
                              value={paymentDate}
                              onChange={handlePaymentDateChange}
                              className="h-10 w-full rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 dark:border-stone-700 dark:bg-stone-900/70 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-brand-accent dark:focus:ring-brand-accent/20"
                            />
                          </div>
                          {requiresPaymentTime && (
                          <div className="space-y-1.5">
                            <label
                              htmlFor="venta-hora-pago"
                              className="text-xs font-medium text-stone-500 dark:text-stone-400"
                            >
                              Hora
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                id="venta-hora-pago"
                                type="time"
                                value={paymentTime}
                                onChange={handlePaymentTimeChange}
                                className="h-10 min-w-0 flex-1 rounded-md border border-stone-200 bg-white px-3 text-sm text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 dark:border-stone-700 dark:bg-stone-900/70 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-brand-accent dark:focus:ring-brand-accent/20"
                              />
                              <span className="inline-flex h-10 min-w-12 items-center justify-center rounded-md border border-stone-200 bg-stone-50 px-3 text-xs font-bold text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200">
                                {paymentMeridiem || "--"}
                              </span>
                            </div>
                          </div>
                          )}
                        </div>
                        {paymentDateTimeError && (
                          <p className="text-xs font-medium text-red-600 dark:text-red-400">
                            {paymentDateTimeError}
                          </p>
                        )}
                      </div>
                      )}
                      {selectedMetodoPago && !requiresOperationCode && !requiresPaymentDateTime && (
                        <p className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                          Este metodo no requiere datos adicionales para esta sucursal.
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </div>

          {/* ─── Footer MOBILE — barra inferior ─── */}
          <div className="sm:hidden shrink-0 overflow-hidden rounded-t-2xl border border-stone-100 bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.07)] dark:border-stone-700/60 dark:bg-stone-900 px-4 pb-4 pt-3">
            {!isPaymentStepActive && (
              <div className="mb-2.5 flex items-center justify-between">
                {isDiscountEditorActive ? (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-brand-ink dark:text-brand-ink">
                      <TicketIcon className="h-3.5 w-3.5" />
                      Editando descuento
                    </span>
                    <button
                      type="button"
                      onClick={handleApplyDiscount}
                      className="rounded-full p-1 text-stone-400 transition hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      <XMarkIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenDiscountEditor}
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-600 transition hover:border-brand-line hover:bg-brand-surface hover:text-brand-ink dark:border-stone-700 dark:bg-stone-900/70 dark:text-stone-300 dark:hover:text-brand-ink"
                  >
                    <TicketIcon className="h-3 w-3" />
                    {payloadDiscountType ? "Editar descuento" : "Aplicar descuento"}
                  </button>
                )}
                <div className="text-right">
                  <p className="text-[10px] text-stone-400 dark:text-stone-500 tabular-nums">
                    Subtotal {formatMonedaPen(subtotal)}
                  </p>
                  {showIgvSummary && (
                    <p className="text-[10px] text-stone-400 dark:text-stone-500 tabular-nums">
                      IGV {formatMonedaPen(footerIgv)}
                    </p>
                  )}
                  {visibleDiscountAmount > 0 && (
                    <p className="text-[10px] font-medium text-emerald-500 tabular-nums">
                      -{formatMonedaPen(visibleDiscountAmount)}
                    </p>
                  )}
                </div>
              </div>
            )}

            {isDiscountEditorActive && !isPaymentStepActive && (
              <div className="mb-2.5 flex items-center gap-2">
                <div className="flex h-9 items-center rounded-full border border-stone-200 bg-stone-50 p-1 shadow-sm dark:border-stone-700 dark:bg-stone-900/70">
                  {DISCOUNT_MODE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleDiscountDraftModeChange(option.value)}
                      className={[
                        "flex h-7 min-w-9 items-center justify-center rounded-full px-2.5 text-xs font-semibold transition-all",
                        discountDraft.mode === option.value
                          ? "bg-[#3c3c3b] text-white shadow-[0_6px_14px_rgba(60,60,59,0.4)]"
                          : "text-stone-500 hover:bg-white hover:text-stone-700 dark:text-stone-400",
                      ].join(" ")}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="0"
                  step={discountDraft.mode === "percent" ? "0.1" : "0.01"}
                  max={discountDraft.mode === "percent" ? "100" : undefined}
                  value={discountDraft.value}
                  onChange={handleDiscountDraftValueChange}
                  placeholder={discountDraft.mode === "percent" ? "12" : "25.00"}
                  className="h-9 flex-1 rounded-full border border-stone-200 bg-white px-4 text-sm font-semibold text-stone-800 outline-none placeholder:text-stone-400 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 dark:border-stone-700 dark:bg-stone-900/70 dark:text-stone-100"
                />
              </div>
            )}

            <div className="flex items-end justify-between gap-3 border-t border-stone-100 pt-2.5 dark:border-stone-700/60">
              <div>
                <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  Total a Pagar
                </p>
                <p className="mt-0.5 tabular-nums text-2xl font-extrabold leading-none tracking-tight text-stone-900 dark:text-stone-50">
                  {formatMonedaPen(footerTotal)}
                </p>
              </div>
              <Button
                type="button"
                size="lg"
                onClick={() => {
                  if (isPaymentStepActive) { void handleFinalizarVenta(); return }
                  handleOpenPaymentDrawer()
                }}
                disabled={isPrimaryActionDisabled}
                className={[
                  "h-auto rounded-[22px] px-6 py-3 text-sm font-bold transition-all duration-200",
                  !isPrimaryActionDisabled
                    ? "shadow-sm active:scale-[0.97]"
                    : "cursor-not-allowed bg-stone-100 text-stone-400 hover:bg-stone-100 dark:bg-stone-800 dark:text-stone-600",
                ].join(" ")}
              >
                {submittingVenta ? (
                  <><ArrowPathIcon className="h-4 w-4 animate-spin" /> Registrando...</>
                ) : isPaymentStepActive ? (
                  <><CheckCircleIcon className="h-4 w-4" /> Confirmar</>
                ) : (
                  <><CheckCircleIcon className="h-4 w-4" /> Continuar</>
                )}
              </Button>
            </div>
            {isPrimaryActionDisabled && primaryActionHint && (
              <p className="mt-1.5 text-center text-[10px] text-stone-400 dark:text-stone-600">
                {primaryActionHint}
              </p>
            )}
          </div>

          {/* ─── Footer DESKTOP — card original ─── */}
          <div className="hidden sm:flex shrink-0 flex-col gap-2">
            <Card className="overflow-hidden">
              <div className="px-4 py-3.5">
                {!isPaymentStepActive && (
                  <>
                    {isDiscountEditorActive ? (
                      <div className="flex items-center justify-between gap-3">
                        <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-3 py-1.5 text-[11px] font-medium text-stone-600 shadow-sm dark:border-stone-700 dark:bg-stone-900/70 dark:text-stone-200">
                          <span className="flex h-4 w-4 items-center justify-center rounded-full border border-brand-line bg-brand-surface text-brand-ink dark:border-brand-accent/30 dark:bg-brand/10 dark:text-brand-ink">
                            <TicketIcon className="h-2.5 w-2.5" />
                          </span>
                          Editando Descuento
                        </div>
                        <button
                          type="button"
                          onClick={handleApplyDiscount}
                          className="rounded-full p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 dark:text-stone-500 dark:hover:bg-stone-700/70 dark:hover:text-stone-100"
                          aria-label="Cerrar editor de descuento"
                        >
                          <XMarkIcon className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenDiscountEditor}
                        className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-3 py-1.5 text-[11px] font-medium text-stone-600 transition hover:border-brand-line hover:bg-brand-surface hover:text-brand-ink dark:border-stone-700 dark:bg-stone-900/70 dark:text-stone-200 dark:hover:border-brand-accent/40 dark:hover:bg-brand/10 dark:hover:text-brand-ink"
                      >
                        <span className="flex h-4 w-4 items-center justify-center rounded-full border border-brand-line bg-brand-surface text-brand-ink dark:border-brand-accent/30 dark:bg-brand/10 dark:text-brand-ink">
                          <TicketIcon className="h-2.5 w-2.5" />
                        </span>
                        {payloadDiscountType ? "Editar Descuento" : "Aplicar Descuento"}
                      </button>
                    )}

                    <div className="mt-3 h-px bg-stone-100 dark:bg-stone-700/60" />

                    {isDiscountEditorActive && (
                      <div className="mt-3 flex items-center gap-2.5">
                        <div className="flex h-10 items-center rounded-full border border-stone-200 bg-stone-50 p-1 shadow-sm dark:border-stone-700 dark:bg-stone-900/70">
                          {DISCOUNT_MODE_OPTIONS.map((option) => (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => handleDiscountDraftModeChange(option.value)}
                              className={[
                                "flex h-8 min-w-10 items-center justify-center rounded-full px-3 text-xs font-semibold transition-all",
                                discountDraft.mode === option.value
                                  ? "bg-[#3c3c3b] text-white shadow-[0_8px_18px_rgba(60,60,59,0.4)]"
                                  : "text-stone-500 hover:bg-white hover:text-stone-700 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100",
                              ].join(" ")}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>

                        <div className="relative flex-1">
                          <input
                            type="number"
                            min="0"
                            step={discountDraft.mode === "percent" ? "0.1" : "0.01"}
                            max={discountDraft.mode === "percent" ? "100" : undefined}
                            value={discountDraft.value}
                            onChange={handleDiscountDraftValueChange}
                            placeholder={discountDraft.mode === "percent" ? "12" : "25.00"}
                            className="h-10 w-full rounded-full border border-stone-200 bg-white px-4 text-sm font-semibold text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/15 dark:border-stone-700 dark:bg-stone-900/70 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-brand-accent dark:focus:ring-brand-accent/20"
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div className={isPaymentStepActive ? "space-y-2.5" : "mt-4 space-y-2.5"}>
                  <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatMonedaPen(subtotal)}</span>
                  </div>

                  {showIgvSummary && (
                    <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                      <span>Total IGV</span>
                      <span className="tabular-nums">{formatMonedaPen(footerIgv)}</span>
                    </div>
                  )}

                  {visibleDiscountAmount > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400">
                      <span className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Descuento
                      </span>
                      <span className="tabular-nums font-medium">
                        -{formatMonedaPen(visibleDiscountAmount)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-end justify-between gap-3 pt-1">
                    <div>
                      <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
                        Total a Pagar
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="tabular-nums text-2xl font-extrabold leading-none tracking-tight text-stone-900 dark:text-stone-50">
                        {formatMonedaPen(footerTotal)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            <Button
              type="button"
              size="lg"
              onClick={() => {
                if (isPaymentStepActive) {
                  void handleFinalizarVenta()
                  return
                }

                handleOpenPaymentDrawer()
              }}
              disabled={isPrimaryActionDisabled}
              className={[
                "h-auto w-full rounded-[26px] py-4 text-base font-bold transition-all duration-200",
                !isPrimaryActionDisabled
                  ? "shadow-sm active:scale-[0.985]"
                  : "cursor-not-allowed bg-stone-100 text-stone-400 hover:bg-stone-100 dark:bg-stone-800 dark:text-stone-600 dark:hover:bg-stone-800",
              ].join(" ")}
            >
              {submittingVenta ? (
                <>
                  <ArrowPathIcon className="h-5 w-5 animate-spin" /> Registrando...
                </>
              ) : (
                <>
                  <CheckCircleIcon className="h-5 w-5" />{" "}
                  {isPaymentStepActive ? "Confirmar y Registrar" : "Continuar al Pago"}
                </>
              )}
            </Button>

            {isPrimaryActionDisabled && primaryActionHint && (
              <p className="-mt-1 text-center text-[11px] text-stone-400 dark:text-stone-600">
                {primaryActionHint}
              </p>
            )}
          </div>

        </div>
      </div>

      {/* ─── Sheet SUCURSAL ─── */}
      <Sheet open={sucursalSheetOpen} onOpenChange={setSucursalSheetOpen}>
        <SheetContent side="bottom" className="flex h-[75dvh] flex-col gap-0 p-0">
          <SheetHeader className="shrink-0 border-b border-stone-100 px-4 pb-3 pt-4 dark:border-stone-700/60">
            <SheetTitle className="text-sm">Seleccionar Sucursal</SheetTitle>
          </SheetHeader>

          <div className="shrink-0 px-4 pt-3">
            <div className="relative">
              <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Buscar sucursal..."
                value={sheetSearchSucursal}
                onChange={(e) => setSheetSearchSucursal(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-9 pr-3 text-sm placeholder:text-stone-400 focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-2 space-y-1">
            {filteredSucursalSheetOptions.map((option) => {
              const isSelected =
                option.value === ""
                  ? !hasSelectedSucursal
                  : option.value === String(effectiveSelectedSucursalId)
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    handleSucursalChange(option.value)
                    setSucursalSheetOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm transition ${
                    isSelected
                      ? "bg-brand-surface font-semibold text-brand-ink dark:bg-brand/10 dark:text-brand-ink"
                      : "hover:bg-stone-50 text-stone-700 dark:text-stone-200 dark:hover:bg-stone-800/60"
                  }`}
                >
                  {option.label}
                  {isSelected && <CheckCircleIcon className="h-4 w-4 text-brand-ink shrink-0" />}
                </button>
              )
            })}
          </div>
        </SheetContent>
      </Sheet>

      {/* ─── Sheet COMPROBANTE ─── */}
      <Sheet open={comprobanteSheetOpen} onOpenChange={setComprobanteSheetOpen}>
        <SheetContent side="bottom" className="flex h-[70dvh] flex-col gap-0 p-0">
          <SheetHeader className="shrink-0 border-b border-stone-100 px-4 pb-3 pt-4 dark:border-stone-700/60">
            <SheetTitle className="text-sm">Seleccionar Comprobante</SheetTitle>
          </SheetHeader>

          <div className="shrink-0 px-4 pt-3">
            <div className="relative">
              <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Buscar comprobante..."
                value={sheetSearchComprobante}
                onChange={(e) => setSheetSearchComprobante(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-9 pr-3 text-sm placeholder:text-stone-400 focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-2 space-y-1">
            {filteredComprobanteSheetOptions.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-stone-400">
                No se encontraron comprobantes
              </div>
            ) : (
              filteredComprobanteSheetOptions.map((option) => {
                const isSelected = option.value === effectiveSelectedComprobanteId
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setSelectedComprobanteId(option.value)
                      setComprobanteSheetOpen(false)
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm transition ${
                      isSelected
                        ? "bg-brand-surface font-semibold text-brand-ink dark:bg-brand/10 dark:text-brand-ink"
                        : "hover:bg-stone-50 text-stone-700 dark:text-stone-200 dark:hover:bg-stone-800/60"
                    }`}
                  >
                    {option.label}
                    {isSelected && <CheckCircleIcon className="h-4 w-4 text-brand-ink shrink-0" />}
                  </button>
                )
              })
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* ─── Sheet CLIENTE ─── */}
      <Sheet open={clienteSheetOpen} onOpenChange={setClienteSheetOpen}>
        <SheetContent side="bottom" className="flex h-[65dvh] flex-col gap-0 p-0">
          <SheetHeader className="shrink-0 border-b border-stone-100 px-4 pb-3 pt-4 dark:border-stone-700/60">
            <SheetTitle className="text-sm">Seleccionar Cliente</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto pb-6 pt-2">
            <ClientSelectSheetContent
              selected={selectedClient}
              onSelect={handleSelectClientAndClose}
              onCreateClientRequest={(prefill) => {
                setClienteSheetOpen(false)
                handleClientCreateRequest(prefill)
              }}
              tipoDocumentoFilter={clienteTipoDocumentoFilter}
              searchPlaceholder={clientSearchPlaceholder}
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* Sheet catálogo — solo mobile */}
      <Sheet open={addProductSheetOpen} onOpenChange={setAddProductSheetOpen}>
        <SheetContent side="bottom" className="flex h-[100dvh] flex-col gap-0 p-0">
          <SheetHeader className="shrink-0 border-b border-stone-100 px-4 pb-3 pt-4 dark:border-stone-700/60">
            <SheetTitle className="text-xs font-bold uppercase tracking-widest text-stone-500 dark:text-stone-400">
              Agregar Producto
            </SheetTitle>
          </SheetHeader>

          <div className="flex shrink-0 flex-col gap-2 px-4 pt-3">
            {/* Barra de búsqueda */}
            <div className="relative">
              <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Buscar por SKU, nombre, color o talla..."
                value={sheetSearch}
                onChange={(event) => setSheetSearch(event.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm placeholder:text-stone-400 focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20 dark:border-stone-700 dark:bg-stone-800"
              />
            </div>

            {/* Botones de filtro */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSheetConOfertaFilter(!sheetConOfertaFilter)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all ${
                  sheetConOfertaFilter
                    ? "border-brand-accent bg-brand-surface text-brand-ink dark:border-brand-accent/70 dark:bg-brand/10 dark:text-brand-ink"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                }`}
                aria-pressed={sheetConOfertaFilter}
              >
                <TagIcon className="h-3.5 w-3.5" />
                {sheetConOfertaFilter ? "Ofertas activas" : "Solo ofertas"}
              </button>

            </div>

            {/* Filtros de categoría/color */}
            {resolvedSucursalId !== null && (
              <>
                <div className="rounded-xl border border-stone-100 bg-white px-3 py-2.5 shadow-sm dark:border-stone-700/60 dark:bg-stone-800/60">
                  <CategoryFilter
                    categories={categoriasDisponibles}
                    colors={coloresDisponibles}
                    activeCategoryId={sheetIdCategoriaFilter}
                    onCategoryChange={setSheetIdCategoriaFilter}
                    activeColorId={sheetIdColorFilter}
                    onColorChange={setSheetIdColorFilter}
                    categoryPage={safeCategoryPage}
                    categoryTotalPages={categoryTotalPages}
                    onCategoryNextPage={handleNextCategoryPage}
                    onCategoryPrevPage={handlePrevCategoryPage}
                    colorPage={safeColorPage}
                    colorTotalPages={colorTotalPages}
                    onColorNextPage={handleNextColorPage}
                    onColorPrevPage={handlePrevColorPage}
                  />
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Mostrando {sheetCatalogVariants.length} variante(s) en esta pagina.
                </p>
              </>
            )}
          </div>

          {/* Grid de variantes — scrollable */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-2">
            {resolvedSucursalId === null ? (
              <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 dark:bg-stone-700">
                  <BuildingStorefrontIcon className="h-6 w-6 text-stone-400 dark:text-stone-500" />
                </div>
                <p className="mt-3 text-sm font-semibold text-stone-600 dark:text-stone-300">
                  Selecciona una sucursal
                </p>
                <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">
                  Elige una sucursal en el panel principal
                </p>
              </div>
            ) : sheetLoading ? (
              <div className="flex h-full items-center justify-center">
                <LoaderSpinner text="Cargando catalogo..." />
              </div>
            ) : sheetError ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <CubeIcon className="h-12 w-12 text-rose-200 dark:text-rose-800" />
                <p className="text-sm font-semibold text-stone-500">{sheetError}</p>
                <button
                  onClick={() => { void refreshSheetView() }}
                  className="text-xs text-brand-ink hover:underline"
                >
                  Reintentar
                </button>
              </div>
            ) : sheetCatalogVariants.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 xs:grid-cols-3">
                {sheetCatalogVariants.map((variant) => (
                  <ProductCard
                    key={variant.key}
                    product={variant.product}
                    variantItem={variant}
                    onAdd={() => handleSelectCatalogVariant(variant)}
                    cartQty={cart.find((i) => i.varianteId === variant.variantId)?.cantidad ?? 0}
                    onAddStock={
                      canManageStock && variant.stock !== null && variant.stock <= 0
                        ? () => {
                            openStockModal({
                              idSucursal: resolvedSucursalId,
                              codigoBarras: variant.codigoBarras ?? null,
                              query: !variant.codigoBarras
                                ? `${variant.productName} ${variant.tallaName}`
                                : null,
                            })
                          }
                        : undefined
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                <CubeIcon className="mb-3 h-12 w-12 text-stone-200 dark:text-stone-700" />
                <p className="text-sm font-semibold text-stone-400">Sin resultados</p>
              </div>
            )}

            {!sheetLoading && !sheetError && (
              <ProductosPagination
                totalElements={sheetTotalElements}
                totalPages={sheetTotalPages}
                page={sheetPage}
                onPageChange={setSheetPage}
                itemLabel="variantes"
              />
            )}
          </div>

          {/* Botón Vender */}
          <div className="shrink-0 border-t border-stone-100 p-4 dark:border-stone-700/60">
            <Button
              className="w-full h-12 text-base font-semibold"
              onClick={() => setAddProductSheetOpen(false)}
              disabled={cart.length === 0}
            >
              Vender{cart.length > 0 ? ` (${cart.reduce((s, i) => s + i.cantidad, 0)} items)` : ""}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AgregarStockModal
        key={`stock-modal-${stockModalSession}`}
        open={stockModalOpen}
        onOpenChange={setStockModalOpen}
        defaultIdSucursal={stockModalDefaults.idSucursal}
        defaultCodigoBarras={stockModalDefaults.codigoBarras}
        defaultQuery={stockModalDefaults.query}
        onSuccess={() => {
          if (isVariantView) {
            refreshVariantesView()
          } else {
            refreshProductosView()
          }
        }}
      />
    </>
  )
}
