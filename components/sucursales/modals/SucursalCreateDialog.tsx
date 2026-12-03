import { useEffect, useMemo, useState } from "react"
import { GlobeAltIcon } from "@/components/icons/heroicons"

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useEmpresaOptions } from "@/lib/hooks/useEmpresaOptions"
import {
  emptyCreate,
  type SucursalCreateRequest,
  type TipoSucursal,
} from "@/lib/types/sucursal"

interface SucursalCreateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (payload: SucursalCreateRequest) => Promise<boolean>
}

const phoneRegex = /^\d{7,15}$/
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const codigoSunatRegex = /^\d{4}$/

export function SucursalCreateDialog({
  open,
  onOpenChange,
  onCreate,
}: SucursalCreateDialogProps) {
  const [form, setForm] = useState<SucursalCreateRequest>(emptyCreate)
  const [isSaving, setIsSaving] = useState(false)
  const { empresas, loadingEmpresas, errorEmpresas, fetchEmpresas } =
    useEmpresaOptions(open)

  useEffect(() => {
    if (!open || empresas.length === 0) return

    setForm((previous) => {
      const existsInList = empresas.some(
        (empresa) => empresa.idEmpresa === previous.idEmpresa
      )
      if (existsInList) return previous
      return { ...previous, idEmpresa: empresas[0].idEmpresa }
    })
  }, [empresas, open])

  const hasEmpresaSeleccionada = useMemo(
    () => empresas.some((empresa) => empresa.idEmpresa === form.idEmpresa),
    [empresas, form.idEmpresa]
  )
  const telefono = form.telefono ?? ""
  const correo = form.correo ?? ""
  const codigoCodigo = form.codigoEstablecimientoSunat ?? ""
  const canUseForEcommerce = form.tipo === "VENTA"

  const isCreateValid = useMemo(
    () =>
      form.nombre.trim() !== "" &&
      form.ciudad.trim() !== "" &&
      form.direccion.trim() !== "" &&
      (form.ubigeo ?? "").length === 6 &&
      (telefono === "" || phoneRegex.test(telefono)) &&
      (correo === "" || emailRegex.test(correo)) &&
      (codigoCodigo === "" || codigoSunatRegex.test(codigoCodigo)) &&
      Number.isInteger(form.idEmpresa) &&
      form.idEmpresa > 0 &&
      hasEmpresaSeleccionada,
    [correo, codigoCodigo, form, hasEmpresaSeleccionada, telefono]
  )

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen)
    if (!nextOpen) {
      setForm(emptyCreate)
    }
  }

  const handleCreate = async () => {
    setIsSaving(true)
    try {
      const success = await onCreate(form)
      if (success) {
        handleOpenChange(false)
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-120">
        <DialogHeader>
          <DialogTitle>Nueva Sucursal</DialogTitle>
          <DialogDescription>
            Completa los datos para registrar una nueva sucursal.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="c-nombre-sucursal">Nombre</Label>
            <Input
              id="c-nombre-sucursal"
              placeholder="Sucursal Gamarra"
              value={form.nombre}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  nombre: event.target.value,
                }))
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="c-ciudad-sucursal">Ciudad</Label>
              <Input
                id="c-ciudad-sucursal"
                placeholder="Lima"
                value={form.ciudad}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    ciudad: event.target.value,
                  }))
                }
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="c-direccion-sucursal">Direccion</Label>
              <Input
                id="c-direccion-sucursal"
                placeholder="Jr. Gamarra 1234, La Victoria"
                value={form.direccion}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    direccion: event.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="c-telefono-sucursal">Telefono</Label>
              <Input
                id="c-telefono-sucursal"
                placeholder="014567890"
                maxLength={15}
                value={telefono}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    telefono: event.target.value.replace(/\D/g, "").slice(0, 15),
                  }))
                }
              />
              {telefono.length > 0 && !phoneRegex.test(telefono) && (
                <p className="text-xs text-red-500">Debe tener entre 7 y 15 digitos</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="c-correo-sucursal">Correo</Label>
              <Input
                id="c-correo-sucursal"
                type="email"
                placeholder="gamarra@kimets.pe"
                value={correo}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    correo: event.target.value,
                  }))
                }
              />
              {correo.length > 0 && !emailRegex.test(correo) && (
                <p className="text-xs text-red-500">Formato de correo invalido</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="c-ubigeo-sucursal">Ubigeo</Label>
              <Input
                id="c-ubigeo-sucursal"
                placeholder="Ej: 150131"
                maxLength={6}
                value={form.ubigeo ?? ""}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    ubigeo: event.target.value.replace(/\D/g, "").slice(0, 6),
                  }))
                }
              />
              {(form.ubigeo?.length ?? 0) > 0 && (form.ubigeo?.length ?? 0) !== 6 && (
                <p className="text-xs text-red-500">El ubigeo debe tener exactamente 6 digitos</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="c-codigo-sunat-sucursal">
                Cod. Establecimiento SUNAT <span className="text-muted-foreground">(opcional)</span>
              </Label>
              <Input
                id="c-codigo-sunat-sucursal"
                placeholder="Ej: 0001"
                maxLength={4}
                value={codigoCodigo}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    codigoEstablecimientoSunat: event.target.value.replace(/\D/g, "").slice(0, 4),
                  }))
                }
              />
              {codigoCodigo.length > 0 && !codigoSunatRegex.test(codigoCodigo) && (
                <p className="text-xs text-red-500">Debe tener exactamente 4 digitos</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="c-tipo-sucursal">Tipo</Label>
              <Select
                value={form.tipo}
                onValueChange={(value) =>
                  setForm((previous) => ({
                    ...previous,
                    tipo: value as TipoSucursal,
                    publicarEcommerce:
                      value === "VENTA" ? previous.publicarEcommerce : false,
                  }))
                }
              >
                <SelectTrigger className="w-full" id="c-tipo-sucursal">
                  <SelectValue placeholder="Selecciona tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="VENTA">Venta</SelectItem>
                  <SelectItem value="ALMACEN">Almacen</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="c-empresa-sucursal">Empresa</Label>
              {loadingEmpresas ? (
                <Input id="c-empresa-sucursal" value="Cargando empresas..." disabled />
              ) : errorEmpresas ? (
                <div className="space-y-2">
                  <Input
                    id="c-empresa-sucursal"
                    value="No se pudieron cargar las empresas"
                    disabled
                  />
                  <button
                    type="button"
                    onClick={() => void fetchEmpresas()}
                    className="text-xs text-brand-ink underline hover:no-underline"
                  >
                    Reintentar
                  </button>
                </div>
              ) : empresas.length <= 1 ? (
                <Input
                  id="c-empresa-sucursal"
                  value={empresas[0]?.nombre ?? "Sin empresa disponible"}
                  disabled
                />
              ) : (
                <Select
                  value={String(form.idEmpresa)}
                  onValueChange={(value) =>
                    setForm((previous) => ({
                      ...previous,
                      idEmpresa: Number(value),
                    }))
                  }
                >
                  <SelectTrigger className="w-full" id="c-empresa-sucursal">
                    <SelectValue placeholder="Selecciona empresa" />
                  </SelectTrigger>
                  <SelectContent>
                    {empresas.map((empresa) => (
                      <SelectItem key={empresa.idEmpresa} value={String(empresa.idEmpresa)}>
                        {empresa.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          <div className="grid gap-2 rounded-lg border bg-muted/20 p-3">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <Label
                  htmlFor="c-ecommerce-sucursal"
                  className="inline-flex items-center gap-1.5 text-brand-ink dark:text-brand-ink"
                >
                  <GlobeAltIcon className="h-4 w-4" />
                  Usar como sucursal ecommerce
                </Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  Al activarla reemplazara a la sucursal ecommerce anterior.
                </p>
              </div>
              <Switch
                id="c-ecommerce-sucursal"
                checked={form.publicarEcommerce}
                disabled={!canUseForEcommerce}
                onCheckedChange={(checked) =>
                  setForm((previous) => ({
                    ...previous,
                    publicarEcommerce: checked,
                  }))
                }
                aria-label="Usar como sucursal ecommerce"
              />
            </div>
            {!canUseForEcommerce && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Solo una sucursal de tipo Venta puede usarse para ecommerce.
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </DialogClose>
          <Button
            type="button"
            onClick={handleCreate}
            disabled={!isCreateValid || isSaving || loadingEmpresas}
          >
            {isSaving ? "Guardando..." : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
