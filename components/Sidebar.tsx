"use client"

import { useEffect, useState, type ComponentType } from "react"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { useCompany } from "@/lib/company/company-context"
import { useAuth } from "@/lib/auth/auth-context"
import { hasAccess } from "@/lib/auth/permissions"
import { KimentsLogo } from "@/components/KimentsLogo"

import {
    BanknotesIcon,
    Squares2X2Icon,
    ChevronLeftIcon,
    CreditCardIcon,
    CubeIcon,
    Cog6ToothIcon,
    ShoppingCartIcon,
    UserCircleIcon,
    WrenchScrewdriverIcon,
    UsersIcon,
    XMarkIcon,
    HomeModernIcon,
    BuildingOffice2Icon,
    CalendarDaysIcon,
    ClipboardDocumentListIcon,
    SwatchIcon,
    TagIcon,
    RectangleStackIcon,
    DocumentArrowUpIcon,
    DocumentTextIcon,
    QueueListIcon,
    TruckIcon,
    ChevronDownIcon,
    MagnifyingGlassIcon,
    ChartBarIcon,
    DocumentChartBarIcon,
    ChartPieIcon,
    PresentationChartLineIcon,
    ArchiveBoxIcon,
    ArrowsRightLeftIcon,
    ShoppingBagIcon,
    GlobeAltIcon,
    FingerPrintIcon,
    ComputerDesktopIcon,
} from "@/components/icons/heroicons"
import {
    BanknotesIcon as BanknotesIconSolid,
    Squares2X2Icon as Squares2X2IconSolid,
    CreditCardIcon as CreditCardIconSolid,
    CubeIcon as CubeIconSolid,
    Cog6ToothIcon as Cog6ToothIconSolid,
    ShoppingCartIcon as ShoppingCartIconSolid,
    UserCircleIcon as UserCircleIconSolid,
    WrenchScrewdriverIcon as WrenchScrewdriverIconSolid,
    UsersIcon as UsersIconSolid,
    BuildingOffice2Icon as BuildingOffice2IconSolid,
    CalendarDaysIcon as CalendarDaysIconSolid,
    ClipboardDocumentListIcon as ClipboardDocumentListIconSolid,
    SwatchIcon as SwatchIconSolid,
    TagIcon as TagIconSolid,
    RectangleStackIcon as RectangleStackIconSolid,
    DocumentArrowUpIcon as DocumentArrowUpIconSolid,
    DocumentTextIcon as DocumentTextIconSolid,
    QueueListIcon as QueueListIconSolid,
    TruckIcon as TruckIconSolid,
    ChartBarIcon as ChartBarIconSolid,
    DocumentChartBarIcon as DocumentChartBarIconSolid,
    ChartPieIcon as ChartPieIconSolid,
    PresentationChartLineIcon as PresentationChartLineIconSolid,
    ArchiveBoxIcon as ArchiveBoxIconSolid,
    ArrowsRightLeftIcon as ArrowsRightLeftIconSolid,
    ShoppingBagIcon as ShoppingBagIconSolid,
    GlobeAltIcon as GlobeAltIconSolid,
    FingerPrintIcon as FingerPrintIconSolid,
    ComputerDesktopIcon as ComputerDesktopIconSolid,
} from "@/components/icons/heroicons-solid"

interface SidebarProps {
    isOpen: boolean
    collapsed: boolean
    onClose: () => void
    onToggleCollapse: () => void
}

export interface SidebarItem {
    label: string
    href: string
    icon: ComponentType<{ className?: string }>
    iconActive: ComponentType<{ className?: string }>
    badge?: string
    disabled?: boolean
}

export interface SidebarSection {
    subtitle: string
    items: SidebarItem[]
}

