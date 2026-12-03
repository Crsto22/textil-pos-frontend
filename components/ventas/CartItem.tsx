"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { CheckIcon, MinusIcon, PhotoIcon, PlusIcon, TrashIcon, XMarkIcon } from "@/components/icons/heroicons"

import { formatMonedaPen } from "@/components/productos/productos.utils"
import { PriceSelectorDropdown } from "@/components/ventas/PriceSelectorDropdown"
import type {
    VentaLineaPrecioOption,
    VentaLineaPrecioTipo,
} from "@/lib/types/venta-price"

function getPriceTypeMeta(priceType: VentaLineaPrecioTipo | null) {
    if (priceType === "oferta") {
        return {
            label: "Precio oferta",
            className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
        }
    }

    if (priceType === "mayor") {
        return {
            label: "Precio mayor",
            className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
        }
    }

    if (priceType === "normal") {
        return {
            label: "Precio normal",
            className: "bg-brand-surface text-brand-ink dark:bg-brand-surface/30 dark:text-brand-ink",
        }
    }

    if (priceType === "editado") {
        return {
            label: "Precio editado",
            className: "bg-brand-surface text-brand-ink dark:bg-brand-surface/30 dark:text-brand-ink",
        }
    }

    return null
}

export interface CartItemData {
    id: number
    varianteId?: number
    nombre: string
    precio: number
    precioSeleccionado?: VentaLineaPrecioTipo
    preciosDisponibles?: VentaLineaPrecioOption[]
    cantidad: number
    stockDisponible?: number | null
    talla: string
    color: string
    imageUrl?: string | null
}

interface CartItemProps {
    item: CartItemData
    onIncrease: (id: number) => void
    onDecrease: (id: number) => void
    onRemove: (id: number) => void
    onSelectPrice?: (item: CartItemData, priceType: VentaLineaPrecioTipo) => void
    onEditPrice?: (item: CartItemData, newPrice: number) => void
    showPriceTypeBadge?: boolean
}

