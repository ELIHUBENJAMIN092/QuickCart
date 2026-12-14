import { NextResponse } from "next/server";
import { loadCatalogData } from "@/lib/catalog";
import { buildCatalogPdf } from "@/lib/catalogPdf";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const CACHE_TTL_MS = 15 * 60 * 1000;

let cache = { at: 0, pdf: null };

export async function GET() {
  try {
    if (!cache.pdf || Date.now() - cache.at > CACHE_TTL_MS) {
      const catalog = await loadCatalogData();
      const pdf = await buildCatalogPdf(catalog);
      cache = { at: Date.now(), pdf };
    }

    const body = new Uint8Array(cache.pdf);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="Catalogo-COMPEL-2026.pdf"',
        "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
        "Content-Length": String(body.byteLength),
      },
    });
  } catch (error) {
    console.error("Error generando el catálogo PDF:", error);
    return NextResponse.json(
      { success: false, message: "No se pudo generar el catálogo." },
      { status: 500 }
    );
  }
}
