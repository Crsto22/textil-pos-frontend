"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  BellIcon,
  BuildingStorefrontIcon,
  ClockIcon,
  Cog6ToothIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  PhotoIcon,
} from "@/components/icons/heroicons"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"

import { ThemeToggle } from "@/components/theme-toggle"
import { UserAvatar } from "@/components/ui/user-avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/lib/auth/auth-context"
import { hasAccess } from "@/lib/auth/permissions"
import { getRoleLabel } from "@/lib/auth/roles"
import {
  CURRENT_NOTIFICATION_BADGE_IDS,
  getAppNotificationsForRole,
  type AppNotification,
} from "@/lib/app-notifications"
import { useTurnoCountdown, type TurnoFase } from "@/lib/hooks/useTurnoCountdown"
import { getTodayTurnoHorario, JS_DAY_TO_DIA_SEMANA } from "@/lib/turno-schedule-utils"
import { navSections } from "@/components/Sidebar"

interface HeaderProps {
  onMenuToggle: () => void
}

const barColorByFase: Record<TurnoFase, string> = {
  inactivo: "bg-stone-300 dark:bg-stone-600",
  normal: "bg-emerald-500",
  alerta: "bg-amber-500",
  peligro: "bg-rose-500",
  vencido: "bg-rose-600",
}

const textColorByFase: Record<TurnoFase, string> = {
  inactivo: "text-muted-foreground",
  normal: "text-emerald-600 dark:text-emerald-400",
  alerta: "text-amber-600 dark:text-amber-400",
  peligro: "text-rose-600 dark:text-rose-400",
  vencido: "text-rose-600 dark:text-rose-400",
}

const NOTIFICATIONS_STORAGE_KEY = "textil-pos.notifications.seen.v1"
const CRM_URL = process.env.NEXT_PUBLIC_CRM_URL || "https://crm.kiments.tech/"
const NOTA_VENTA_CONVERSION_NOTIFICATION_ID =
  "nota-venta-conversion-comprobante-2026-06-06"
const notaVentaConversionGuideSteps = [
  {
    step: "1",
    title: "Historial de ventas",
    description:
      "Desde el historial puedes abrir el menu de la nota de venta y seleccionar Convertir a factura/boleta.",
    imageSrc: "/img/guias/pantalla1.png",
  },
  {
    step: "2",
    title: "Detalle de venta",
    description:
      "Tambien puedes convertir la nota desde el detalle de la venta con el boton Convertir a factura o boleta.",
    imageSrc: "/img/guias/pantalla2.png",
  },
  {
    step: "3",
    title: "Configurar comprobante",
    description:
      "Elige si el comprobante destino sera boleta o factura, revisa el cliente y confirma la conversion.",
    imageSrc: "/img/guias/pantalla3.png",
  },
]

const notificationTypeLabel: Record<AppNotification["type"], string> = {
  update: "Actualizacion",
  bugfix: "Correccion",
  info: "Aviso",
}

const notificationDotClass: Record<AppNotification["severity"], string> = {
  info: "bg-brand",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
}