export default function CartItem({
    item,
    onIncrease,
    onDecrease,
    onRemove,
    onSelectPrice,
    onEditPrice,
    showPriceTypeBadge = false,
}: CartItemProps) {
    const priceOptions = item.preciosDisponibles ?? []
    const canSelectPrice = Boolean(onSelectPrice) || Boolean(onEditPrice)
    const stockLimit =
        typeof item.stockDisponible === "number" && Number.isFinite(item.stockDisponible)
            ? Math.max(0, Math.trunc(item.stockDisponible))
            : null
    const canIncrease = stockLimit === null ? true : item.cantidad < stockLimit
    const priceTypeMeta = getPriceTypeMeta(
        item.precioSeleccionado ?? priceOptions[0]?.type ?? null
    )

    const [isEditingPrice, setIsEditingPrice] = useState(false)
    const [priceInput, setPriceInput] = useState("")
    const inputRef = useRef<HTMLInputElement>(null)

    const startEditingPrice = () => {
        setPriceInput(item.precio.toFixed(2))
        setIsEditingPrice(true)
        setTimeout(() => inputRef.current?.select(), 0)
    }

    const cancelEditingPrice = () => {
        setIsEditingPrice(false)
        setPriceInput("")
    }

    const confirmEditingPrice = () => {
        const parsed = parseFloat(priceInput.replace(",", "."))
        if (!Number.isFinite(parsed) || parsed < 0) {
            cancelEditingPrice()
            return
        }
        onEditPrice?.(item, Math.round(parsed * 100) / 100)
        setIsEditingPrice(false)
        setPriceInput("")
    }

    const handlePriceKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") confirmEditingPrice()
        if (e.key === "Escape") cancelEditingPrice()
    }

    return (
        <div className="flex items-start gap-3 py-3.5 border-b border-stone-100 dark:border-stone-700/50 last:border-0">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-50 dark:border-stone-700 dark:bg-stone-900/40">
                {item.imageUrl ? (
                    <Image
                        src={item.imageUrl}
                        alt={item.nombre}
                        fill
                        unoptimized
                        sizes="48px"
                        className="object-cover"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center text-stone-400 dark:text-stone-500">
                        <PhotoIcon className="h-5 w-5" />
                    </div>
                )}
            </div>

            {/* Blue accent bar */}
            <div className="mt-1 h-10 w-1 shrink-0 rounded-full bg-gradient-to-b from-brand to-brand-hover opacity-40" />

            {/* Product info */}
            <div className="flex-1 min-w-0 space-y-1">
                <p className="text-sm font-semibold text-stone-800 dark:text-stone-100 leading-tight truncate">
                    {item.nombre}
                </p>
                <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold bg-stone-100 dark:bg-stone-700 text-stone-500 dark:text-stone-400 px-1.5 py-0.5 rounded-md uppercase tracking-wide">
                        {item.talla}
                    </span>
                    <span className="text-[10px] font-bold bg-stone-100 dark:bg-stone-700 text-stone-500 dark:text-stone-400 px-1.5 py-0.5 rounded-md">
                        {item.color}
                    </span>
                </div>

                {/* Precio */}
                <div className="pt-0.5">
                    {isEditingPrice ? (
                        <div className="flex items-center gap-1">
                            <span className="text-xs text-stone-400">S/</span>
                            <input
                                ref={inputRef}
                                type="number"
                                min="0"
                                step="0.01"
                                value={priceInput}
                                onChange={(e) => setPriceInput(e.target.value)}
                                onKeyDown={handlePriceKeyDown}
                                onBlur={confirmEditingPrice}
                                className="w-20 rounded-md border border-brand-accent bg-white px-1.5 py-0.5 text-sm font-bold tabular-nums text-stone-800 focus:outline-none focus:ring-1 focus:ring-brand-accent dark:border-brand-accent dark:bg-stone-800 dark:text-stone-100"
                            />
                            <button
                                type="button"
                                onMouseDown={(e) => { e.preventDefault(); confirmEditingPrice() }}
                                className="flex items-center justify-center rounded-md p-0.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
                            >
                                <CheckIcon className="h-3.5 w-3.5" />
                            </button>
                            <button
                                type="button"
                                onMouseDown={(e) => { e.preventDefault(); cancelEditingPrice() }}
                                className="flex items-center justify-center rounded-md p-0.5 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-700"
                            >
                                <XMarkIcon className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-stone-700 dark:text-stone-200 tabular-nums">
                                {formatMonedaPen(item.precio)}
                            </p>
                            {canSelectPrice ? (
                                <PriceSelectorDropdown
                                    options={priceOptions}
                                    selectedType={item.precioSeleccionado}
                                    onSelect={(priceType) => onSelectPrice?.(item, priceType)}
                                    onEditPrice={onEditPrice ? startEditingPrice : undefined}
                                    triggerLabel={`Cambiar precio para ${item.nombre}`}
                                />
                            ) : null}
                        </div>
                    )}
                    {showPriceTypeBadge && priceTypeMeta && !isEditingPrice ? (
                        <span
                            className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${priceTypeMeta.className}`}
                        >
                            {priceTypeMeta.label}
                        </span>
                    ) : null}
                </div>
            </div>

            {/* Qty + remove */}
            <div className="flex flex-col items-end gap-2 shrink-0">
                <div className="flex items-center gap-1 bg-stone-100 dark:bg-stone-700/60 rounded-lg p-0.5">
                    <button onClick={() => onDecrease(item.id)}
                        className="h-6 w-6 rounded-md flex items-center justify-center text-stone-500 dark:text-stone-400 hover:bg-white dark:hover:bg-stone-600 hover:text-stone-800 transition-colors">
                        <MinusIcon className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold text-stone-800 dark:text-stone-100 tabular-nums">
                        {item.cantidad}
                    </span>
                    <button
                        onClick={() => onIncrease(item.id)}
                        disabled={!canIncrease}
                        className={`h-6 w-6 rounded-md flex items-center justify-center transition-colors ${canIncrease
                                ? "text-stone-500 dark:text-stone-400 hover:bg-white dark:hover:bg-stone-600 hover:text-stone-800"
                                : "cursor-not-allowed text-stone-300 dark:text-stone-600"
                            }`}
                    >
                        <PlusIcon className="h-3 w-3" />
                    </button>
                </div>
                <button onClick={() => onRemove(item.id)}
                    className="flex items-center gap-0.5 text-[10px] font-extrabold text-stone-400 hover:text-red-500 dark:hover:text-red-400 red-400 transition-colors">
                    <TrashIcon className="h-3 w-3" />
                    <span>Quitar</span>
                </button>
            </div>
        </div>
    )
}
