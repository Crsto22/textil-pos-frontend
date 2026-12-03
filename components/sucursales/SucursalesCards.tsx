import { memo } from "react"
import type React from "react"
import {
  ArchiveBoxIcon,
  BuildingStorefrontIcon,
  EnvelopeIcon,
  GlobeAltIcon,
  IdentificationIcon,
  MapPinIcon,
  PencilSquareIcon,
  PhoneIcon,
  TrashIcon,
  UserGroupIcon,
} from "@/components/icons/heroicons"

import { SucursalesCardsSkeleton } from "@/components/sucursales/SucursalesCardsSkeleton"
import { UserAvatar } from "@/components/ui/user-avatar"
import { cn } from "@/lib/utils"
import type { Sucursal } from "@/lib/types/sucursal"

interface SucursalesCardsProps {
  sucursales: Sucursal[]
  loading: boolean
  onEditSucursal: (sucursal: Sucursal) => void
  onDeleteSucursal: (sucursal: Sucursal) => void
}

/* ─── Status & accent color mapping ─── */

interface CardTheme {
  headerBg: string
  statusBadge: string
  statusText: string
}

const themes: Record<string, CardTheme> = {
  ACTIVO: {
    headerBg: "bg-stone-50 dark:bg-stone-900/30",
    statusBadge:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    statusText: "Operativa",
  },
  INACTIVO: {
    headerBg: "bg-rose-50 dark:bg-rose-950/30",
    statusBadge:
      "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
    statusText: "Cerrada",
  },
}

function getTheme(status: string): CardTheme {
  return (
    themes[status] ?? {
      headerBg: "bg-gray-50 dark:bg-gray-900/30",
      statusBadge:
        "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
      statusText: status,
    }
  )
}

/* ─── Tipo icon & color mapping ─── */

interface TipoTheme {
  iconBorder: string
  iconBg: string
  iconText: string
  badge: string
  badgeText: string
  Icon: React.ComponentType<{ className?: string }>
}

const tipoThemes: Record<string, TipoTheme> = {
  VENTA: {
    iconBorder: "border-brand-accent dark:border-brand-accent",
    iconBg: "bg-brand-surface dark:bg-brand-surface/40",
    iconText: "text-brand-ink dark:text-brand-ink",
    badge: "bg-brand-surface text-brand-ink dark:bg-brand-surface/40 dark:text-brand-ink",
    badgeText: "Venta",
    Icon: BuildingStorefrontIcon,
  },
  ALMACEN: {
    iconBorder: "border-amber-400 dark:border-amber-500",
    iconBg: "bg-amber-50 dark:bg-amber-950/40",
    iconText: "text-amber-500 dark:text-amber-400",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    badgeText: "Almacen",
    Icon: ArchiveBoxIcon,
  },
}

function getTipoTheme(tipo: string): TipoTheme {
  return (
    tipoThemes[tipo] ?? {
      iconBorder: "border-stone-400",
      iconBg: "bg-stone-50 dark:bg-stone-900/40",
      iconText: "text-stone-500 dark:text-stone-400",
      badge: "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300",
      badgeText: tipo,
      Icon: BuildingStorefrontIcon,
    }
  )
}

/* ─── Avatar colors for staff ─── */

const avatarColors = [
  "bg-brand",
  "bg-rose-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-brand",
  "bg-brand",
  "bg-brand",
  "bg-orange-500",
]

function getAvatarColor(index: number): string {
  return avatarColors[index % avatarColors.length]
}

function splitNombreCompleto(fullName: string) {
  const trimmed = fullName.trim()
  if (!trimmed) {
    return { nombre: "", apellido: "" }
  }

  const parts = trimmed.split(/\s+/)
  return {
    nombre: parts[0] ?? "",
    apellido: parts.slice(1).join(" "),
  }
}

/* ─── Main component ─── */