const readSeenNotificationsByUser = (): Record<string, string[]> => {
  if (typeof window === "undefined") return {}

  try {
    const rawSeenNotifications = window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY)
    const parsedSeenNotifications = rawSeenNotifications
      ? (JSON.parse(rawSeenNotifications) as Record<string, string[]>)
      : {}

    return parsedSeenNotifications && typeof parsedSeenNotifications === "object"
      ? parsedSeenNotifications
      : {}
  } catch {
    return {}
  }
}

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/ventas": "Ventas POS",
  "/ventas/pedidos": "Pedidos",
  "/ventas/cotizacion": "Cotizaciones",
  "/ventas/cotizacion/historial": "Historial de Cotizaciones",
  "/ventas/historial": "Comprobantes",
  "/ventas/guia-remision": "Guia de Remision Remitente",
  "/ventas/guia-remision/nueva": "Nueva Guia de Remision Remitente",
  "/ventas/guia-remision/catalogos/conductores": "Catalogos GRE Remitente no Vigentes",
  "/ventas/guia-remision/catalogos/transportistas": "Catalogos GRE Remitente no Vigentes",
  "/ventas/guia-remision/catalogos/vehiculos": "Catalogos GRE Remitente no Vigentes",
  "/ventas/nota-credito": "Nota de Crédito",
  "/ventas/pagos": "Historial de Pagos",
  "/reportes/ventas": "Reporte de Ventas",
  "/productos": "Productos",
  "/productos/nuevo": "Nuevo Producto",
  "/productos/carga-masiva": "Carga Masiva de Productos",
  "/reportes/productos": "Reporte de Productos",
  "/reportes/clientes": "Reporte de Clientes",
  "/reportes/usuarios": "Reporte de Usuarios",
  "/clientes": "Clientes",
  "/turnos": "Turnos",
  "/usuarios": "Usuarios",
  "/sucursales": "Sucursales",
  "/productos/tallas": "Tallas",
  "/productos/colores": "Colores",
  "/configuracion/empresa": "Configuracion de Empresa",
  "/configuracion/cuenta": "Configuracion de Cuenta",
  "/configuracion/metodos-pago": "Metodos de Pago",
  "/configuracion/comprobantes": "Series",
}

const getSectionLabel = (pathname: string) => {
  if (pathname.startsWith("/reportes")) return "Reportes"
  if (pathname.startsWith("/ventas/guia-remision")) return "GRE Remitente"
  if (pathname.startsWith("/ventas/historial")) return "Facturacion"
  if (
    pathname.startsWith("/ventas/cotizacion/historial") ||
    pathname.startsWith("/ventas/pagos")
  ) return "Historial"
  if (
    pathname.startsWith("/ventas/nota-credito") ||
    pathname.startsWith("/configuracion/comprobantes")
  ) return "Facturacion"
  if (pathname.startsWith("/ventas") || pathname.startsWith("/clientes")) return "Operaciones"
  if (pathname.startsWith("/productos")) return "Catalogo"
  if (pathname.startsWith("/configuracion")) return "Configuracion"
  if (pathname.startsWith("/usuarios")) return "Usuarios"
  if (pathname.startsWith("/sucursales") || pathname.startsWith("/turnos")) return "Administracion"
  return "Principal"
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="currentColor"
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.33 4.96L2 22l5.25-1.38a9.88 9.88 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91S17.51 2 12.04 2Zm0 18.16h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.25-4.39 8.25 8.25 0 1 1 8.24 8.25Zm4.52-6.18c-.25-.12-1.47-.73-1.7-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.78.98-.14.16-.29.18-.54.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.71-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.47c-.16 0-.43.06-.66.31-.23.25-.87.85-.87 2.08s.89 2.41 1.02 2.58c.12.16 1.76 2.69 4.27 3.77.6.26 1.06.41 1.42.53.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.14-1.18-.06-.1-.23-.16-.48-.28Z" />
    </svg>
  )
}

