"use client"

import Image from "next/image"
import {
  ArrowsRightLeftIcon,
  BanknotesIcon,
  CreditCardIcon,
  DevicePhoneMobileIcon,
} from "@/components/icons/heroicons"
import type { ReactNode } from "react"

import { buttonVariants } from "@/components/ui/button"
import type { MetodoPagoActivo } from "@/lib/types/metodo-pago"

export type PaymentKey = string

export const PAYMENT_BACKEND_MAP: Record<string, string> = {
  EFECTIVO: "EFECTIVO",
  YAPE: "YAPE",
  PLIN: "PLIN",
  TRANSFERENCIA: "TRANSFERENCIA",
  TARJETA: "TARJETA",
  efectivo: "EFECTIVO",
  yape: "YAPE",
  plin: "PLIN",
  transferencia: "TRANSFERENCIA",
  tarjeta: "TARJETA",
}

type PaymentMethodVariant = "grid" | "drawer"

interface MethodStyle {
  label: string
  description: string
  color: string
  activeRing: string
  activeBg: string
  icon: ReactNode
  iconWrap: string
  logoSrc?: string
  logoAlt?: string
}

const METHOD_STYLES: Record<string, MethodStyle> = {
  EFECTIVO: {
    label: "Efectivo",
    description: "Pago en caja",
    color: "text-emerald-600 dark:text-emerald-400",
    activeRing: "ring-2 ring-emerald-500",
    activeBg: "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-600",
    iconWrap:
      "border-transparent bg-transparent text-emerald-600 dark:text-emerald-300",
    icon: <BanknotesIcon className="h-5 w-5" />,
    logoSrc: "/img/efectivo.png",
    logoAlt: "Efectivo",
  },
  YAPE: {
    label: "Yape",
    description: "Pago con QR o numero",
    color: "text-brand-ink dark:text-brand-ink",
    activeRing: "ring-2 ring-brand-accent",
    activeBg: "bg-brand-surface dark:bg-brand-surface/20 border-brand-line dark:border-brand-accent",
    iconWrap: "border-transparent bg-transparent text-brand-ink dark:text-brand-ink",
    icon: <DevicePhoneMobileIcon className="h-5 w-5" />,
    logoSrc: "/img/yape-app-seeklogo.png",
    logoAlt: "Logo de Yape",
  },
  PLIN: {
    label: "Plin",
    description: "Transferencia rapida",
    color: "text-brand-ink dark:text-brand-ink",
    activeRing: "ring-2 ring-brand-accent",
    activeBg: "bg-brand-surface dark:bg-brand-surface/20 border-brand-line dark:border-brand-accent",
    iconWrap: "border-transparent bg-transparent text-brand-ink dark:text-brand-ink",
    icon: <DevicePhoneMobileIcon className="h-5 w-5" />,
    logoSrc: "/img/plin-seeklogo.png",
    logoAlt: "Logo de Plin",
  },
  TRANSFERENCIA: {
    label: "Transferencia",
    description: "Bancos nacionales",
    color: "text-stone-600 dark:text-stone-300",
    activeRing: "ring-2 ring-brand-accent",
    activeBg: "bg-brand-surface dark:bg-brand-surface/20 border-brand-line dark:border-brand-accent/70",
    iconWrap:
      "border-stone-200 bg-stone-100 text-stone-600 dark:border-stone-600 dark:bg-stone-700/70 dark:text-stone-200",
    icon: <ArrowsRightLeftIcon className="h-5 w-5" />,
  },
  TARJETA: {
    label: "Tarjeta",
    description: "Debito o credito",
    color: "text-amber-600 dark:text-amber-400",
    activeRing: "ring-2 ring-amber-500",
    activeBg: "bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-600",
    iconWrap:
      "border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
    icon: <CreditCardIcon className="h-5 w-5" />,
  },
}

const DEFAULT_STYLE: MethodStyle = {
  label: "Otro",
  description: "Metodo de pago disponible",
  color: "text-stone-600 dark:text-stone-400",
  activeRing: "ring-2 ring-stone-500",
  activeBg: "bg-stone-50 dark:bg-stone-900/20 border-stone-300 dark:border-stone-600",
  iconWrap:
    "border-stone-200 bg-stone-50 text-stone-600 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-300",
  icon: <CreditCardIcon className="h-5 w-5" />,
}

interface PaymentMethodProps {
  selected: PaymentKey | null
  onSelect: (key: PaymentKey) => void
  methods?: MetodoPagoActivo[]
  variant?: PaymentMethodVariant
}