function SucursalesCardsComponent({
  sucursales,
  loading,
  onEditSucursal,
  onDeleteSucursal,
}: SucursalesCardsProps) {
  if (loading) {
    return <SucursalesCardsSkeleton />
  }

  if (sucursales.length === 0) {
    return (
      <div className="rounded-2xl border bg-card p-12 text-center text-sm text-muted-foreground">
        No se encontraron sucursales
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {sucursales.map((sucursal) => {
        const theme = getTheme(sucursal.estado)
        const tipoTheme = getTipoTheme(sucursal.tipo)
        const { Icon } = tipoTheme
        const usuarios = Array.isArray(sucursal.usuarios)
          ? sucursal.usuarios
          : []
        const usuariosDetalle = Array.isArray(sucursal.usuariosDetalle)
          ? sucursal.usuariosDetalle
          : []
        const usuariosPreview = usuariosDetalle.length > 0
          ? usuariosDetalle.slice(0, 4)
          : usuarios.slice(0, 4).map((nombreCompleto, index) => ({
              idUsuario: index + 1,
              nombreCompleto,
              fotoPerfilUrl: null,
            }))
        const usuariosTotal = Number.isFinite(sucursal.usuariosTotal)
          ? sucursal.usuariosTotal
          : Math.max(usuariosDetalle.length, usuarios.length)
        const usuariosHiddenCount =
          Number.isFinite(sucursal.usuariosFaltantes) && sucursal.usuariosFaltantes > 0
            ? sucursal.usuariosFaltantes
            : Math.max(0, usuariosTotal - usuariosPreview.length)

        return (
          <article
            key={sucursal.idSucursal}
            className="relative overflow-hidden rounded-2xl bg-card shadow-sm transition-shadow duration-200 hover:shadow-md"
          >
            {/* ─── Header with colored background ─── */}
            <div
              className={cn(
                "px-5 pt-5 pb-4",
                theme.headerBg
              )}
            >
              <div className="flex items-start justify-between gap-3">
                {/* Icon + Title */}
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2",
                      tipoTheme.iconBorder,
                      tipoTheme.iconBg
                    )}
                  >
                    <Icon className={cn("h-5 w-5", tipoTheme.iconText)} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-[15px] font-bold leading-snug text-foreground">
                      {sucursal.nombre}
                    </h3>
                    {/* Tags */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                        {sucursal.nombreEmpresa}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          theme.statusBadge
                        )}
                      >
                        {theme.statusText}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          tipoTheme.badge
                        )}
                      >
                        <Icon className="h-3 w-3" />
                        {tipoTheme.badgeText}
                      </span>
                      {sucursal.publicarEcommerce && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-surface px-2.5 py-0.5 text-[11px] font-semibold text-brand-ink dark:bg-brand-surface/40 dark:text-brand-ink">
                          <GlobeAltIcon className="h-3.5 w-3.5" />
                          Ecommerce
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onEditSucursal(sucursal)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-ink transition-colors hover:bg-white/60 dark:hover:bg-brand/10"
                    aria-label={`Editar ${sucursal.nombre}`}
                    title="Editar sucursal"
                  >
                    <PencilSquareIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSucursal(sucursal)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500 transition-colors hover:bg-white/60 dark:hover:bg-red-500/10"
                    aria-label={`Eliminar ${sucursal.nombre}`}
                    title="Eliminar sucursal"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* ─── Info rows ─── */}
            <div className="space-y-2 px-5 pt-4">
              <p className="flex items-start gap-2.5 text-[13px] text-muted-foreground">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/60" />
                <span className="line-clamp-2 leading-snug">
                  {sucursal.direccion || "Sin direccion"}
                  {sucursal.ciudad && (
                    <span className="text-muted-foreground/70"> — {sucursal.ciudad}</span>
                  )}
                  {sucursal.ubigeo && (
                    <span className="ml-1 inline-flex items-center rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-mono font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                      {sucursal.ubigeo}
                    </span>
                  )}
                </span>
              </p>
              {sucursal.telefono && (
                <p className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
                  <PhoneIcon className="h-4 w-4 shrink-0 text-muted-foreground/60" />
                  <span className="truncate">{sucursal.telefono}</span>
                </p>
              )}
              {sucursal.correo && (
                <p className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
                  <EnvelopeIcon className="h-4 w-4 shrink-0 text-muted-foreground/60" />
                  <span className="truncate">{sucursal.correo}</span>
                </p>
              )}
              {sucursal.codigoEstablecimientoSunat && (
                <p className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
                  <IdentificationIcon className="h-4 w-4 shrink-0 text-muted-foreground/60" />
                  <span className="font-mono text-[12px]">
                    SUNAT: {sucursal.codigoEstablecimientoSunat}
                  </span>
                </p>
              )}
            </div>

            {/* ─── Staff section ─── */}
            <div className="px-5 pt-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <UserGroupIcon className="h-3.5 w-3.5" />
                    Staff
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {usuariosTotal > 0
                      ? `${usuariosTotal} usuario${usuariosTotal === 1 ? "" : "s"} asignado${usuariosTotal === 1 ? "" : "s"}`
                      : "Sin usuarios asignados"}
                  </p>
                </div>
                <div className="flex -space-x-2">
                  {usuariosPreview.map((usuario, idx) => {
                    const parsedName = splitNombreCompleto(usuario.nombreCompleto)

                    return (
                      <span
                        key={`${sucursal.idSucursal}-${usuario.idUsuario}-${usuario.nombreCompleto}`}
                        className="inline-flex rounded-full border-2 border-card shadow-sm"
                        title={usuario.nombreCompleto}
                      >
                        <UserAvatar
                          nombre={parsedName.nombre}
                          apellido={parsedName.apellido}
                          fotoPerfilUrl={usuario.fotoPerfilUrl}
                          className="h-7 w-7"
                          fallbackClassName={getAvatarColor(idx)}
                          textClassName="text-[10px] font-bold"
                          alt={`Foto de perfil de ${usuario.nombreCompleto}`}
                        />
                      </span>
                    )
                  })}
                  {usuariosHiddenCount > 0 && (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-card bg-stone-200 text-[10px] font-bold text-stone-600 shadow-sm dark:bg-stone-700 dark:text-stone-300">
                      +{usuariosHiddenCount}
                    </span>
                  )}
                </div>
              </div>

              {usuariosPreview.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {usuariosPreview.map((usuario, idx) => (
                    <span
                      key={`${sucursal.idSucursal}-label-${usuario.idUsuario}-${idx}`}
                      className="inline-flex max-w-full items-center gap-2 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-200"
                      title={usuario.nombreCompleto}
                    >
                      <span
                        className={cn(
                          "inline-flex h-2 w-2 rounded-full",
                          usuario.fotoPerfilUrl ? "bg-emerald-500" : "bg-stone-400"
                        )}
                      />
                      <span className="truncate">{usuario.nombreCompleto}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* ─── Bottom spacing ─── */}
            <div className="h-5" />
          </article>
        )
      })}
    </div>
  )
}

export const SucursalesCards = memo(SucursalesCardsComponent)
