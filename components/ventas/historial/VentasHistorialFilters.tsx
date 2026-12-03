import { useEffect, useMemo, useState } from "react"
import {
  AdjustmentsHorizontalIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
} from "@/components/icons/heroicons"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Combobox, type ComboboxOption } from "@/components/ui/combobox"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { formatComprobanteTipoLabel, getComprobanteTipoOptions } from "@/lib/comprobante"
import { useAuth } from "@/lib/auth/auth-context"
import { isAdministratorRole } from "@/lib/auth/roles"
import { useCanFilterBySucursal, useCanFilterByUsuario } from "@/lib/hooks/useCanFilterByUsuario"
import { useClienteOptions } from "@/lib/hooks/useClienteOptions"
import { useSucursalOptions } from "@/lib/hooks/useSucursalOptions"
import { useUsuarioOptions } from "@/lib/hooks/useUsuarioOptions"
import type { VentaHistorialFilters } from "@/lib/types/venta"

interface VentasHistorialFiltersProps {
  filters: VentaHistorialFilters
  estadoOptions: string[]
  totalShown: number
  pageElements: number
  totalElements: number
  reportLoading: boolean
  reportPdfLoading: boolean
  reportIaPdfLoading: boolean
  lockedTipos?: string[]
  showReportePdf?: boolean
  loading?: boolean
  onChange: (next: VentaHistorialFilters) => void
  onDownloadReport: () => void
  onDownloadReportPdf: () => void
  onDownloadReportIaPdf: () => void
  onClear: () => void
  onRefresh?: () => void
  onSearchOrder: (orderId: number) => void
}

const PERIOD_OPTIONS: Array<{ value: VentaHistorialFilters["periodo"]; label: string }> = [
  { value: "HOY", label: "Hoy" },
  { value: "AYER", label: "Ayer" },
  { value: "SEMANA", label: "Semana" },
  { value: "MES", label: "Mes" },
  { value: "FECHA", label: "Fecha especifica" },
]

interface FilterFieldsProps {
  filters: VentaHistorialFilters
  estadoOptions: string[]
  canFilterByUsuario: boolean
  canFilterBySucursal: boolean
  selectedUsuarioValue: string
  selectedSucursalValue: string
  selectedClienteValue: string
  clienteComboboxOptions: ComboboxOption[]
  usuarioComboboxOptions: ComboboxOption[]
  sucursalComboboxOptions: ComboboxOption[]
  loadingClientes: boolean
  errorClientes: string | null
  searchCliente: string
  setSearchCliente: (value: string) => void
  loadingUsuarios: boolean
  errorUsuarios: string | null
  searchUsuario: string
  setSearchUsuario: (value: string) => void
  loadingSucursales: boolean
  errorSucursales: string | null
  searchSucursal: string
  setSearchSucursal: (value: string) => void
  isAdmin: boolean
  onChange: (next: VentaHistorialFilters) => void
}