export function Header({ onMenuToggle }: HeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuth()
  const [seenNotificationsByUser, setSeenNotificationsByUser] = useState<
    Record<string, string[]>
  >(readSeenNotificationsByUser)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isNotaVentaGuideOpen, setIsNotaVentaGuideOpen] = useState(false)

  const turnoCountdown = useTurnoCountdown(
    user?.horaInicioTurno,
    user?.horaFinTurno,
    user?.horariosTurno
  )
  const todayTurnoDia = JS_DAY_TO_DIA_SEMANA[new Date().getDay()]
  const todayTurnoHorario = getTodayTurnoHorario(
    user?.horaInicioTurno,
    user?.horaFinTurno,
    user?.horariosTurno
  )
  const hasTodaySpecialSchedule =
    Array.isArray(user?.horariosTurno) &&
    user.horariosTurno.some((horario) => horario.dia === todayTurnoDia)

  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const searchInputRef = useRef<HTMLInputElement>(null)
  const notificationStorageUserKey = user ? String(user.idUsuario) : null
  const seenNotificationIds = notificationStorageUserKey
    ? (seenNotificationsByUser[notificationStorageUserKey] ?? [])
    : []
  const roleNotifications = useMemo(
    () => getAppNotificationsForRole(user?.rol),
    [user?.rol]
  )
  const unreadNotificationsCount = roleNotifications.filter(
    (notification) =>
      CURRENT_NOTIFICATION_BADGE_IDS.includes(notification.id) &&
      !seenNotificationIds.includes(notification.id)
  ).length
  const showCrmWhatsapp = user?.rol === "ADMINISTRADOR" || user?.accesoCrm === true

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50)
    }
  }, [isSearchOpen])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault()
        setIsSearchOpen((prev) => !prev)
      }
      if (e.key === "Escape") {
        setIsSearchOpen(false)
        setSearchQuery("")
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [])

  const modalFilteredSections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (!hasAccess(user?.rol, item.href, user?.puedeAceptarPedidos)) return false
        if (!searchQuery.trim()) return true
        const q = searchQuery.toLowerCase()
        return (
          item.label.toLowerCase().includes(q) ||
          item.href.toLowerCase().includes(q) ||
          section.subtitle.toLowerCase().includes(q)
        )
      }),
    }))
    .filter((section) => section.items.length > 0)

  const totalModulos = navSections
    .flatMap((s) => s.items)
    .filter((item) => hasAccess(user?.rol, item.href, user?.puedeAceptarPedidos)).length

  const title =
    pageTitles[pathname] ??
    (/^\/ventas\/historial\/\d+$/.test(pathname)
      ? "Detalle de Comprobante"
      : /^\/productos\/\d+\/editar$/.test(pathname)
        ? "Editar Producto"
        : /^\/ventas\/cotizacion\/\d+\/editar$/.test(pathname)
          ? "Editar Cotizacion"
          : "Panel")

  const sectionLabel = getSectionLabel(pathname)

  const handleLogout = async () => {
    await logout()
    router.replace("/")
  }

  const markRoleNotificationsAsSeen = () => {
    if (!notificationStorageUserKey || roleNotifications.length === 0) return

    const nextSeenIds = Array.from(
      new Set([
        ...seenNotificationIds,
        ...roleNotifications.map((notification) => notification.id),
      ])
    )

    const nextSeenNotificationsByUser = {
      ...seenNotificationsByUser,
      [notificationStorageUserKey]: nextSeenIds,
    }

    setSeenNotificationsByUser(nextSeenNotificationsByUser)

    try {
      window.localStorage.setItem(
        NOTIFICATIONS_STORAGE_KEY,
        JSON.stringify(nextSeenNotificationsByUser)
      )
    } catch {
      // El contador se actualiza en memoria aunque localStorage no este disponible.
    }
  }

  const handleNotificationsOpenChange = (open: boolean) => {
    setIsNotificationsOpen(open)
    if (open) {
      markRoleNotificationsAsSeen()
    }
  }

  const closeSearch = () => {
    setIsSearchOpen(false)
    setSearchQuery("")
  }

  const openNotification = (notification: AppNotification) => {
    setIsNotificationsOpen(false)

    if (notification.id === NOTA_VENTA_CONVERSION_NOTIFICATION_ID) {
      setIsNotaVentaGuideOpen(true)
      return
    }

    if (notification.href) {
      router.push(notification.href)
    }
  }

  return (
    <>
    <Dialog open={isNotaVentaGuideOpen} onOpenChange={setIsNotaVentaGuideOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Convertir nota de venta a comprobante</DialogTitle>
          <DialogDescription>
            Guia visual para convertir una nota de venta en boleta o factura.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-3">
          {notaVentaConversionGuideSteps.map((item) => (
            <div
              key={item.step}
              className="overflow-hidden rounded-lg border border-stone-200 bg-white dark:border-white/10 dark:bg-white/[0.03]"
            >
              <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-stone-100 text-stone-400 dark:bg-white/5 dark:text-stone-500">
                <Image
                  src={item.imageSrc}
                  alt={`${item.step}. ${item.title}`}
                  fill
                  sizes="(min-width: 640px) 33vw, 100vw"
                  className="object-cover"
                  onError={(event) => {
                    event.currentTarget.classList.add("hidden")
                    event.currentTarget.nextElementSibling?.classList.remove("hidden")
                  }}
                />
                <div className="hidden flex-col items-center gap-2 px-4 text-center">
                  <PhotoIcon className="h-8 w-8" />
                  <span className="text-xs font-medium">Imagen {item.step}</span>
                  <span className="break-all text-[10px] text-stone-400">
                    {item.imageSrc}
                  </span>
                </div>
              </div>
              <div className="p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                    {item.step}
                  </span>
                  <p className="text-sm font-semibold text-stone-900 dark:text-white">
                    {item.title}
                  </p>
                </div>
                <p className="text-xs leading-5 text-stone-600 dark:text-stone-300">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>

    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[oklch(0.13_0_0/.95)]">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">

        {/* Izquierda: toggle + breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={onMenuToggle}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-white lg:hidden"
            aria-label="Abrir menu"
          >
            <Bars3Icon className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden shrink-0 rounded-md bg-brand-surface px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-widest text-brand-ink sm:inline-flex dark:bg-brand/10 dark:text-brand-ink">
              {sectionLabel}
            </span>
            <span className="hidden h-4 w-px bg-stone-200 sm:block dark:bg-white/10" />
            <h1 className="truncate text-[15px] font-semibold text-stone-900 dark:text-white">
              {title}
            </h1>
          </div>
        </div>

        {/* Derecha: acciones */}
        <div className="flex items-center gap-1.5">
          {/* Trigger buscador — solo large screens */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="hidden lg:flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-3 py-1.5 text-sm text-stone-400 transition-colors hover:border-stone-300 hover:bg-white hover:text-stone-600 dark:border-white/10 dark:bg-white/5 dark:hover:border-white/20 dark:hover:bg-white/10 dark:hover:text-stone-300"
          >
            <MagnifyingGlassIcon className="h-4 w-4 shrink-0" />
            <span className="w-64 text-left text-xs">Buscar modulo...</span>
            <span className="rounded border border-stone-200 bg-white px-1 py-0.5 text-[10px] font-medium text-stone-400 dark:border-white/10 dark:bg-white/5">
              ⌘K
            </span>
          </button>

          <ThemeToggle
            variant="ghost"
            size="icon-sm"
            className="h-9 w-9 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-white"
          />

          {user && (
            <>
              <DropdownMenu
                open={isNotificationsOpen}
                onOpenChange={handleNotificationsOpenChange}
              >
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 outline-none ring-brand-accent/40 transition-colors hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-2 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-white"
                    aria-label="Ver notificaciones"
                  >
                    <BellIcon className="h-5 w-5" />
                    {unreadNotificationsCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-[oklch(0.13_0_0)]">
                        {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
                      </span>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-[min(22rem,calc(100vw-2rem))] overflow-hidden p-0"
                >
                  <DropdownMenuLabel className="border-b border-stone-100 bg-stone-50/80 px-4 py-3 font-normal dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-stone-900 dark:text-white">
                          Notificaciones
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Avisos de la app para tu rol
                        </p>
                      </div>
                      {roleNotifications.length > 0 && (
                        <span className="rounded-full bg-brand-surface px-2 py-0.5 text-[10px] font-semibold text-brand-ink dark:bg-brand/15 dark:text-brand-ink">
                          {roleNotifications.length}
                        </span>
                      )}
                    </div>
                  </DropdownMenuLabel>

                  <div className="max-h-[360px] overflow-y-auto p-2">
                    {roleNotifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <BellIcon className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-600" />
                        <p className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-200">
                          Sin notificaciones
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          No hay avisos nuevos para tu rol.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {roleNotifications.map((notification) => {
                          const isUnread = !seenNotificationIds.includes(notification.id)
                          const notificationHref = notification.href
                          const hasNotificationAction =
                            notificationHref ||
                            notification.id === NOTA_VENTA_CONVERSION_NOTIFICATION_ID
                          const NotificationItem = hasNotificationAction ? "button" : "div"

                          return (
                            <NotificationItem
                              key={notification.id}
                              type={hasNotificationAction ? "button" : undefined}
                              onClick={
                                hasNotificationAction
                                  ? () => openNotification(notification)
                                  : undefined
                              }
                              className={`rounded-lg border px-3 py-2.5 transition-colors ${
                                isUnread
                                  ? "border-brand-line bg-brand-surface/70 dark:border-brand-accent/25 dark:bg-brand/10"
                                  : "border-transparent hover:bg-stone-50 dark:hover:bg-white/[0.04]"
                              } ${hasNotificationAction ? "w-full cursor-pointer text-left" : ""}`}
                            >
                              <div className="flex items-start gap-3">
                                <span
                                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notificationDotClass[notification.severity]}`}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <p className="truncate text-sm font-semibold text-stone-900 dark:text-white">
                                      {notification.title}
                                    </p>
                                    {isUnread && (
                                      <span className="shrink-0 rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                                        Nuevo
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-1 text-xs leading-5 text-stone-600 dark:text-stone-300">
                                    {notification.description}
                                  </p>
                                  <div className="mt-2 flex items-center justify-between gap-3 text-[10px] text-muted-foreground">
                                    <span>{notificationTypeLabel[notification.type]}</span>
                                    <span>{notification.date}</span>
                                  </div>
                                </div>
                              </div>
                            </NotificationItem>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>

              {showCrmWhatsapp && (
                <a
                  href={CRM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-emerald-600 outline-none ring-emerald-500/40 transition-colors hover:bg-emerald-50 hover:text-emerald-700 focus-visible:ring-2 dark:text-emerald-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
                  aria-label="Abrir Kiments CRM"
                  title="Abrir Kiments CRM"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                </a>
              )}

              <span className="mx-0.5 hidden h-5 w-px bg-stone-200 sm:block dark:bg-white/10" />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="group flex items-center gap-2.5 rounded-xl px-1.5 py-1 outline-none ring-brand-accent/40 transition-colors hover:bg-stone-100 focus-visible:ring-2 dark:hover:bg-white/10"
                    aria-label="Menu de usuario"
                  >
                    <div className="relative shrink-0">
                      <UserAvatar
                        nombre={user.nombre}
                        apellido={user.apellido}
                        fotoPerfilUrl={user.fotoPerfilUrl}
                        className="h-8 w-8 ring-2 ring-brand-accent/25 transition-all group-hover:ring-brand-accent/50 dark:ring-brand-accent/25 dark:group-hover:ring-brand-accent/50"
                        fallbackClassName="bg-gradient-to-br from-brand to-brand-hover text-white"
                        textClassName="text-[11px] font-bold"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-[oklch(0.13_0_0)]" />
                    </div>
                    <div className="hidden min-w-0 max-w-[140px] text-left leading-none sm:block">
                      <p className="truncate text-[13px] font-semibold text-stone-900 dark:text-white">
                        {user.nombre} {user.apellido}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-brand-ink dark:text-brand-ink">
                        {getRoleLabel(user.rol)}
                      </p>
                    </div>
                    {turnoCountdown.fase === "vencido" && (
                      <span className="hidden shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-600 sm:inline-flex dark:bg-rose-500/15 dark:text-rose-400">
                        <ExclamationTriangleIcon className="h-3 w-3" />
                        Turno acabado
                      </span>
                    )}
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-64 overflow-hidden p-0"
                >
                  {/* Cabecera con info del usuario */}
                  <DropdownMenuLabel className="p-0 font-normal">
                    <div className="flex items-center gap-3 bg-gradient-to-br from-stone-50 to-brand-surface-2/40 p-4 dark:from-white/[0.03] dark:to-brand-hover/5">
                      <div className="relative shrink-0">
                        <UserAvatar
                          nombre={user.nombre}
                          apellido={user.apellido}
                          fotoPerfilUrl={user.fotoPerfilUrl}
                          className="h-11 w-11 ring-2 ring-brand-accent/20 dark:ring-brand-accent/20"
                          fallbackClassName="bg-gradient-to-br from-brand to-brand-hover text-white"
                          textClassName="text-xs font-bold"
                        />
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-[hsl(var(--popover))]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-stone-900 dark:text-white">
                          {user.nombre} {user.apellido}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {user.correo}
                        </p>
                        <span className="mt-1.5 inline-flex items-center rounded-full bg-brand-surface px-2 py-0.5 text-[10px] font-semibold leading-none text-brand-ink dark:bg-brand/15 dark:text-brand-ink">
                          {getRoleLabel(user.rol)}
                        </span>
                      </div>
                    </div>
                  </DropdownMenuLabel>

                  {/* Sucursales asignadas */}
                  {user.sucursalesPermitidas && user.sucursalesPermitidas.length > 0 && (
                    <>
                      <DropdownMenuSeparator className="my-0" />
                      <div className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <BuildingStorefrontIcon className="h-3.5 w-3.5 text-muted-foreground" />
                          <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                            Sucursales
                          </p>
                        </div>
                        <div className="space-y-1">
                          {user.sucursalesPermitidas.map((s) => (
                            <div key={s.idSucursal} className="flex items-center gap-2">
                              <div className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.idSucursal === user.idSucursal ? 'bg-emerald-500' : 'bg-stone-300 dark:bg-stone-600'}`} />
                              <span className={`text-xs ${s.idSucursal === user.idSucursal ? 'font-semibold text-stone-700 dark:text-stone-200' : 'text-muted-foreground'}`}>
                                {s.nombreSucursal}
                              </span>
                              {s.idSucursal === user.idSucursal && (
                                <span className="text-[9px] font-medium text-emerald-600 dark:text-emerald-400">Principal</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Turno y tiempo restante */}
                  {user.nombreTurno && (
                    <>
                      <DropdownMenuSeparator className="my-0" />
                      <div className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <ClockIcon className="h-3.5 w-3.5 text-muted-foreground" />
                          <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                            Turno
                          </p>
                        </div>
                        <p className="text-xs font-medium text-stone-700 dark:text-stone-200">
                          {user.nombreTurno} ({todayTurnoHorario.horaInicio} - {todayTurnoHorario.horaFin})
                        </p>
                        {hasTodaySpecialSchedule && (
                          <p className="mt-1 text-[10px] font-medium text-amber-600 dark:text-amber-300">
                            Horario especial de hoy
                          </p>
                        )}
                        {turnoCountdown.activo && (
                          <div className="mt-2">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] text-muted-foreground">{turnoCountdown.mensaje}</span>
                              <span className={`text-[10px] font-semibold ${textColorByFase[turnoCountdown.fase]}`}>{turnoCountdown.porcentajeTranscurrido}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-stone-100 dark:bg-stone-700">
                              <div
                                className={`h-1.5 rounded-full transition-all duration-1000 ${barColorByFase[turnoCountdown.fase]}`}
                                style={{ width: `${turnoCountdown.porcentajeTranscurrido}%` }}
                              />
                            </div>
                          </div>
                        )}
                        {!turnoCountdown.activo && turnoCountdown.fase !== "vencido" && (
                          <p className="mt-1 text-[10px] text-muted-foreground">{turnoCountdown.mensaje}</p>
                        )}
                        {turnoCountdown.fase === "vencido" && (
                          <div className="mt-2 flex items-center gap-1.5 rounded-md bg-rose-50 px-2 py-1.5 dark:bg-rose-500/10">
                            <ExclamationTriangleIcon className="h-3.5 w-3.5 shrink-0 text-rose-500 dark:text-rose-400" />
                            <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">Turno acabado</span>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <DropdownMenuSeparator className="my-0" />

                  <div className="p-1">
                    <DropdownMenuItem asChild>
                      <Link
                        href="/configuracion/cuenta"
                        className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm"
                      >
                        <Cog6ToothIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span>Configuracion de cuenta</span>
                      </Link>
                    </DropdownMenuItem>
                  </div>

                  <DropdownMenuSeparator className="my-0" />

                  <div className="p-1">
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-500/10 dark:focus:text-rose-300"
                    >
                      <ArrowRightStartOnRectangleIcon className="h-4 w-4 shrink-0" />
                      <span>Cerrar sesion</span>
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>
    </header>

      {/* Modal buscador */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-[200] flex items-start justify-center pt-20 px-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-stone-900/50 backdrop-blur-sm"
            onClick={closeSearch}
          />

          {/* Panel */}
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[0_24px_60px_rgba(0,0,0,0.18)] dark:border-stone-700/80 dark:bg-stone-900 dark:shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
            {/* Input */}
            <div className="flex items-center gap-3 border-b border-stone-100 px-4 py-3.5 dark:border-stone-700/60">
              <MagnifyingGlassIcon className="h-5 w-5 shrink-0 text-stone-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar modulo o pagina..."
                className="flex-1 bg-transparent text-sm text-stone-800 placeholder:text-stone-400 outline-none dark:text-stone-100 dark:placeholder:text-stone-500"
              />
              <button
                type="button"
                onClick={closeSearch}
                className="rounded-md border border-stone-200 px-1.5 py-0.5 text-[10px] font-medium text-stone-400 hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
              >
                ESC
              </button>
            </div>

            {/* Resultados */}
            <div className="max-h-[60vh] overflow-y-auto py-2">
              {modalFilteredSections.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-stone-400">
                  Sin resultados para &quot;{searchQuery}&quot;
                </p>
              ) : (
                modalFilteredSections.map((section) => (
                  <div key={section.subtitle} className="mb-1">
                    <p className="px-4 pb-1 pt-2 text-[10px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">
                      {section.subtitle}
                    </p>
                    {section.items.map((item) => {
                      const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`))
                      const Icon = active ? item.iconActive : item.icon
                      return (
                        <button
                          key={item.href}
                          type="button"
                          onClick={() => {
                            closeSearch()
                            router.push(item.href)
                          }}
                          className={`flex w-full items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-stone-50 dark:hover:bg-stone-800 ${
                            active ? "text-brand-ink dark:text-brand-ink" : "text-stone-700 dark:text-stone-300"
                          }`}
                        >
                          <Icon className={`h-4 w-4 shrink-0 ${active ? "text-brand-ink dark:text-brand-ink" : "text-stone-400"}`} />
                          <span className="flex-1 text-left">{item.label}</span>
                          {active && (
                            <span className="rounded-full bg-brand-surface px-2 py-0.5 text-[10px] font-medium text-brand-ink dark:bg-brand/20 dark:text-brand-ink">
                              Activo
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-stone-100 px-4 py-2.5 text-[11px] text-stone-400 dark:border-stone-700/60 dark:text-stone-500">
              {totalModulos} modulos disponibles · Ctrl+K para abrir/cerrar
            </div>
          </div>
        </div>
      )}
    </>
  )
}
