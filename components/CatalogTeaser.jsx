"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";

const TRAIL = [
  "radial-gradient(120% 140% at 8% 30%, rgba(141,198,63,0.55) 0%, transparent 45%)",
  "radial-gradient(90% 120% at 38% 82%, rgba(224,64,59,0.5) 0%, transparent 50%)",
  "radial-gradient(80% 90% at 62% 20%, rgba(165,223,82,0.35) 0%, transparent 55%)",
  "radial-gradient(70% 90% at 88% 72%, rgba(240,138,36,0.35) 0%, transparent 55%)",
].join(",");

/**
 * Vista previa del catálogo 2026 para la portada. Usa las imágenes de los
 * productos ya cargados en el contexto para armar el collage de la miniatura.
 */
export default function CatalogTeaser({ products = [] }) {
  const preview = useMemo(() => {
    const withImage = products.filter((product) => product.image?.[0]);
    const onePerCategory = [];
    const seen = new Set();
    for (const product of withImage) {
      const key = product.category || product._id;
      if (seen.has(key)) continue;
      seen.add(key);
      onePerCategory.push(product);
      if (onePerCategory.length === 4) break;
    }
    const picked = new Set(onePerCategory.map((product) => product._id));
    const rest = withImage.filter((product) => !picked.has(product._id));
    return [...onePerCategory, ...rest].slice(0, 4);
  }, [products]);

  const categoryCount = useMemo(
    () => new Set(products.map((product) => product.category).filter(Boolean)).size,
    [products]
  );

  const total = products.length;
  const summary = total
    ? `${total} productos${categoryCount ? ` en ${categoryCount} categorías` : ""}`
    : "Todo nuestro portafolio";

  return (
    <section aria-labelledby="catalog-teaser-title" className="mt-14 md:mt-20">
      <div className="relative overflow-hidden bg-brand-ink text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-70"
          style={{ backgroundImage: TRAIL, filter: "blur(1px)" }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-ink via-brand-ink/85 to-brand-ink/40" />

        <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-12 lg:p-12">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A5DF52]">Catálogo COMPEL 2026</p>
            <h3
              id="catalog-teaser-title"
              className="mt-3 font-display text-3xl leading-[0.98] sm:text-4xl lg:text-5xl"
            >
              Todo nuestro portafolio, en un solo folleto.
            </h3>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/70">
              {summary}, organizados por categoría con imagen, características y código QR hacia cada ficha. Hojéalo en
              línea o descárgalo en PDF para compartirlo con tu equipo.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/catalogo"
                className="inline-flex items-center gap-2 bg-[#A5DF52] px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-ink transition hover:bg-white"
              >
                Ver catálogo <ArrowRight size={15} />
              </Link>
              <a
                href="/api/catalog/pdf"
                download="Catalogo-COMPEL-2026.pdf"
                className="inline-flex items-center gap-2 border border-white/35 px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition hover:border-white hover:bg-white/10"
              >
                <Download size={15} /> Descargar PDF
              </a>
            </div>
            <Link
              href="/all-products"
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-white/70 transition hover:text-white"
            >
              Ver todos los productos <ArrowRight size={13} />
            </Link>
          </div>

          <Link
            href="/catalogo"
            aria-label="Abrir el catálogo 2026 en línea"
            className="group relative block aspect-[1414/1000] w-full overflow-hidden border border-white/15 bg-[#060709] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] transition hover:border-[#A5DF52]/60"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-80"
              style={{ backgroundImage: TRAIL, filter: "blur(1px)" }}
            />
            <div className="absolute inset-0 bg-gradient-to-br from-brand-ink/70 via-brand-ink/55 to-brand-ink/90" />

            <div className="relative flex h-full flex-col justify-between p-4 sm:p-5">
              <p className="font-display text-[11px] font-extrabold tracking-[0.14em] text-white sm:text-xs">COMPEL</p>
              <div>
                <p className="font-display text-base leading-[1.05] text-white sm:text-xl">
                  Catálogo de
                  <br />
                  productos
                </p>
                <p className="font-display text-2xl font-extrabold leading-none text-[#A5DF52] sm:text-4xl">2026</p>
              </div>
              <p className="text-[9px] uppercase tracking-[0.18em] text-white/55">Hojear en línea</p>
            </div>

            <div className="absolute right-3 top-1/2 grid w-[44%] -translate-y-1/2 grid-cols-2 gap-1.5 sm:right-4 sm:gap-2">
              {(preview.length ? preview : [0, 1, 2, 3]).map((product, index) => (
                <span
                  key={product._id ?? `placeholder-${index}`}
                  className="flex aspect-[4/3] items-center justify-center bg-white/95 p-1 transition group-hover:bg-white"
                >
                  {product.image?.[0] ? (
                    <img
                      src={product.image[0]}
                      alt=""
                      loading="lazy"
                      className="max-h-full w-auto max-w-full object-contain"
                    />
                  ) : (
                    <span className="h-1/2 w-1/2 rounded-sm bg-brand-line/50" aria-hidden="true" />
                  )}
                </span>
              ))}
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