export const navSections: SidebarSection[] = [
    {
        subtitle: "Principal",
        items: [
            { label: "Dashboard", href: "/dashboard", icon: Squares2X2Icon, iconActive: Squares2X2IconSolid },
        ],
    },
    {
        subtitle: "Operaciones",
        items: [
            { label: "Ventas POS", href: "/ventas", icon: ShoppingCartIcon, iconActive: ShoppingCartIconSolid },
            { label: "Pedidos", href: "/ventas/pedidos", icon: ShoppingBagIcon, iconActive: ShoppingBagIconSolid, badge: "Nuevo" },
            { label: "Cotizaciones", href: "/ventas/cotizacion", icon: DocumentTextIcon, iconActive: DocumentTextIconSolid },
            { label: "Clientes", href: "/clientes", icon: UsersIcon, iconActive: UsersIconSolid },
        ],
    },
    {
        subtitle: "Historial",
        items: [
            { label: "Historial de ventas", href: "/ventas/historial-ventas", icon: ClipboardDocumentListIcon, iconActive: ClipboardDocumentListIconSolid },
            { label: "Historial cotizaciones", href: "/ventas/cotizacion/historial", icon: DocumentTextIcon, iconActive: DocumentTextIconSolid },
            { label: "Historial pagos", href: "/ventas/pagos", icon: BanknotesIcon, iconActive: BanknotesIconSolid },
        ],
    },
    {
        subtitle: "Facturacion",
        items: [
            { label: "Comprobantes", href: "/ventas/historial", icon: ClipboardDocumentListIcon, iconActive: ClipboardDocumentListIconSolid },
            { label: "Nota de credito", href: "/ventas/nota-credito", icon: DocumentTextIcon, iconActive: DocumentTextIconSolid },
            { label: "Series", href: "/configuracion/comprobantes", icon: QueueListIcon, iconActive: QueueListIconSolid },
        ],
    },
    {
        subtitle: "GRE",
        items: [
            { label: "GRE Remitente", href: "/ventas/guia-remision", icon: TruckIcon, iconActive: TruckIconSolid },
            { label: "Conductores", href: "/ventas/guia-remision/conductores", icon: UserCircleIcon, iconActive: UserCircleIconSolid },
        ],
    },
    {
        subtitle: "Catalogo",
        items: [
            { label: "Productos", href: "/productos", icon: CubeIcon, iconActive: CubeIconSolid },
            { label: "Ofertas", href: "/productos/ofertas", icon: TagIcon, iconActive: TagIconSolid },
            { label: "Carga masiva", href: "/productos/carga-masiva", icon: DocumentArrowUpIcon, iconActive: DocumentArrowUpIconSolid },
            { label: "Categorias", href: "/productos/categorias", icon: RectangleStackIcon, iconActive: RectangleStackIconSolid },
            { label: "Tallas", href: "/productos/tallas", icon: TagIcon, iconActive: TagIconSolid },
            { label: "Colores", href: "/productos/colores", icon: SwatchIcon, iconActive: SwatchIconSolid },
        ],
    },
    {
        subtitle: "Stock",
        items: [
            { label: "Movimientos", href: "/stock/movimientos", icon: ArchiveBoxIcon, iconActive: ArchiveBoxIconSolid },
            { label: "Traspasos", href: "/stock/traspasos", icon: ArrowsRightLeftIcon, iconActive: ArrowsRightLeftIconSolid },
        ],
    },
    {
        subtitle: "Reportes",
        items: [
            {
                label: "Ventas",
                href: "/reportes/ventas",
                icon: ChartBarIcon,
                iconActive: ChartBarIconSolid,
            },
            {
                label: "Productos",
                href: "/reportes/productos",
                icon: DocumentChartBarIcon,
                iconActive: DocumentChartBarIconSolid,
            },
            {
                label: "Clientes",
                href: "/reportes/clientes",
                icon: ChartPieIcon,
                iconActive: ChartPieIconSolid,
            },
            {
                label: "Usuarios",
                href: "/reportes/usuarios",
                icon: PresentationChartLineIcon,
                iconActive: PresentationChartLineIconSolid,
            },
        ],
    },
    {
        subtitle: "Asistencias",
        items: [
            { label: "Resumen", href: "/asistencias/resumen", icon: ChartBarIcon, iconActive: ChartBarIconSolid },
            { label: "Analisis", href: "/asistencias/analisis", icon: ChartPieIcon, iconActive: ChartPieIconSolid },
            { label: "Marcaciones", href: "/asistencias/marcaciones", icon: FingerPrintIcon, iconActive: FingerPrintIconSolid },
            { label: "Trabajadores", href: "/asistencias/trabajadores", icon: UsersIcon, iconActive: UsersIconSolid },
            { label: "Dispositivos", href: "/asistencias/dispositivos", icon: ComputerDesktopIcon, iconActive: ComputerDesktopIconSolid },
            { label: "Turnos", href: "/turnos", icon: CalendarDaysIcon, iconActive: CalendarDaysIconSolid },
        ],
    },
    {
        subtitle: "Administracion",
        items: [
            { label: "Sucursales", href: "/sucursales", icon: BuildingOffice2Icon, iconActive: BuildingOffice2IconSolid },
            { label: "Usuarios", href: "/usuarios", icon: WrenchScrewdriverIcon, iconActive: WrenchScrewdriverIconSolid },
        ],
    },
    {
        subtitle: "Configuracion",
        items: [
            { label: "Empresa", href: "/configuracion/empresa", icon: Cog6ToothIcon, iconActive: Cog6ToothIconSolid },
            { label: "Mi cuenta", href: "/configuracion/cuenta", icon: UserCircleIcon, iconActive: UserCircleIconSolid },
            { label: "Metodos de pago", href: "/configuracion/metodos-pago", icon: CreditCardIcon, iconActive: CreditCardIconSolid },
            { label: "Ecommerce", href: "/configuracion/ecommerce", icon: GlobeAltIcon, iconActive: GlobeAltIconSolid, badge: "Nuevo" },
        ],
    },
]

