"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Grid2x2 } from "lucide-react";
import { catalogContact, formatCatalogDate } from "@/lib/catalog";

const CATEGORY_COLORS = ["#0060E6", "#8DC63F", "#E0403B", "#3A3A3A", "#F08A24"];

const contactLines = [catalogContact.address, catalogContact.phones, catalogContact.email, catalogContact.web];

function TrailArt({ className = "" }) {

  return (
    <div
      aria-hidden="true"
      className={`overflow-hidden bg-[#060709] ${className}`}
      style={{
        backgroundImage: [
          "radial-gradient(120% 140% at 8% 30%, rgba(141,198,63,0.55) 0%, transparent 45%)",
          "radial-gradient(90% 120% at 38% 82%, rgba(224,64,59,0.5) 0%, transparent 50%)",
          "radial-gradient(80% 90% at 62% 20%, rgba(165,223,82,0.35) 0%, transparent 55%)",
          "radial-gradient(70% 90% at 88% 72%, rgba(240,138,36,0.35) 0%, transparent 55%)",
        ].join(","),
        filter: "blur(1px)",
      }}
    />
  );
}

function PageFrame({ children, dark = false, className = "" }) {
  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden ${
        dark ? "bg-brand-ink text-white" : "bg-white text-brand-ink"
      } ${className}`}
    >
      {children}
    </div>
  );
}

function CoverPage({ catalog }) {
  const highlights = useMemo(() => {
    const onePerCategory = catalog.categories
      .map((group) => group.products.find((product) => product.image))
      .filter(Boolean);
    const rest = catalog.categories
      .flatMap((group) => group.products)
      .filter((product) => product.image && !onePerCategory.some((item) => item.id === product.id));
    return [...onePerCategory, ...rest].slice(0, 6);
  }, [catalog]);

  return (
    <PageFrame dark>
      <TrailArt className="absolute inset-0 h-full w-full opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-b from-brand-ink/70 via-brand-ink/50 to-brand-ink" />
      <div className="relative flex h-full flex-col justify-between gap-6 p-6 sm:p-10 lg:p-12">
        <div>
          <p className="font-display text-2xl font-extrabold tracking-[0.08em] sm:text-3xl">COMPEL</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.24em] text-brand-line sm:text-xs">Tecnología e identificación</p>
        </div>

        <div className="max-w-md">
          <h2 className="font-display text-3xl leading-[0.95] sm:text-5xl lg:text-6xl">
            Catálogo de
            <br /> productos
          </h2>
          <p className="mt-1 font-display text-4xl font-extrabold text-[#A5DF52] sm:text-6xl lg:text-7xl">2026</p>
          <p className="mt-4 max-w-sm text-xs leading-6 text-brand-line sm:text-sm">
            Código de barras · RFID · Identificación PVC · Cómputo móvil · Identificación de pacientes
          </p>
        </div>

        <div className="max-w-md border-t border-white/15 pt-3 text-[10px] leading-5 text-brand-line sm:text-xs">
          <p>{catalogContact.address}</p>
          <p>{catalogContact.phones}</p>
          <p className="font-semibold text-white">{catalogContact.email} · {catalogContact.web}</p>
          <p className="mt-1 text-[#A5DF52]">
            {catalog.total} productos · Actualizado el {formatCatalogDate(catalog.generatedAt)}
          </p>
        </div>
      </div>

      <div className="absolute right-0 top-0 hidden h-full w-[42%] grid-cols-2 content-center gap-2 p-6 lg:grid">
        {highlights.map((product) => (
          <div key={product.id} className="flex aspect-[4/3] items-center justify-center bg-white/95 p-2">
            <img src={product.image} alt="" loading="lazy" className="max-h-full w-auto object-contain" />
          </div>
        ))}
      </div>
    </PageFrame>
  );
}

function IndexPage({ catalog }) {
  return (
    <PageFrame>
      <header className="relative flex items-center justify-between bg-brand-ink px-4 py-2 text-white sm:px-6 sm:py-3">
        <TrailArt className="absolute inset-0 h-full w-full opacity-60" />
        <span className="relative z-10 inline-flex bg-brand-ink px-3 py-1.5 font-display text-lg font-bold sm:text-2xl">Contenido</span>
        <span className="relative z-10 text-[10px] text-brand-line sm:text-xs">{catalog.total} productos</span>
      </header>
      <div className="flex flex-1 flex-col overflow-y-auto px-5 py-4 sm:px-10 sm:py-8">
        <h2 className="font-display text-2xl sm:text-3xl">Resumen del portafolio 2026</h2>
        <p className="mt-1 text-xs text-brand-muted sm:text-sm">Productos organizados por categoría, con imagen y características principales.</p>
        <ul className="mt-4 flex-1 divide-y divide-brand-line sm:mt-6">
          {catalog.categories.map((group, index) => {
            const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
            return (
              <li key={group.slug} className="grid grid-cols-[38px_1fr_auto] items-center gap-3 py-2.5 sm:grid-cols-[52px_1fr_auto_auto] sm:gap-5 sm:py-3.5">
                <span
                  className="flex h-9 w-9 items-center justify-center font-display text-sm font-bold text-white sm:h-12 sm:w-12 sm:text-lg"
                  style={{ backgroundColor: color }}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-semibold sm:text-lg">{group.name}</p>
                  <p className="hidden truncate text-xs text-brand-muted sm:block">{group.description}</p>
                </div>
                <span className="hidden text-xs text-brand-muted sm:block">{group.products.length} productos</span>
                <span className="text-xs font-semibold sm:text-sm">Pág. {group.startPage}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <PageFooter number={2} />
    </PageFrame>
  );
}

function CategoryPage({ catalog, page }) {
  const index = catalog.categories.findIndex((group) => group.slug === page.category.slug);
  const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
  const subcategories = page.category.subcategories.filter((item) =>
    page.category.products.some((product) => product.subcategory === item.name)
  );

  const hero = page.category.products.find((product) => product.image);

  return (
    <PageFrame dark>
      <TrailArt className="absolute inset-0 h-full w-full opacity-80" />
      <div className="absolute inset-0 bg-gradient-to-r from-brand-ink via-brand-ink/90 to-brand-ink/35" />
      {hero && (
        <img
          src={hero.image}
          alt=""
          aria-hidden="true"
          className="absolute -right-6 top-1/2 hidden h-[78%] w-[42%] -translate-y-1/2 object-contain opacity-90 mix-blend-lighten drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)] lg:block"
        />
      )}
      <div className="relative flex h-full flex-col justify-center gap-4 px-6 sm:gap-5 sm:px-12">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] sm:text-xs" style={{ color }}>
          Categoría {String(index + 1).padStart(2, "0")}
        </p>
        <h2 className="font-display text-3xl leading-[0.95] sm:text-6xl">{page.category.name}</h2>
        <div className="h-1 w-20" style={{ backgroundColor: color }} />
        <p className="max-w-xl text-xs leading-6 text-brand-line sm:text-base lg:max-w-md">{page.category.description}</p>
        <ul className="mt-1 grid max-w-xl grid-cols-1 gap-x-10 gap-y-1 text-[11px] sm:grid-cols-2 sm:text-sm lg:max-w-md">
          {subcategories.map((item) => (
            <li key={item.slug} className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-white/60" /> {item.name}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[10px] text-brand-line sm:text-xs">
          {page.category.products.length} productos · páginas {page.category.startPage}–{page.category.endPage}
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-0 hidden gap-2 border-t border-white/10 bg-black/35 p-3 lg:grid lg:grid-cols-4">
        {page.category.products.slice(0, 4).map((product) => (
          <div key={product.id} className="flex items-center gap-2 bg-white/5 p-1.5">
            <span className="flex h-10 w-12 shrink-0 items-center justify-center bg-white/95">
              {product.image ? <img src={product.image} alt="" loading="lazy" className="max-h-full max-w-full object-contain p-0.5" /> : null}
            </span>
            <span className="min-w-0 truncate text-[10px] text-white/80">{product.name}</span>
          </div>
        ))}
      </div>
    </PageFrame>
  );
}

function ProductCard({ product, color }) {
  return (
    <article className="flex min-h-0 flex-col overflow-hidden border border-brand-line bg-white">
      <p className="truncate px-2 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-white sm:text-[11px]" style={{ backgroundColor: color }}>
        {product.subcategory || "COMPEL"}
      </p>
      <div className="flex items-start gap-2 px-2 pt-2">
        <div className="flex h-24 w-[50%] shrink-0 items-center justify-center border border-brand-line bg-white">
          {product.image ? (
            <img src={product.image} alt={product.name} loading="lazy" className="max-h-full max-w-full object-contain p-1.5" />
          ) : (
            <span className="text-[9px] text-brand-muted">Sin imagen</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[11px] leading-4 text-brand-charcoal sm:text-[12px]">{product.description}</p>
        </div>
        <img
          src={`/api/catalog/qr?id=${encodeURIComponent(product.id)}`}
          alt=""
          loading="lazy"
          className="hidden h-12 w-12 shrink-0 sm:block"
        />
      </div>
      <p className="mx-2 mt-1.5 truncate bg-brand-sand px-2 py-1 text-center font-display text-sm font-bold text-brand-ink sm:text-base">
        {product.name}
      </p>
      <ul className="flex-1 space-y-0.5 px-2 py-1.5 text-[10px] leading-[1.35] text-brand-charcoal sm:text-[11px]">
        {product.specs.slice(0, 7).map((spec, index) => {
          const separator = spec.indexOf(": ");
          return (
            <li key={index} className="flex gap-1">
              <span className="text-brand-accent">-</span>
              <span className="line-clamp-2">
                {separator > 0 ? (
                  <>
                    <strong className="font-semibold text-brand-ink">{spec.slice(0, separator)}:</strong>
                    {spec.slice(separator + 1)}
                  </>
                ) : (
                  spec
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function ProductsPage({ catalog, page }) {
  const index = catalog.categories.findIndex((group) => group.slug === page.category.slug);
  const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
  return (
    <PageFrame>
      <header className="relative flex items-center justify-between bg-brand-ink px-4 py-2 text-white sm:px-6 sm:py-3">
        <TrailArt className="absolute inset-0 h-full w-full opacity-60" />
        <span className="relative z-10 inline-flex max-w-[75%] truncate bg-brand-ink px-3 py-1.5 font-display text-base font-bold sm:text-2xl">
          {page.category.name}
        </span>
        <span className="relative z-10 text-[10px] text-brand-line sm:text-xs">{page.category.products.length} productos</span>
      </header>
      <div className="grid flex-1 grid-cols-1 gap-2 overflow-y-auto p-2.5 sm:grid-cols-2 sm:gap-2.5 sm:overflow-hidden sm:p-3">
        {page.products.map((product) => (
          <ProductCard key={product.id} product={product} color={color} />
        ))}
      </div>
      <PageFooter number={page.number} />
    </PageFrame>
  );
}

function BackPage({ catalog }) {
  return (
    <PageFrame dark className="justify-center">
      <TrailArt className="absolute inset-x-0 bottom-0 h-1/3 w-full opacity-70" />
      <div className="relative flex h-full flex-col justify-center gap-5 p-6 sm:p-12">
        <p className="font-display text-2xl font-extrabold tracking-[0.08em] sm:text-3xl">COMPEL</p>
        <div>
          <h2 className="font-display text-3xl leading-[0.95] sm:text-5xl">¿Listo para dar el siguiente paso?</h2>
          <p className="mt-3 max-w-lg text-xs leading-6 text-brand-line sm:text-sm">
            Te ayudamos a elegir la solución adecuada para tu operación. Para precios, stock y condiciones, consulta con nuestro equipo.
          </p>
        </div>
        <dl className="grid max-w-xl grid-cols-1 gap-2 text-xs sm:grid-cols-2 sm:gap-3">
          {[
            ["Dirección", catalogContact.address],
            ["Teléfonos", catalogContact.phones],
            ["Correo", catalogContact.email],
            ["Web", catalogContact.web],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#A5DF52]">{label}</dt>
              <dd className="mt-0.5 text-white">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center gap-4 border-t border-white/15 pt-4">
          <img src="/api/catalog/qr?target=catalogo" alt="Código QR del catálogo en línea" className="h-16 w-16 bg-white p-1" />
          <div className="text-xs">
            <p className="font-semibold text-white">Catálogo en línea</p>
            <p className="text-brand-line">tienda-compel.vercel.app/catalogo</p>
          </div>
        </div>
        <p className="text-[10px] text-brand-line">© 2026 COMPEL · {catalog.total} productos</p>
      </div>
    </PageFrame>
  );
}

function PageFooter({ number }) {
  return (
    <footer className="flex items-center justify-between border-t border-brand-line px-4 py-1.5 text-[9px] text-brand-muted sm:px-6 sm:text-[10px]">
      <span>Catálogo COMPEL 2026</span>
      <span className="hidden sm:inline">{catalogContact.phones} · {catalogContact.web}</span>
      <span className="font-semibold text-brand-ink">{number}</span>
    </footer>
  );
}

export default function CatalogBook({ catalog, pages }) {
  const [index, setIndex] = useState(0);
  const containerRef = useRef(null);
  const total = pages.length;

  const go = useCallback(
    (next) => setIndex((current) => Math.min(Math.max(next, 0), total - 1)),
    [total]
  );

  useEffect(() => {
    const onKey = (event) => {
      if (event.target.closest("input, textarea, select")) return;
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const handler = () => containerRef.current?.scrollTo({ top: 0 });
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }, []);

  const page = pages[index];
  const categoryIndex = page.category ? catalog.categories.findIndex((group) => group.slug === page.category.slug) : -1;

  return (
    <div ref={containerRef} className="pb-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-sm text-brand-muted">
          <span className="font-display text-lg font-semibold text-brand-ink">
            {index + 1} <span className="text-brand-muted">/ {total}</span>
          </span>
          {page.type === "products" && <span className="hidden sm:inline">· {page.category.name}</span>}
          {page.type === "category" && <span className="hidden sm:inline">· {page.category.name}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-stretch border border-brand-line bg-white">
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              className="flex items-center gap-1 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] disabled:opacity-30"
              aria-label="Página anterior"
            >
              <ChevronLeft size={15} /> <span className="hidden sm:inline">Anterior</span>
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              disabled={index === total - 1}
              className="flex items-center gap-1 border-l border-brand-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] disabled:opacity-30"
              aria-label="Página siguiente"
            >
              <span className="hidden sm:inline">Siguiente</span> <ChevronRight size={15} />
            </button>
          </div>
          <a
            href="/api/catalog/pdf"
            download="Catalogo-COMPEL-2026.pdf"
            className="inline-flex items-center gap-2 bg-brand-accent px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-brand-ink"
          >
            <Download size={15} /> Descargar catálogo
          </a>
        </div>
      </div>

      <div className="overflow-hidden border border-brand-line bg-white shadow-[0_20px_60px_-30px_rgba(11,13,18,0.55)]">
        <div className={index === 0 ? "browse-cover" : "browse-page"} key={index}>
          {page.type === "cover" && <CoverPage catalog={catalog} />}
          {page.type === "index" && <IndexPage catalog={catalog} />}
          {page.type === "category" && <CategoryPage catalog={catalog} page={page} />}
          {page.type === "products" && <ProductsPage catalog={catalog} page={page} />}
          {page.type === "back" && <BackPage catalog={catalog} />}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Ir a una categoría">
          <button
            type="button"
            onClick={() => go(1)}
            className={`flex items-center gap-1 border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
              index === 1 ? "border-brand-accent text-brand-accent" : "border-brand-line text-brand-muted hover:text-brand-ink"
            }`}
          >
            <Grid2x2 size={12} /> Índice
          </button>
          {catalog.categories.map((group, order) => (
            <button
              key={group.slug}
              type="button"
              onClick={() => go(group.startPage - 1)}
              className={`border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                categoryIndex === order ? "border-brand-accent text-brand-accent" : "border-brand-line text-brand-muted hover:text-brand-ink"
              }`}
            >
              {group.name}
            </button>
          ))}
        </div>
        <a href="/all-products" className="text-xs font-medium text-brand-accent hover:underline">
          Ver catálogo completo en la tienda →
        </a>
      </div>
    </div>
  );
}