function resolveMethodStyle(methodName: string) {
  const methodKey = PAYMENT_BACKEND_MAP[methodName] ?? methodName.trim().toUpperCase()
  return METHOD_STYLES[methodKey] ?? METHOD_STYLES[methodName] ?? { ...DEFAULT_STYLE, label: methodName }
}

export default function PaymentMethod({
  selected,
  onSelect,
  methods,
  variant = "grid",
}: PaymentMethodProps) {
  if (!methods) {
    return variant === "drawer" ? (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((index) => (
          <div
            key={index}
            className="min-h-[88px] rounded-[24px] border border-stone-200 bg-stone-50 animate-pulse dark:border-stone-700 dark:bg-stone-800/70"
          />
        ))}
      </div>
    ) : (
      <div className="grid grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((index) => (
          <div
            key={index}
            className="h-16 rounded-xl border border-stone-200 bg-stone-50 animate-pulse dark:border-stone-700 dark:bg-stone-800"
          />
        ))}
      </div>
    )
  }

  if (methods.length === 0) {
    return (
      <p className="py-3 text-center text-xs text-stone-400">
        Sin metodos de pago activos
      </p>
    )
  }

  if (variant === "drawer") {
    return (
      <div className="grid grid-cols-3 gap-2">
        {methods.map((method) => {
          const style = resolveMethodStyle(method.nombre)
          const isActive = selected === method.nombre

          return (
            <div
              key={method.idMetodoPago}
              onClick={() => onSelect(method.nombre)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  onSelect(method.nombre)
                }
              }}
              role="button"
              tabIndex={0}
              aria-pressed={isActive}
              className={[
                buttonVariants({ variant: "outline", size: "lg" }),
                "relative h-full min-h-[116px] w-full flex-col justify-start gap-2 rounded-2xl px-2.5 py-3 text-center shadow-none",
                isActive
                  ? "border-brand-line bg-brand-surface hover:bg-brand-surface dark:border-brand-accent/40 dark:bg-brand/10 dark:hover:bg-brand/10"
                  : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900/60 dark:hover:border-stone-600 dark:hover:bg-stone-800/80",
              ].join(" ")}
            >
              <span
                className={[
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
                  style.logoSrc ? "" : "border",
                  style.iconWrap,
                ].join(" ")}
              >
                {style.logoSrc ? (
                  <Image
                    src={style.logoSrc}
                    alt={style.logoAlt ?? `Logo ${style.label}`}
                    width={24}
                    height={24}
                    className="h-6 w-6 object-contain"
                  />
                ) : (
                  style.icon
                )}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-stone-800 dark:text-stone-100">
                  {style.label}
                </span>
                <span className="mt-0.5 block line-clamp-2 whitespace-normal text-[11px] leading-tight text-stone-500 dark:text-stone-400">
                  {style.description}
                </span>
              </span>

              <span
                className={[
                  "absolute right-2 top-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all",
                  isActive
                    ? "border-brand-accent bg-white dark:border-brand-accent dark:bg-stone-950"
                    : "border-stone-300 bg-white dark:border-stone-600 dark:bg-transparent",
                ].join(" ")}
              >
                <span
                  className={[
                    "h-2 w-2 rounded-full transition-all",
                    isActive ? "bg-brand dark:bg-brand" : "bg-transparent",
                  ].join(" ")}
                />
              </span>
            </div>
          )
        })}
      </div>
    )
  }

  const cols = methods.length <= 3 ? "grid-cols-3" : "grid-cols-4"

  return (
    <div className={`grid ${cols} gap-2`}>
      {methods.map((method) => {
        const style = resolveMethodStyle(method.nombre)
        const isActive = selected === method.nombre

        return (
          <button
            key={method.idMetodoPago}
            type="button"
            onClick={() => onSelect(method.nombre)}
            className={[
              "flex flex-col items-center justify-center gap-1.5 rounded-xl border py-3 text-xs font-semibold transition-all duration-150",
              isActive
                ? `${style.activeBg} ${style.activeRing} ${style.color}`
                : "border-stone-200 bg-white text-stone-500 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400 dark:hover:bg-stone-700",
            ].join(" ")}
          >
            <span
              className={[
                "flex h-5 w-5 items-center justify-center",
                isActive ? style.color : "text-stone-400 dark:text-stone-500",
              ].join(" ")}
            >
              {style.logoSrc ? (
                <Image
                  src={style.logoSrc}
                  alt={style.logoAlt ?? `Logo ${style.label}`}
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain"
                />
              ) : (
                style.icon
              )}
            </span>
            {style.label}
          </button>
        )
      })}
    </div>
  )
}