const SIDEBAR_STORAGE_KEY = "textil-pos.sidebar.preferences.v1"

const getDefaultSectionState = () =>
    navSections.reduce<Record<string, boolean>>((state, section) => {
        state[section.subtitle] = true
        return state
    }, {})

const getStoredExpandedSections = () => {
    if (typeof window === "undefined") {
        return getDefaultSectionState()
    }
    try {
        const rawPrefs = window.localStorage.getItem(SIDEBAR_STORAGE_KEY)
        if (!rawPrefs) {
            return getDefaultSectionState()
        }
        const parsedPrefs = JSON.parse(rawPrefs) as { expandedSections?: Record<string, boolean> }
        if (parsedPrefs.expandedSections && typeof parsedPrefs.expandedSections === "object") {
            return { ...getDefaultSectionState(), ...parsedPrefs.expandedSections }
        }
    } catch {
        // Ignore malformed user preferences.
    }
    return getDefaultSectionState()
}

export function Sidebar({ isOpen, collapsed, onClose, onToggleCollapse }: SidebarProps) {
    const pathname = usePathname()
    const router = useRouter()
    const { user } = useAuth()
    const { company } = useCompany()
    const [searchTerm, setSearchTerm] = useState("")
    const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(getStoredExpandedSections)
    useEffect(() => {
        try {
            window.localStorage.setItem(
                SIDEBAR_STORAGE_KEY,
                JSON.stringify({ expandedSections }),
            )
        } catch {
            // Ignore write issues (private mode, storage restrictions).
        }
    }, [expandedSections])

    const effectiveSearchTerm = collapsed ? "" : searchTerm
    const normalizedQuery = effectiveSearchTerm.trim().toLowerCase()

    const matchQuery = (item: SidebarItem) =>
        normalizedQuery.length === 0 ||
        item.label.toLowerCase().includes(normalizedQuery) ||
        item.href.toLowerCase().includes(normalizedQuery)

    const filteredSections = navSections
        .map((section) => ({
            ...section,
            items: section.items.filter((item) =>
                matchQuery(item) && hasAccess(user?.rol, item.href, user?.puedeAceptarPedidos)
            ),
        }))
        .filter((section) => section.items.length > 0)

    const showNoResults = normalizedQuery.length > 0 && filteredSections.length === 0

    const handleNav = (item: SidebarItem) => {
        if (item.disabled) {
            return
        }

        const { href } = item
        router.push(href)
        onClose()
    }

    const toggleSection = (subtitle: string) => {
        setExpandedSections((current) => ({ ...current, [subtitle]: !current[subtitle] }))
    }

    const matchesPath = (href: string) =>
        pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`))

    const activeHref =
        navSections
            .flatMap((section) => section.items)
            .filter((item) => matchesPath(item.href))
            .sort((current, next) => next.href.length - current.href.length)[0]?.href ?? null

    const isActive = (href: string) => activeHref === href

    const itemClass = (active: boolean, disabled = false) =>
        [
            "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
            collapsed ? "justify-center" : "",
            disabled
                ? "cursor-not-allowed text-stone-400 opacity-70 dark:text-stone-500"
                : "",
            active
                ? "bg-stone-700 text-white shadow-[0_8px_22px_rgba(60,60,59,0.25)] dark:shadow-[0_8px_22px_rgba(0,0,0,0.35)]"
                : disabled
                    ? ""
                    : "text-stone-600 hover:bg-black/[0.06] hover:text-[#171717] dark:text-stone-300 dark:hover:bg-white/[0.08] dark:hover:text-white",
        ].join(" ")

    const renderNavItem = (item: SidebarItem) => {
        const active = isActive(item.href)
        const Icon = active ? item.iconActive : item.icon

        return (
            <div key={item.href} className="relative">
                <button
                    onClick={() => handleNav(item)}
                    className={itemClass(active, item.disabled)}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    disabled={item.disabled}
                >
                    <span
                        className={`absolute left-1 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full transition-all duration-200 ${
                            active ? "bg-[#171717] opacity-100 dark:bg-[#eee9e2]" : "bg-stone-400 opacity-0 group-hover:opacity-70 dark:bg-stone-500"
                        }`}
                    />
                    <Icon className={`h-5 w-5 shrink-0 ${active ? "text-[#eee9e2]" : ""}`} />
                    {!collapsed && (
                        <>
                            <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                            {item.badge && (
                                <span
                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ${
                                        active
                                            ? "bg-emerald-100 text-emerald-700 ring-emerald-300"
                                            : "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-400/25"
                                    }`}
                                >
                                    {item.badge}
                                </span>
                            )}
                        </>
                    )}
                </button>
            </div>
        )
    }

    return (
        <>
            {isOpen && (
                <div
                    className="fixed inset-0 z-40 bg-stone-900/45 lg:hidden"
                    onClick={onClose}
                />
            )}

            <aside
                className={`
          fixed top-0 left-0 z-50 h-screen overflow-visible flex flex-col border-r rounded-r-2xl
          border-[#e8e1dc] bg-[#eee9e2] text-[#3c3c3b] dark:border-white/10 dark:bg-black dark:text-stone-100
          shadow-[0_12px_30px_rgba(60,60,59,0.12)] dark:shadow-[0_12px_30px_rgba(0,0,0,0.3)] transition-all duration-300 ease-in-out
          ${collapsed ? "lg:w-[88px]" : "lg:w-[260px]"}
          ${isOpen ? "w-[260px] translate-x-0" : "w-[260px] -translate-x-full lg:translate-x-0"}
        `}
            >
                <div
                    className={`flex h-16 shrink-0 items-center border-b border-[#e8e1dc] dark:border-stone-700/50 ${collapsed ? "justify-center px-0" : "justify-between px-4"}`}
                >
                    <div className={`flex items-center ${collapsed ? "justify-center" : "min-w-0 gap-3"}`}>
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#171717] shadow-lg dark:text-white">
                            {company?.logoUrl ? (
                                <Image
                                    src={company.logoUrl}
                                    alt="Logo empresa"
                                    width={32}
                                    height={32}
                                    className="h-8 w-8 rounded-xl object-contain"
                                    unoptimized
                                />
                            ) : (
                                <HomeModernIcon className="h-5 w-5" />
                            )}
                        </div>
                        {!collapsed && (
                            <div className="min-w-0">
                                <KimentsLogo size="sm" className="!text-[#171717] dark:!text-white" />
                            </div>
                        )}
                    </div>

                    <div className={`flex items-center gap-1 ${collapsed ? "lg:hidden" : ""}`}>
                        <button
                            onClick={onToggleCollapse}
                            className="hidden h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-black/[0.06] hover:text-[#171717] dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-white lg:flex"
                            title={collapsed ? "Expandir sidebar" : "Colapsar sidebar"}
                            aria-label={collapsed ? "Expandir sidebar" : "Colapsar sidebar"}
                        >
                            <ChevronLeftIcon className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`} />
                        </button>
                        <button
                            onClick={onClose}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-black/[0.06] hover:text-[#171717] dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-white lg:hidden"
                            aria-label="Cerrar menu"
                        >
                            <XMarkIcon className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {collapsed && (
                    <button
                        onClick={onToggleCollapse}
                        className="absolute -right-4 top-5 hidden h-8 w-8 items-center justify-center rounded-full border border-[#d6cdc3] bg-white text-[#3c3c3b] shadow-[0_6px_18px_rgba(60,60,59,0.18)] transition-colors hover:text-[#171717] dark:border-white/15 dark:bg-black dark:text-stone-300 dark:shadow-[0_6px_18px_rgba(0,0,0,0.35)] dark:hover:text-white lg:flex"
                        title="Expandir sidebar"
                        aria-label="Expandir sidebar"
                    >
                        <ChevronLeftIcon className="h-4 w-4 rotate-180" />
                    </button>
                )}

                <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4">
                    {!collapsed && (
                        <div className="mb-4 px-1">
                            <label htmlFor="sidebar-search" className="sr-only">
                                Buscar modulo
                            </label>
                            <div className="relative">
                                <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7f72] dark:text-stone-500" />
                                <input
                                    id="sidebar-search"
                                    type="text"
                                    value={searchTerm}
                                    onChange={(event) => setSearchTerm(event.target.value)}
                                    placeholder="Buscar modulo..."
                                    className="w-full rounded-xl border border-[#d6cdc3] bg-white/70 py-2 pl-9 pr-3 text-sm text-[#171717] placeholder:text-[#8a7f72] outline-none transition-colors focus:border-[#a89a8c] dark:border-stone-700/70 dark:bg-stone-800/70 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-stone-500"
                                />
                            </div>
                        </div>
                    )}

                    <div className="space-y-4">
                        {filteredSections.map((section, sectionIndex) => {
                            const sectionIsOpen =
                                collapsed || normalizedQuery.length > 0 || expandedSections[section.subtitle] !== false

                            return (
                                <section key={section.subtitle} className="space-y-1.5">
                                    {!collapsed && (
                                        <button
                                            type="button"
                                            onClick={() => toggleSection(section.subtitle)}
                                            className="flex w-full items-center justify-between px-2 text-left text-[11px] font-medium uppercase tracking-[0.14em] text-[#6b6560] transition-colors hover:text-[#171717] dark:text-stone-500 dark:hover:text-stone-300"
                                        >
                                            <span>{section.subtitle}</span>
                                            <ChevronDownIcon
                                                className={`h-3.5 w-3.5 transition-transform duration-200 ${sectionIsOpen ? "rotate-0" : "-rotate-90"}`}
                                            />
                                        </button>
                                    )}

                                    {sectionIsOpen && (
                                        <div className="space-y-1">
                                            {section.items.map((item) => renderNavItem(item))}
                                        </div>
                                    )}

                                    {sectionIndex < filteredSections.length - 1 && (
                                        <div className="px-2 pt-2">
                                            <div className="border-t border-[#e8e1dc] dark:border-stone-700/50" />
                                        </div>
                                    )}
                                </section>
                            )
                        })}

                        {showNoResults && !collapsed && (
                            <div className="rounded-xl border border-[#e8e1dc] bg-white/60 px-3 py-3 text-xs text-[#6b6560] dark:border-stone-700/70 dark:bg-stone-800/60 dark:text-stone-400">
                                No se encontraron modulos para &quot;{effectiveSearchTerm}&quot;.
                            </div>
                        )}
                    </div>
                </nav>
            </aside>
        </>
    )
}
