import Link from "next/link"

interface GuiaCatalogoDeprecatedPageProps {
  title: string
}

export function GuiaCatalogoDeprecatedPage({
  title,
}: GuiaCatalogoDeprecatedPageProps) {
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border bg-card p-6 shadow-sm">
        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Guia de remision
            </p>
            <h1 className="text-lg font-semibold">{title}</h1>
          </div>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Este catalogo ya no forma parte del flujo actual. Ahora los datos de
            conductores, transportistas y vehiculos se envian dentro del payload de
            la guia de remision remitente.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/ventas/guia-remision/nueva"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand"
            >
              Ir a nueva guia
            </Link>
            <Link
              href="/ventas/guia-remision"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-stone-300 px-4 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
            >
              Volver al listado
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
