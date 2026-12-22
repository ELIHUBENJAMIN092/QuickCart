import Link from "next/link";
import { Download } from "lucide-react";
import Container from "@/components/ui/Container";
import CatalogBook from "@/components/CatalogBook";
import { buildCatalogPages, loadCatalogData } from "@/lib/catalog";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = buildPageMetadata({
  title: "Catálogo 2026 de productos por categoría",
  description:
    "Catálogo COMPEL 2026 con todos los productos de código de barras, RFID, identificación PVC, cómputo móvil e identificación de pacientes, organizados por categoría. Visualízalo en línea o descárgalo en PDF.",
  path: "/catalogo",
});

export default async function CatalogoPage() {
  const catalog = await loadCatalogData();
  const pages = buildCatalogPages(catalog);
  const generatedAt = new Date(catalog.generatedAt).toLocaleDateString("es-EC", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <main className="bg-brand-sand/40">
      <Container className="py-10 md:py-14">
        <div className="mb-8 flex flex-col gap-6 border-b border-brand-line pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-3 text-xs text-brand-muted">
              <Link href="/" className="hover:text-brand-accent">Inicio</Link> <span className="px-1">/</span> Catálogo 2026
            </p>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-accent">COMPEL · Catálogo 2026</p>
            <h1 className="font-display text-4xl leading-[0.96] text-brand-ink md:text-6xl">Catálogo de productos.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-brand-muted">
              {catalog.total} productos en {catalog.categories.length} categorías, con imagen, características y código QR
              hacia la ficha de cada producto. Hojéalo aquí o descárgalo en PDF para compartirlo.
            </p>
            <p className="mt-2 text-xs text-brand-muted">Actualizado el {generatedAt} · {pages.length} páginas</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/api/catalog/pdf"
              download="Catalogo-COMPEL-2026.pdf"
              className="inline-flex items-center gap-2 bg-brand-accent px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-brand-ink"
            >
              <Download size={16} /> Descargar catálogo PDF
            </a>
            <Link
              href="/all-products"
              className="inline-flex items-center border border-brand-ink px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-brand-ink transition hover:bg-brand-ink hover:text-white"
            >
              Ver productos
            </Link>
          </div>
        </div>

        <CatalogBook catalog={catalog} pages={pages} />
      </Container>
    </main>
  );
}
