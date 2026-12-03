import "server-only"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

// Hosts que sirven los assets desde la API de negocio (antes del storage público).
const BACKEND_ASSET_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "api.kiments.tech",
])

function getBackendPublicBaseUrl(): string | null {
  const candidate =
    process.env.BACKEND_PUBLIC_URL?.trim() ||
    process.env.NEXT_PUBLIC_BACKEND_URL?.trim() ||
    process.env.BACKEND_URL?.trim() ||
    ""

  return candidate.length > 0 ? candidate.replace(/\/$/, "") : null
}

function stripStoragePrefix(pathname: string) {
  return pathname.replace(/^\/storage(?=\/|$)/, "")
}

/**
 * Convierte rutas de assets (p. ej. /storage/usuarios/...) a la URL pública
 * del storage (NEXT_PUBLIC_BACKEND_URL), igual que hace resolveBackendUrl
 * en el cliente para las imágenes de productos.
 */
export function resolvePublicAssetUrl(value: unknown): string | null {
  if (typeof value !== "string") return null

  const normalizedValue = value.trim()
  if (!normalizedValue) return null

  if (/^(blob:|data:)/i.test(normalizedValue)) {
    return normalizedValue
  }

  const backendPublicBaseUrl = getBackendPublicBaseUrl()

  if (/^https?:\/\//i.test(normalizedValue)) {
    if (!backendPublicBaseUrl) return normalizedValue

    try {
      const parsed = new URL(normalizedValue)
      const publicBase = new URL(backendPublicBaseUrl)
      const isPublicStorageUrl =
        parsed.protocol === publicBase.protocol && parsed.host === publicBase.host
      const isBackendAssetUrl = BACKEND_ASSET_HOSTS.has(parsed.hostname)

      if (!isPublicStorageUrl && !isBackendAssetUrl) {
        return normalizedValue
      }

      const pathname = stripStoragePrefix(parsed.pathname)
      return new URL(`${pathname}${parsed.search}`, publicBase).toString()
    } catch {
      return normalizedValue
    }
  }

  if (!backendPublicBaseUrl) {
    return normalizedValue
  }

  try {
    const relativePath = stripStoragePrefix(
      normalizedValue.startsWith("/")
        ? normalizedValue
        : `/${normalizedValue}`
    )

    return new URL(relativePath, backendPublicBaseUrl).toString()
  } catch {
    return normalizedValue
  }
}

export function normalizeAssetUrlField<T>(
  payload: T,
  fieldName: string
): T {
  if (Array.isArray(payload)) {
    return payload.map((item) =>
      normalizeAssetUrlField(item, fieldName)
    ) as T
  }

  if (!isRecord(payload) || !(fieldName in payload)) {
    return payload
  }

  return {
    ...payload,
    [fieldName]: resolvePublicAssetUrl(payload[fieldName]),
  } as T
}

export function normalizeAssetUrlFieldsDeep<T>(
  payload: T,
  fieldNames: string[]
): T {
  if (Array.isArray(payload)) {
    return payload.map((item) =>
      normalizeAssetUrlFieldsDeep(item, fieldNames)
    ) as T
  }

  if (!isRecord(payload)) {
    return payload
  }

  const normalizedEntries = Object.entries(payload).map(([key, value]) => {
    if (fieldNames.includes(key)) {
      return [key, resolvePublicAssetUrl(value)]
    }

    return [key, normalizeAssetUrlFieldsDeep(value, fieldNames)]
  })

  return Object.fromEntries(normalizedEntries) as T
}
