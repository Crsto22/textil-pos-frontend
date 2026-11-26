"use client"

import { useCallback, useSyncExternalStore } from "react"

import type { SalesSelectionMode } from "@/lib/catalog-view"

const STORAGE_KEY = "textil-pos:salesSelectionMode:v2"
const EVENT_NAME = "salesSelectionModeChanged"
const DEFAULT_MODE: SalesSelectionMode = "clasico"

function readMode(): SalesSelectionMode {
  if (typeof window === "undefined") return DEFAULT_MODE

  try {
    return window.localStorage.getItem(STORAGE_KEY) === "rapido"
      ? "rapido"
      : DEFAULT_MODE
  } catch {
    return DEFAULT_MODE
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback)
  window.addEventListener(EVENT_NAME, callback)

  return () => {
    window.removeEventListener("storage", callback)
    window.removeEventListener(EVENT_NAME, callback)
  }
}

export function useSalesSelectionMode() {
  const mode = useSyncExternalStore(subscribe, readMode, () => DEFAULT_MODE)

  const setMode = useCallback((nextMode: SalesSelectionMode) => {
    if (typeof window === "undefined") return

    try {
      window.localStorage.setItem(STORAGE_KEY, nextMode)
      window.dispatchEvent(new Event(EVENT_NAME))
    } catch {}
  }, [])

  return [mode, setMode] as const
}