function FilterFields({
  filters,
  estadoOptions,
  canFilterByUsuario,
  canFilterBySucursal,
  selectedUsuarioValue,
  selectedSucursalValue,
  selectedClienteValue,
  clienteComboboxOptions,
  usuarioComboboxOptions,
  sucursalComboboxOptions,
  loadingClientes,
  errorClientes,
  searchCliente,
  setSearchCliente,
  loadingUsuarios,
  errorUsuarios,
  searchUsuario,
  setSearchUsuario,
  loadingSucursales,
  errorSucursales,
  searchSucursal,
  setSearchSucursal,
  isAdmin,
  onChange,
}: FilterFieldsProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Estado</label>
          <select
            value={filters.estado}
            onChange={(event) =>
              onChange({
                ...filters,
                estado: event.target.value as VentaHistorialFilters["estado"],
              })
            }
            className="h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm outline-none dark:border-stone-700 dark:bg-stone-800"
          >
            <option value="TODOS">Todos los estados</option>
            {estadoOptions.map((estado) => (
              <option key={estado} value={estado}>
                {estado}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Cliente</label>
          <Combobox
            value={selectedClienteValue}
            options={clienteComboboxOptions}
            searchValue={searchCliente}
            onSearchValueChange={setSearchCliente}
            onValueChange={(value) => {
              const parsed = Number(value)
              onChange({
                ...filters,
                idCliente:
                  value && Number.isInteger(parsed) && parsed > 0 ? parsed : null,
              })
            }}
            placeholder="Todos los clientes"
            searchPlaceholder="Buscar cliente..."
            emptyMessage="No se encontraron clientes"
            loading={loadingClientes}
          />
          {errorClientes && <p className="text-[11px] text-red-500">{errorClientes}</p>}
        </div>

        {canFilterByUsuario && (
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Usuario</label>
            <Combobox
              value={selectedUsuarioValue}
              options={[{ value: "", label: "Todos los usuarios" }, ...usuarioComboboxOptions]}
              searchValue={searchUsuario}
              onSearchValueChange={setSearchUsuario}
              onValueChange={(value) => {
                const parsed = Number(value)
                onChange({
                  ...filters,
                  idUsuario:
                    value && Number.isInteger(parsed) && parsed > 0 ? parsed : null,
                })
              }}
              placeholder="Todos los usuarios"
              searchPlaceholder="Buscar usuario..."
              emptyMessage="No se encontraron usuarios"
              loading={loadingUsuarios}
            />
            {errorUsuarios && <p className="text-[11px] text-red-500">{errorUsuarios}</p>}
          </div>
        )}

        {canFilterBySucursal && (
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Sucursal</label>
            <Combobox
              value={selectedSucursalValue}
              options={sucursalComboboxOptions}
              searchValue={searchSucursal}
              onSearchValueChange={setSearchSucursal}
              onValueChange={(value) => {
                const parsed = Number(value)
                onChange({
                  ...filters,
                  idSucursal:
                    value && Number.isInteger(parsed) && parsed > 0 ? parsed : null,
                })
              }}
              placeholder="Todas las sucursales"
              searchPlaceholder="Buscar sucursal..."
              emptyMessage="No se encontraron sucursales"
              loading={loadingSucursales}
            />
            {isAdmin && errorSucursales && <p className="text-[11px] text-red-500">{errorSucursales}</p>}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="periodo-ventas">
            Periodo
          </label>
          <select
            id="periodo-ventas"
            value={filters.periodo}
            onChange={(event) =>
              onChange({
                ...filters,
                periodo: event.target.value as VentaHistorialFilters["periodo"],
              })
            }
            disabled={filters.usarRangoFechas}
            className="h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-stone-700 dark:bg-stone-800"
          >
            {PERIOD_OPTIONS.map((period) => (
              <option key={period.value} value={period.value}>
                {period.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Tipo de fecha</label>
          <label className="inline-flex h-11 w-full items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300">
            <input
              type="checkbox"
              checked={filters.usarRangoFechas}
              onChange={(event) =>
                onChange({
                  ...filters,
                  usarRangoFechas: event.target.checked,
                })
              }
              className="h-4 w-4 rounded border-stone-300"
            />
            Usar rango de fechas
          </label>
        </div>

        {filters.usarRangoFechas ? (
          <>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="fecha-desde">
                Desde
              </label>
              <Input
                id="fecha-desde"
                type="date"
                value={filters.fechaDesde}
                onChange={(event) =>
                  onChange({
                    ...filters,
                    fechaDesde: event.target.value,
                  })
                }
                className="h-11 w-full"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="fecha-hasta">
                Hasta
              </label>
              <Input
                id="fecha-hasta"
                type="date"
                value={filters.fechaHasta}
                onChange={(event) =>
                  onChange({
                    ...filters,
                    fechaHasta: event.target.value,
                  })
                }
                className="h-11 w-full"
              />
            </div>
          </>
        ) : filters.periodo === "FECHA" ? (
          <div className="space-y-1 xl:col-span-2">
            <label className="text-xs font-medium text-muted-foreground" htmlFor="fecha-unica">
              Fecha
            </label>
            <Input
              id="fecha-unica"
              type="date"
              value={filters.fecha}
              onChange={(event) =>
                onChange({
                  ...filters,
                  fecha: event.target.value,
                })
              }
              className="h-11 w-full"
            />
          </div>
        ) : (
          <div className="flex items-end xl:col-span-2">
            <p className="text-xs text-muted-foreground">
              El periodo seleccionado aplica filtro automatico
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export function VentasHistorialFilters({
  filters,
  estadoOptions,
  totalShown,
  pageElements,
  totalElements,
  reportLoading,
  reportPdfLoading,
  reportIaPdfLoading,
  lockedTipos,
  showReportePdf = false,
  loading = false,
  onChange,
  onDownloadReport,
  onDownloadReportPdf,
  onDownloadReportIaPdf,
  onClear,
  onRefresh,
  onSearchOrder,
}: VentasHistorialFiltersProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [orderSearchOpen, setOrderSearchOpen] = useState(false)
  const [orderId, setOrderId] = useState("")
  const { user } = useAuth()
  const isAdmin = isAdministratorRole(user?.rol)
  const canFilterByUsuario = useCanFilterByUsuario()
  const canFilterBySucursal = useCanFilterBySucursal()

  const nonAdminSucursalVentaOptions = useMemo<ComboboxOption[]>(
    () =>
      !isAdmin && canFilterBySucursal && (user?.sucursalesPermitidas ?? []).length > 1
        ? (user?.sucursalesPermitidas ?? [])
            .filter((s) => !s.tipoSucursal || s.tipoSucursal === "VENTA")
            .map((s) => ({ value: String(s.idSucursal), label: s.nombreSucursal }))
        : [],
    [isAdmin, canFilterBySucursal, user?.sucursalesPermitidas],
  )

  const {
    clienteOptions,
    loadingClientes,
    errorClientes,
    searchCliente,
    setSearchCliente,
  } = useClienteOptions(true)
  const {
    usuarioOptions,
    loadingUsuarios,
    errorUsuarios,
    searchUsuario,
    setSearchUsuario,
  } = useUsuarioOptions(canFilterByUsuario)
  const {
    sucursalOptions,
    getSucursalOptionById,
    loadingSucursales,
    errorSucursales,
    searchSucursal,
    setSearchSucursal,
  } = useSucursalOptions(isAdmin, "VENTA")

  const selectedUsuarioValue = filters.idUsuario === null ? "" : String(filters.idUsuario)
  const selectedSucursalValue = filters.idSucursal === null ? "" : String(filters.idSucursal)
  const selectedClienteValue = filters.idCliente === null ? "" : String(filters.idCliente)

  useEffect(() => {
    if (canFilterByUsuario || filters.idUsuario === null) return
    onChange({
      ...filters,
      idUsuario: null,
    })
  }, [canFilterByUsuario, filters, onChange])

  const usuarioComboboxOptions = useMemo<ComboboxOption[]>(
    () =>
      selectedUsuarioValue &&
      !usuarioOptions.some((option) => option.value === selectedUsuarioValue)
        ? [{ value: selectedUsuarioValue, label: `Usuario #${selectedUsuarioValue}` }, ...usuarioOptions]
        : usuarioOptions,
    [selectedUsuarioValue, usuarioOptions]
  )

  const sucursalComboboxOptions = useMemo<ComboboxOption[]>(
    () => {
      if (!isAdmin && nonAdminSucursalVentaOptions.length > 0) {
        return nonAdminSucursalVentaOptions
      }
      return [
        { value: "", label: "Todas las sucursales" },
        ...(
          selectedSucursalValue &&
          !sucursalOptions.some((option) => option.value === selectedSucursalValue)
            ? [getSucursalOptionById(Number(selectedSucursalValue))]
            : []
        ),
        ...sucursalOptions,
      ]
    },
    [isAdmin, nonAdminSucursalVentaOptions, getSucursalOptionById, selectedSucursalValue, sucursalOptions]
  )

  const clienteComboboxOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "", label: "Todos los clientes" },
      ...(
        selectedClienteValue &&
        !clienteOptions.some((option) => option.value === selectedClienteValue)
          ? [{ value: selectedClienteValue, label: `Cliente #${selectedClienteValue}` }]
          : []
      ),
      ...clienteOptions,
    ],
    [clienteOptions, selectedClienteValue]
  )

  const comprobanteTabOptions = useMemo(() => {
    if (lockedTipos && lockedTipos.length > 0) {
      return [
        { value: "TODOS", label: "Todos" },
        ...lockedTipos.map((tipo) => ({
          value: tipo,
          label: formatComprobanteTipoLabel(tipo),
        })),
      ]
    }

    return [
      { value: "TODOS", label: "Todos" },
      ...getComprobanteTipoOptions(filters.comprobante === "TODOS" ? null : filters.comprobante)
        .filter(
          (option) =>
            ["NOTA DE VENTA", "BOLETA", "FACTURA"].includes(option.value) ||
            option.value === filters.comprobante
        )
        .map((option) => ({
          value: option.value,
          label: formatComprobanteTipoLabel(option.value),
        })),
    ]
  }, [filters.comprobante, lockedTipos])

  const activeFiltersCount = [
    filters.estado !== "TODOS",
    filters.idCliente !== null,
    filters.idUsuario !== null,
    filters.idSucursal !== null,
    filters.usarRangoFechas,
    !filters.usarRangoFechas && filters.periodo !== "HOY",
    filters.search.trim() !== "",
  ].filter(Boolean).length

  const filterFieldsProps: FilterFieldsProps = {
    filters,
    estadoOptions,
    canFilterByUsuario,
    canFilterBySucursal,
    selectedUsuarioValue,
    selectedSucursalValue,
    selectedClienteValue,
    clienteComboboxOptions,
    usuarioComboboxOptions,
    sucursalComboboxOptions,
    loadingClientes,
    errorClientes,
    searchCliente,
    setSearchCliente,
    loadingUsuarios,
    errorUsuarios,
    searchUsuario,
    setSearchUsuario,
    loadingSucursales,
    errorSucursales,
    searchSucursal,
    setSearchSucursal,
    isAdmin,
    onChange,
  }

  const parsedOrderId = Number(orderId)
  const validOrderId = Number.isInteger(parsedOrderId) && parsedOrderId > 0

  const handleOrderSearch = () => {
    if (!validOrderId) return
    setOrderSearchOpen(false)
    onSearchOrder(parsedOrderId)
  }

  return (
    <>
      <section className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm dark:border-stone-700/60 dark:bg-stone-800/80">
        <div className="flex flex-col gap-4">
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-stone-500 dark:text-stone-400">
                Buscar venta
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <Input
                    value={filters.search}
                    onChange={(event) =>
                      onChange({
                        ...filters,
                        search: event.target.value,
                      })
                    }
                    placeholder="Buscar por cliente, comprobante o id..."
                    className="h-11 border-stone-200 bg-white pl-10 text-sm dark:border-stone-700 dark:bg-stone-800"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setOrderSearchOpen(true)}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand"
                >
                  <MagnifyingGlassIcon className="h-4 w-4" />
                  Buscar N.º pedido
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-stone-500 dark:text-stone-400">
                Comprobantes
              </label>
              <div className="overflow-x-auto pb-1">
                <Tabs
                  value={filters.comprobante}
                  onValueChange={(value) =>
                    onChange({
                      ...filters,
                      comprobante: value as VentaHistorialFilters["comprobante"],
                    })
                  }
                  className="w-full"
                >
                  <TabsList className="h-auto min-w-max gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1 dark:border-stone-700 dark:bg-stone-900/60">
                    {comprobanteTabOptions.map((option) => (
                      <TabsTrigger
                        key={option.value}
                        value={option.value}
                        className="min-h-9 flex-none px-3 text-xs sm:px-4"
                      >
                        {option.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>
            </div>
          </div>

          <div className="sm:hidden rounded-2xl border border-stone-100 bg-stone-50/80 p-3 dark:border-stone-700 dark:bg-stone-900/40">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">
                  Resumen
                </p>
                <p className="mt-1 text-sm font-semibold text-stone-800 dark:text-stone-100">
                  {totalShown} venta(s) visibles
                </p>
                <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                  {pageElements} en pagina, {totalElements} total
                </p>
              </div>
              <div className="flex items-center gap-2">
                {onRefresh && (
                  <button
                    type="button"
                    onClick={onRefresh}
                    disabled={loading}
                    title="Recargar ventas"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 shadow-sm transition hover:bg-stone-50 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                  >
                    <ArrowPathIcon className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 shadow-sm transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                >
                  <AdjustmentsHorizontalIcon className="h-4 w-4" />
                  Filtros{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ""}
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {showReportePdf && (
                <button
                  type="button"
                  onClick={onDownloadReportPdf}
                  disabled={reportPdfLoading}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {reportPdfLoading ? "Generando PDF..." : "Reporte Envios PDF"}
                </button>
              )}
              <button
                type="button"
                onClick={onDownloadReport}
                disabled={reportLoading}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-[#16813f] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#156e37] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {reportLoading ? "Descargando..." : "Reporte Excel"}
              </button>
              {showReportePdf && (
                <button
                  type="button"
                  onClick={onDownloadReportIaPdf}
                  disabled={reportIaPdfLoading}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {reportIaPdfLoading ? "Generando IA..." : "Reporte Envios IA"}
                </button>
              )}
            </div>
          </div>

          <div className="hidden sm:block">
            <FilterFields {...filterFieldsProps} />

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <p className="text-xs text-muted-foreground">Estado se filtra en la pagina actual</p>
                {showReportePdf && (
                  <p className="text-xs text-muted-foreground">
                    En el PDF, la columna HORA usa la fecha de operacion del primer pago.
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Mostrando {totalShown} venta(s) de {pageElements} en la pagina actual ({totalElements} total)
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {onRefresh && (
                  <button
                    type="button"
                    onClick={onRefresh}
                    disabled={loading}
                    title="Recargar ventas"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-stone-300 px-3 text-sm font-semibold text-stone-600 transition-colors hover:bg-stone-100 disabled:opacity-60 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                  >
                    <ArrowPathIcon className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClear}
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-600 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  Limpiar filtros
                </button>
                {showReportePdf && (
                  <button
                    type="button"
                    onClick={onDownloadReportPdf}
                    disabled={reportPdfLoading}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {reportPdfLoading ? "Generando PDF..." : "Reporte Envios PDF"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onDownloadReport}
                  disabled={reportLoading}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-[#16813f] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#156e37] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {reportLoading ? "Descargando..." : "Reporte Excel"}
                </button>
                {showReportePdf && (
                  <button
                    type="button"
                    onClick={onDownloadReportIaPdf}
                    disabled={reportIaPdfLoading}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {reportIaPdfLoading ? "Generando IA..." : "Reporte Envios IA"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <Dialog
        open={orderSearchOpen}
        onOpenChange={(open) => {
          setOrderSearchOpen(open)
          if (!open) setOrderId("")
        }}
      >
        <DialogContent className="overflow-hidden p-0 sm:max-w-sm">
          <DialogHeader className="border-b bg-stone-50 px-6 py-5 text-center dark:bg-stone-900/60">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-surface text-brand-ink dark:bg-brand/15 dark:text-brand-ink">
              <MagnifyingGlassIcon className="h-5 w-5" />
            </span>
            <DialogTitle className="text-center text-xl font-bold">Buscar pedido</DialogTitle>
          </DialogHeader>

          <form
            className="space-y-5 px-6 pb-6 pt-5"
            onSubmit={(event) => {
              event.preventDefault()
              handleOrderSearch()
            }}
          >
            <div className="space-y-3">
              <label
                htmlFor="order-id-search"
                className="block text-center text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                Número de pedido
              </label>
              <Input
                id="order-id-search"
                type="text"
                inputMode="numeric"
                autoFocus
                value={orderId}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 12)
                  setOrderId(digits)
                }}
                placeholder="****"
                className="h-20 rounded-2xl border-2 border-stone-200 bg-stone-50 text-center !text-3xl font-black tracking-[0.18em] tabular-nums shadow-inner placeholder:text-stone-300 focus-visible:border-brand-accent focus-visible:ring-brand-accent/20 dark:border-stone-700 dark:bg-stone-900/60 dark:placeholder:text-stone-600"
              />
            </div>

            <DialogFooter className="grid grid-cols-2 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setOrderSearchOpen(false)}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-600 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!validOrderId}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand disabled:cursor-not-allowed disabled:opacity-50"
              >
                <MagnifyingGlassIcon className="h-4 w-4" />
                Buscar pedido
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <SheetContent side="bottom" className="flex h-[92dvh] flex-col gap-0 p-0 sm:hidden">
          <SheetHeader className="shrink-0 border-b border-stone-100 px-4 pb-3 pt-4 dark:border-stone-700/60">
            <SheetTitle className="text-sm">Filtros de ventas</SheetTitle>
            <SheetDescription className="text-xs">
              Ajusta cliente, usuario, sucursal, estado y fechas.
            </SheetDescription>
          </SheetHeader>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <FilterFields {...filterFieldsProps} />

            <div className="mt-4 rounded-2xl border border-stone-100 bg-stone-50/80 p-3 dark:border-stone-700 dark:bg-stone-900/40">
              <p className="text-xs text-stone-500 dark:text-stone-400">Estado se filtra en la pagina actual</p>
              {showReportePdf && (
                <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                  En el PDF, la columna HORA usa la fecha de operacion del primer pago.
                </p>
              )}
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                Mostrando {totalShown} venta(s) de {pageElements} en la pagina actual ({totalElements} total)
              </p>
            </div>
          </div>

          <SheetFooter className="shrink-0 border-t border-stone-100 px-4 py-4 dark:border-stone-700/60">
            <button
              type="button"
              onClick={onClear}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-600 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              Limpiar filtros
            </button>
            <SheetClose asChild>
              <button
                type="button"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-stone-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200"
              >
                Aplicar
              </button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
