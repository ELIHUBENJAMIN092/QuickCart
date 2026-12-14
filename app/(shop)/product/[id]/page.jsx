"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { BadgeCheck, Box, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Play, FileText, Headset, Minus, Plus, Truck, X } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import FramedImage from "@/components/FramedImage";
import ProductShareButton from "@/components/ProductShareButton";
import BrandCarousel from "@/components/BrandLogos";
import Loading from "@/components/Loading";
import { useAppContext } from "@/context/AppContext";
import { getCategoryBySlug, getCategoryName, getSubcategoryName } from "@/lib/categories";
import Price from "@/components/ui/Price";
import Badge from "@/components/ui/Badge";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";


export default function ProductPage() {
  const { id } = useParams();
  const { products, addToCart, user, currency, router, commerceEnabled } = useAppContext();
  const canShop = Boolean(commerceEnabled && user);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [show3d, setShow3d] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [zoom, setZoom] = useState({ active: false, x: 50, y: 50 });
  const thumbsRef = useRef(null);
  const videoRef = useRef(null);

  const product = useMemo(() => products.find((item) => item._id === id), [id, products]);
  const related = useMemo(
    () => products.filter((item) => item._id !== id && item.category === product?.category).slice(0, 4),
    [id, product, products]
  );

  useEffect(() => {
    setSelectedImage(0);
    setShowVideo(false);
    setQuantity(1);
    setShow3d(false);
    setCatalogOpen(false);
    setZoom({ active: false, x: 50, y: 50 });
  }, [id]);

  // El clic en «Reproducir video» debe iniciar la reproducción, no solo mostrar los controles.
  useEffect(() => {
    if (!showVideo) return;
    const playback = videoRef.current?.play();
    if (playback && typeof playback.catch === "function") playback.catch(() => {});
  }, [showVideo]);

  useEffect(() => {
    const container = thumbsRef.current;
    const target = container?.querySelector('[data-active="true"]');
    if (!container || !target) return;
    const top = target.offsetTop;
    const bottom = top + target.offsetHeight;
    if (top < container.scrollTop) container.scrollTo({ top, behavior: "smooth" });
    else if (bottom > container.scrollTop + container.clientHeight) container.scrollTo({ top: bottom - container.clientHeight, behavior: "smooth" });
  }, [selectedImage, showVideo]);

  if (!product) {
    if (!products.length) return <Loading />;
    return (
      <>
        <Container className="py-32 text-center">
          <h1 className="font-display text-3xl text-brand-ink">No encontramos este producto.</h1>
          <Link href="/all-products" className="mt-5 inline-block text-sm text-brand-accent underline">Volver al catálogo</Link>
        </Container>
      </>
    );
  }

  const imageCount = product.image?.length || 0;
  const mediaCount = imageCount + (product.video ? 1 : 0);
  const currentMedia = showVideo ? imageCount : selectedImage;
  const moveZoom = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setZoom((current) => ({ ...current, x: ((event.clientX - rect.left) / rect.width) * 100, y: ((event.clientY - rect.top) / rect.height) * 100 }));
  };
  const goToMedia = (index) => {
    setZoom((current) => ({ ...current, active: false }));
    const next = (index + mediaCount) % mediaCount;
    if (product.video && next === imageCount) setShowVideo(true);
    else { setShowVideo(false); setSelectedImage(next); }
  };
  const stock = Number(product.stock || 0);
  const category = getCategoryBySlug(product.category);
  const categoryLink = category
    ? `/all-products?category=${category.slug}${product.subcategory ? `/${product.subcategory}` : ""}`
    : `/all-products?category=${encodeURIComponent(product.category || "")}`;
  const addProduct = async (buyNow = false) => {
    if (stock <= 0 || quantity > stock) return;
    await addToCart(product._id, quantity);
    if (buyNow && user) router.push("/cart");
  };

  return (
    <>
      <main>
        <Container className="py-8 md:py-12">
          <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap gap-2 text-xs text-brand-muted">
            <Link href="/" className="hover:text-brand-accent">Inicio</Link><span>/</span>
            <Link href={categoryLink} className="hover:text-brand-accent">{getCategoryName(product.category)}</Link>
            {product.subcategory && <><span>/</span><span>{getSubcategoryName(product.category, product.subcategory)}</span></>}
            <span>/</span><span className="text-brand-ink">{product.name}</span>
          </nav>

          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="min-w-0">
              <div className="flex h-16 items-center justify-between gap-3 px-2">
                <div className="flex h-14 min-w-0 flex-1 items-center">
                  {product.brand_logo && <Image src={product.brand_logo} alt="Marca" width={240} height={56} className="h-14 w-auto max-w-full object-contain object-left" />}
                </div>
                <div className="shrink-0">
                  {canShop && product.is_offer === true ? <Badge variant="sale" className="!px-4 !py-2 !text-sm">Oferta</Badge> : product.is_new === true ? <Badge variant="new" className="!px-4 !py-2 !text-sm">Nuevo</Badge> : null}
                </div>
              </div>
              <div className="flex gap-3 md:gap-4">
                <div className="hidden w-[74px] shrink-0 flex-col gap-2.5 sm:flex">
                  <button
                    type="button"
                    onClick={() => goToMedia(currentMedia - 1)}
                    disabled={mediaCount < 2}
                    aria-label="Imagen anterior"
                    className="grid h-14 w-full shrink-0 place-items-center rounded-xl bg-brand-sand text-brand-muted transition hover:bg-brand-line hover:text-brand-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand-sand disabled:hover:text-brand-muted"
                  >
                    <ChevronUp size={20} />
                  </button>
                  <div
                    ref={thumbsRef}
                    className="relative flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {product.image?.map((image, index) => (
                      <button
                        key={`${image}-${index}`}
                        type="button"
                        data-active={selectedImage === index && !showVideo}
                        onClick={() => { setSelectedImage(index); setShowVideo(false); setZoom((current) => ({ ...current, active: false })); }}
                        aria-label={`Ver imagen ${index + 1}`}
                        className={`relative block aspect-square w-full shrink-0 overflow-hidden rounded-lg border bg-white transition ${
                          selectedImage === index && !showVideo
                            ? "border-brand-ink"
                            : "border-brand-line hover:border-brand-muted"
                        }`}
                      >
                        <FramedImage framing={product.image_framings?.[index]} src={image} alt="" sizes="74px" className="object-contain p-1.5" />
                      </button>
                    ))}
                    {product.video && (
                      <button
                        type="button"
                        data-active={showVideo}
                        onClick={() => setShowVideo(true)}
                        aria-label="Reproducir video"
                        className={`relative block aspect-square w-full shrink-0 overflow-hidden rounded-lg border bg-brand-ink transition ${
                          showVideo ? "border-brand-charcoal" : "border-brand-line hover:border-brand-muted"
                        }`}
                      >
                        <video src={`${product.video}#t=0.5`} preload="metadata" muted playsInline tabIndex={-1} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
                        <span className="absolute inset-0 grid place-items-center bg-black/30"><span className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-brand-ink"><Play size={14} fill="currentColor" /></span></span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => goToMedia(currentMedia + 1)}
                    disabled={mediaCount < 2}
                    aria-label="Imagen siguiente"
                    className="grid h-14 w-full shrink-0 place-items-center rounded-xl bg-brand-sand text-brand-muted transition hover:bg-brand-line hover:text-brand-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand-sand disabled:hover:text-brand-muted"
                  >
                    <ChevronDown size={20} />
                  </button>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="overflow-hidden rounded-xl border border-brand-line bg-white">
                    <div
                      className={`relative aspect-square overflow-hidden bg-white ${!showVideo && product.image?.[selectedImage] ? (zoom.active ? "cursor-zoom-out" : "cursor-zoom-in") : ""}`}
                      onClick={() => { if (!showVideo && product.image?.[selectedImage]) setZoom((current) => ({ ...current, active: !current.active })); }}
                      onMouseMove={zoom.active ? moveZoom : undefined}
                      onMouseLeave={() => setZoom((current) => ({ ...current, active: false }))}
                    >
                      {showVideo && product.video ? (
                        <video ref={videoRef} src={product.video} controls autoPlay playsInline preload="auto" className="h-full w-full object-contain" />
                      ) : product.image?.[selectedImage] ? (
                        <FramedImage framing={product.image_framings?.[selectedImage]} src={product.image[selectedImage]} alt={product.name} priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-contain p-7 transition-transform duration-200 ease-out md:p-12" style={{ transform: zoom.active ? "scale(2.2)" : "scale(1)", transformOrigin: `${zoom.x}% ${zoom.y}%` }} />
                      ) : (
                        <div className="grid h-full place-items-center text-sm text-brand-muted">Imagen no disponible</div>
                      )}
                      {mediaCount > 1 && (
                        <>
                          <button onClick={(event) => { event.stopPropagation(); goToMedia(currentMedia - 1); }} aria-label="Anterior" className="absolute left-2 top-1/2 -translate-y-1/2 border border-brand-line bg-white/95 p-2.5 text-brand-ink transition hover:border-brand-ink"><ChevronLeft size={20} /></button>
                          <button onClick={(event) => { event.stopPropagation(); goToMedia(currentMedia + 1); }} aria-label="Siguiente" className="absolute right-2 top-1/2 -translate-y-1/2 border border-brand-line bg-white/95 p-2.5 text-brand-ink transition hover:border-brand-ink"><ChevronRight size={20} /></button>
                        </>
                      )}
                    </div>
                    {(product.model_3d_url || product.catalog_pdf) && (
                      <div className="flex flex-col gap-2 border-t border-brand-line p-3 sm:flex-row">
                        {product.model_3d_url && (
                          <button
                            type="button"
                            onClick={() => setShow3d(true)}
                            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-brand-accent px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white shadow-sm transition hover:bg-brand-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent active:scale-[0.99]"
                          >
                            <Box size={16} /> Ver en 3D
                          </button>
                        )}
                        {product.catalog_pdf && (
                          <button
                            type="button"
                            onClick={() => setCatalogOpen(true)}
                            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#05245C] px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white shadow-sm transition hover:bg-brand-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#05245C] active:scale-[0.99]"
                          >
                            <FileText size={16} /> Ver catálogo
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="mx-auto mt-4 grid max-w-[27rem] grid-cols-4 gap-3 sm:hidden">
                    {product.image?.map((image, index) => (
                      <button key={`${image}-${index}`} onClick={() => { setSelectedImage(index); setShowVideo(false); setZoom((current) => ({ ...current, active: false })); }} className={`relative box-border block aspect-square w-full overflow-hidden border-2 bg-white ${selectedImage === index && !showVideo ? "border-brand-accent" : "border-brand-line"}`} aria-label={`Ver imagen ${index + 1}`}>
                        <FramedImage framing={product.image_framings?.[index]} src={image} alt="" sizes="96px" className="object-contain p-2" />
                      </button>
                    ))}
                    {product.video && (
                      <button onClick={() => setShowVideo(true)} aria-label="Reproducir video" className={`relative box-border block aspect-square w-full overflow-hidden border-2 bg-brand-ink ${showVideo ? "border-brand-accent" : "border-brand-line"}`}>
                        <video src={`${product.video}#t=0.5`} preload="metadata" muted playsInline tabIndex={-1} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
                        <span className="absolute inset-0 grid place-items-center bg-black/30"><span className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-brand-ink"><Play size={14} fill="currentColor" /></span></span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="min-w-0 lg:py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-muted">{getCategoryName(product.category)}{product.subcategory ? ` · ${getSubcategoryName(product.category, product.subcategory)}` : ""}</p>
              <h1 className="mt-3 font-display text-4xl leading-[0.96] text-brand-ink md:text-6xl">{product.name}</h1>
              {canShop && (
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <Price price={product.price} offerPrice={product.offerPrice} currency={currency} className="text-2xl" />
                  <span className={`text-xs font-semibold ${stock > 0 ? "text-brand-success" : "text-brand-sale"}`}>{stock > 0 ? `Disponible · ${stock} en stock` : "Agotado"}</span>
                </div>
              )}
              <p className="mt-6 whitespace-pre-line text-sm leading-7 text-brand-charcoal">{product.description}</p>

              <ProductShareButton
                product={product}
                canShop={canShop}
                currency={currency}
                category={[getCategoryName(product.category), product.subcategory ? getSubcategoryName(product.category, product.subcategory) : ""].filter(Boolean).join(" · ")}
              />

              {canShop ? (
                <>
                  <div className="mt-9 flex items-center gap-4">
                    <div className="inline-flex items-center border border-brand-line">
                      <button onClick={() => setQuantity((value) => Math.max(1, value - 1))} disabled={quantity <= 1} className="p-3 text-brand-ink disabled:opacity-40" aria-label="Disminuir cantidad"><Minus size={15} /></button>
                      <span className="min-w-8 text-center text-sm">{quantity}</span>
                      <button onClick={() => setQuantity((value) => Math.min(stock || 1, value + 1))} disabled={quantity >= stock} className="p-3 text-brand-ink disabled:opacity-40" aria-label="Aumentar cantidad"><Plus size={15} /></button>
                    </div>
                    <span className="text-xs text-brand-muted">{stock > 0 ? "Cantidad" : "Sin disponibilidad"}</span>
                  </div>

                  <div className="mt-7 grid gap-3 sm:grid-cols-2">
                    <button onClick={() => addProduct()} disabled={stock <= 0} className="bg-brand-accent px-6 py-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-brand-ink disabled:cursor-not-allowed disabled:opacity-50">Añadir al carrito</button>
                    <button onClick={() => addProduct(true)} disabled={stock <= 0} className="border border-brand-ink px-6 py-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-brand-ink transition hover:bg-brand-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50">Comprar ahora</button>
                  </div>
                </>
              ) : commerceEnabled && !user ? (
                <Link href="/sign-in" className="mt-7 inline-flex border border-brand-line px-6 py-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-brand-accent transition hover:border-brand-accent">
                  Inicia sesión para consultar precios
                </Link>
              ) : null}

              {canShop && <div className="mt-8 grid grid-cols-3 gap-3 border-y border-brand-line py-5">
                <div className="text-center"><Truck className="mx-auto mb-2 text-brand-accent" size={20} /><p className="text-[10px] leading-4 text-brand-muted">Envíos a nivel nacional</p></div>
                <div className="text-center"><BadgeCheck className="mx-auto mb-2 text-brand-accent" size={20} /><p className="text-[10px] leading-4 text-brand-muted">Garantía y respaldo</p></div>
                <div className="text-center"><Headset className="mx-auto mb-2 text-brand-accent" size={20} /><p className="text-[10px] leading-4 text-brand-muted">Soporte especializado</p></div>
              </div>}

              <div className="mt-6 divide-y divide-brand-line border-y border-brand-line">
                <details open className="py-4">
                  <summary className="cursor-pointer text-sm font-semibold text-brand-ink">Especificaciones</summary>
                  <dl className="grid grid-cols-2 gap-3 pt-3 text-sm"><dt className="text-brand-muted">Categoría</dt><dd>{getCategoryName(product.category)}</dd>{product.subcategory && <><dt className="text-brand-muted">Subcategoría</dt><dd>{getSubcategoryName(product.category, product.subcategory)}</dd></>}</dl>
                  {product.specifications?.map((section, index) => (
                    <div key={`${section.title}-${index}`} className="mt-5">
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-ink">{section.title}</h3>
                      {section.rows ? (
                        <dl className="divide-y divide-brand-line border-y border-brand-line text-sm">
                          {section.rows.map((row, rowIndex) => (
                            <div key={rowIndex} className="grid grid-cols-[2fr_3fr] gap-3 py-2">
                              <dt className="text-brand-muted">{row.label}</dt>
                              <dd className="text-brand-charcoal">{row.value}</dd>
                            </div>
                          ))}
                        </dl>
                      ) : (
                        <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-brand-charcoal">
                          {section.items?.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}
                        </ul>
                      )}
                    </div>
                  ))}
                </details>
              </div>
            </div>
          </div>

          {catalogOpen && product.catalog_pdf && (
            <div role="dialog" aria-modal="true" aria-label={`Catálogo de ${product.name}`} className="fixed inset-0 z-[100] flex flex-col bg-black/70 p-3 md:p-8" onClick={() => setCatalogOpen(false)}>
              <div className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-hidden bg-white" onClick={(event) => event.stopPropagation()}>
                <div className="flex items-center justify-between gap-3 border-b border-brand-line px-4 py-3">
                  <p className="truncate text-sm font-semibold text-brand-ink">{product.name} · Catálogo</p>
                  <div className="flex items-center gap-4">
                    <a href={product.catalog_pdf} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-accent underline">Abrir / descargar</a>
                    <button onClick={() => setCatalogOpen(false)} aria-label="Cerrar catálogo" className="p-1 text-brand-ink"><X size={20} /></button>
                  </div>
                </div>
                <iframe src={product.catalog_pdf} title={`Catálogo de ${product.name}`} className="w-full flex-1 border-0" />
              </div>
            </div>
          )}

          {show3d && product.model_3d_url && (
            <div role="dialog" aria-modal="true" aria-label={`Vista 3D de ${product.name}`} className="fixed inset-0 z-[100] flex flex-col bg-black/70 p-3 md:p-8" onClick={() => setShow3d(false)}>
              <div className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden bg-white" onClick={(event) => event.stopPropagation()}>
                <div className="flex items-center justify-between gap-3 border-b border-brand-line px-4 py-3">
                  <p className="truncate text-sm font-semibold text-brand-ink">{product.name} · Vista 3D</p>
                  <div className="flex items-center gap-4">
                    <a href={product.model_3d_url} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-accent underline">Abrir en pestaña nueva</a>
                    <button onClick={() => setShow3d(false)} aria-label="Cerrar vista 3D" className="p-1 text-brand-ink"><X size={20} /></button>
                  </div>
                </div>
                <iframe src={product.model_3d_url} title={`Vista 3D de ${product.name}`} allow="fullscreen; xr-spatial-tracking" allowFullScreen className="w-full flex-1 border-0" />
              </div>
            </div>
          )}

          {related.length > 0 && (
            <section className="border-t border-brand-line pt-16 md:pt-20">
              <SectionHeading eyebrow="Completa tu solución" title="También te puede interesar." />
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">{related.map((item) => <ProductCard key={item._id} product={item} />)}</div>
            </section>
          )}
        </Container>
        <BrandCarousel />
      </main>
    </>
  );
}
