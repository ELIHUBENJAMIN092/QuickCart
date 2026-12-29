"use client";

import { specificationsToText } from "@/lib/specsText";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";
import toast from "react-hot-toast";
import { ArrowLeft, ImagePlus, Video } from "lucide-react";
import { useParams } from "next/navigation";
import { useAppContext } from "@/context/AppContext";
import { categories, getProductSubcategories, normalizeProductCategory } from "@/lib/categories";
import Loading from "@/components/Loading";
import PageHeader from "@/components/seller/PageHeader";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { uploadProductFile } from "@/lib/supabase/storage";
import { processProductImage } from "@/lib/imageOptimize";
import ProductExtraFields, { ProductBadgeFields, validateCatalogFile } from "@/components/seller/ProductExtraFields";

const inputClass =
  "w-full rounded-xl border border-brand-line bg-white px-4 py-3 text-base text-brand-ink outline-none transition placeholder:text-brand-muted focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/10 sm:text-sm";

// Misma idea que en app/seller/page.jsx: una blob URL por archivo, liberada
// al reemplazarlo o al desmontar el componente.
function useObjectUrl(file) {
  const url = useMemo(() => file ? URL.createObjectURL(file) : "", [file]);
  useEffect(() => {
    if (!url) return undefined;
    return () => URL.revokeObjectURL(url);
  }, [url]);
  return url;
}

function SlotImage({ slot, index }) {
  const preview = useObjectUrl(slot.file);
  return (
    <Image
      src={preview || slot.url}
      alt={`Imagen ${index + 1}`}
      fill
      unoptimized={Boolean(preview)}
      sizes="(max-width: 640px) 30vw, 112px"
      className="object-contain p-1.5"
    />
  );
}

export default function EditProduct() {
  const { id } = useParams();
  const { getToken, router, fetchProductData, user } = useAppContext();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [slots, setSlots] = useState([]);
  const [processingSlot, setProcessingSlot] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [removeVideo, setRemoveVideo] = useState(false);
  const [brandLogoFile, setBrandLogoFile] = useState(null);
  const [removeBrandLogo, setRemoveBrandLogo] = useState(false);
  const [catalogFile, setCatalogFile] = useState(null);
  const [removeCatalog, setRemoveCatalog] = useState(false);
  const [product, setProduct] = useState({
    name: "",
    description: "",
    category: "",
    subcategory: "",
    price: "",
    offerPrice: "",
    stock: "",
    image: [],
    video: "",
    catalogPdf: "",
    specsText: "",
    isOffer: false,
    isNew: false,
    model3dUrl: "",
    printerType: "",
  });

  const brandLogoPreview = useObjectUrl(brandLogoFile);
  const subcategories = useMemo(
    () => getProductSubcategories(categories.find((category) => category.slug === product.category)),
    [product.category]
  );
  const selectedCategoryIsValid = categories.some((category) => category.slug === product.category);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const token = await getToken();
        const { data } = await axios.get(`/api/product/seller-list/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!data.success || !data.product) {
          toast.error(data.message || "No se encontró el producto.");
          router.push("/seller/product-list");
          return;
        }
        const normalized = normalizeProductCategory(data.product.category, data.product.subcategory);
        setProduct({
          name: data.product.name || "",
          description: data.product.description || "",
          category: normalized.category,
          subcategory: normalized.subcategory,
          price: data.product.price ?? "",
          offerPrice: Number.isFinite(data.product.offerPrice) ? data.product.offerPrice : "",
          stock: data.product.stock ?? 0,
          image: data.product.image || [],
          video: data.product.video || "",
          catalogPdf: data.product.catalog_pdf || "",
          brandLogo: data.product.brand_logo || "",
          specsText: specificationsToText(data.product.specifications),
          isOffer: data.product.is_offer === true,
          isNew: data.product.is_new === true,
          model3dUrl: data.product.model_3d_url || "",
          printerType: data.product.printer_type || "",
        });
        setSlots((data.product.image || []).map((url) => ({ url })));
      } catch (error) {
        toast.error(error.response?.data?.message || error.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [getToken, id, router]);

  const missing = {
    name: !product.name.trim(),
    description: !product.description.trim(),
    category: !product.category || !selectedCategoryIsValid,
    price: !(Number(product.price) > 0),
    offerPrice: product.offerPrice === "" || Number(product.offerPrice) < 0 || Number(product.offerPrice) > Number(product.price),
    stock: product.stock === "" || Number(product.stock) < 0,
    images: !slots.some((slot) => slot.url || slot.file),
  };
  const hasError = (field) => submitted && missing[field];
  const fieldClass = (field) => hasError(field) ? `${inputClass} !border-brand-sale !ring-2 !ring-red-100` : inputClass;
  const errorText = (field, text) => hasError(field) && <span role="alert" className="block text-[11px] font-normal text-brand-sale">{text}</span>;
  const required = <span className="text-brand-sale" aria-hidden="true"> *</span>;

  const updateField = (field, value) =>
    setProduct((current) => ({ ...current, [field]: value }));

  const replaceSlot = async (index, file) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) {
      toast.error("La imagen debe ser válida y pesar máximo 8 MB.");
      return;
    }
    setProcessingSlot(index);
    try {
      const processed = await processProductImage(file);
      if (processed.size > 8 * 1024 * 1024) {
        toast.error("La imagen debe pesar máximo 8 MB.");
        return;
      }
      setSlots((current) => current.map((slot, i) => i === index ? { file: processed } : slot));
    } catch {
      toast.error("No se pudo procesar la imagen.");
    } finally {
      setProcessingSlot(null);
    }
  };

  const removeSlot = (index) => setSlots((current) => current.filter((_, i) => i !== index));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.values(missing).some(Boolean)) {
      toast.error("Completa los campos obligatorios marcados en rojo.");
      document.querySelector("[data-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (Number(product.offerPrice) > Number(product.price)) {
      toast.error("El precio de oferta no puede superar el precio normal.");
      return;
    }
    const visibleSlots = slots.filter((slot) => slot.url || slot.file);
    if (!visibleSlots.length) {
      toast.error("El producto debe tener al menos una imagen.");
      return;
    }
    if (videoFile && (!videoFile.type.startsWith("video/") || videoFile.size > 100 * 1024 * 1024)) {
      toast.error("El video debe ser válido y pesar máximo 100 MB.");
      return;
    }
    if (!validateCatalogFile(catalogFile)) {
      toast.error("El catálogo debe ser un PDF de máximo 25 MB.");
      return;
    }
    setSaving(true);
    try {
      const token = await getToken();
      if (!token || !user) {
        toast.error("Inicia sesión como vendedor para editar productos.");
        return;
      }
      const supabase = createSupabaseBrowserClient();
      const imageSlots = await Promise.all(
        visibleSlots.map(async (slot) => slot.file
          ? { path: await uploadProductFile(supabase, user.id, slot.file, "images") }
          : { keep: slot.url })
      );
      const videoPath = videoFile
        ? await uploadProductFile(supabase, user.id, videoFile, "videos")
        : "";
      const brandLogoPath = brandLogoFile
        ? await uploadProductFile(supabase, user.id, brandLogoFile, "brands")
        : "";
      const catalogPath = catalogFile
        ? await uploadProductFile(supabase, user.id, catalogFile, "catalogs")
        : "";
      const { data } = await axios.put(`/api/product/update/${id}`, {
        name: product.name,
        description: product.description,
        category: product.category,
        subcategory: product.subcategory,
        price: product.price,
        offerPrice: product.offerPrice,
        stock: product.stock,
        imageSlots,
        videoPath,
        removeVideo,
        catalogPath,
        removeCatalog,
        brandLogoPath,
        removeBrandLogo,
        specificationsText: product.specsText,
        isOffer: product.isOffer,
        isNew: product.isNew,
        model3dUrl: product.model3dUrl,
        printerType: product.printerType,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!data.success) {
        toast.error(data.message || "No se pudo actualizar el producto.");
        return;
      }
      toast.success(data.message);
      await fetchProductData();
      router.push("/seller/product-list");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex-1"><Loading /></div>;

  return (
    <main className="min-h-[calc(100vh-4rem)] flex-1 px-4 pb-28 pt-6 sm:pb-10 md:px-8 md:pt-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/seller/product-list" className="mb-5 inline-flex items-center gap-2 text-sm text-brand-muted transition hover:text-brand-accent">
          <ArrowLeft size={16} /> Volver a productos
        </Link>
        <PageHeader
          className="mb-6"
          eyebrow="Administración · Catálogo"
          title="Editar producto"
          description="Actualiza la información que verán tus clientes en la tienda."
        />

        <form id="edit-product-form" noValidate onSubmit={handleSubmit} className="space-y-7 rounded-2xl border border-brand-line bg-white p-4 shadow-sm sm:p-6 md:p-8">
          <section>
            <h2 className="mb-4 text-sm font-semibold text-brand-ink">Información del producto</h2>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="space-y-2 text-xs font-medium text-brand-charcoal md:col-span-2">
                <span>Nombre del producto{required}</span>
                <input required aria-invalid={hasError("name")} data-invalid={hasError("name")} maxLength={160} value={product.name} onChange={(event) => updateField("name", event.target.value)} className={fieldClass("name")} />
                {errorText("name", "Escribe el nombre del producto.")}
              </label>
              <label className="space-y-2 text-xs font-medium text-brand-charcoal md:col-span-2">
                <span>Descripción{required}</span>
                <textarea required aria-invalid={hasError("description")} data-invalid={hasError("description")} rows={5} maxLength={5000} value={product.description} onChange={(event) => updateField("description", event.target.value)} className={`${fieldClass("description")} resize-y`} />
                {errorText("description", "Escribe la descripción.")}
              </label>
              <label className="space-y-2 text-xs font-medium text-brand-charcoal">
                <span>Categoría principal{required}</span>
                <select required aria-invalid={hasError("category")} data-invalid={hasError("category")} value={product.category} onChange={(event) => setProduct((current) => ({ ...current, category: event.target.value, subcategory: "", printerType: "" }))} className={fieldClass("category")}>
                  <option value="">Selecciona una categoría</option>
                  {categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
                </select>
                {errorText("category", "Selecciona una categoría.")}
              </label>
              <label className="space-y-2 text-xs font-medium text-brand-charcoal">
                Subcategoría
                <select value={product.subcategory} onChange={(event) => setProduct((current) => ({ ...current, subcategory: event.target.value, printerType: "" }))} className={inputClass}>
                  <option value="">Sin subcategoría</option>
                  {subcategories.map((subcategory) => <option key={subcategory.slug} value={subcategory.slug}>{subcategory.label || subcategory.name}</option>)}
                </select>
              </label>
            </div>
            {!selectedCategoryIsValid && (
              <p role="status" className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
                La categoría anterior ({product.category || "sin categoría"}) ya no forma parte del catálogo. Selecciona una de las nuevas categorías para guardar este producto.
              </p>
            )}
          </section>

          <section className="border-t border-brand-line pt-6">
            <h2 className="mb-4 text-sm font-semibold text-brand-ink">Precio e inventario</h2>
            <div className="grid gap-5 sm:grid-cols-3">
              <label className="space-y-2 text-xs font-medium text-brand-charcoal">
                <span>Precio normal{required}</span>
                <input required aria-invalid={hasError("price")} data-invalid={hasError("price")} type="number" min="0.01" step="0.01" value={product.price} onChange={(event) => updateField("price", event.target.value)} className={fieldClass("price")} />
                {errorText("price", "Ingresa un precio mayor a 0.")}
              </label>
              <label className="space-y-2 text-xs font-medium text-brand-charcoal">
                <span>Precio de oferta (0 = sin oferta){required}</span>
                <input required aria-invalid={hasError("offerPrice")} data-invalid={hasError("offerPrice")} type="number" min="0" step="0.01" value={product.offerPrice} onChange={(event) => updateField("offerPrice", event.target.value)} className={fieldClass("offerPrice")} />
                {errorText("offerPrice", "Ingresa el precio de oferta (no mayor al normal).")}
              </label>
              <label className="space-y-2 text-xs font-medium text-brand-charcoal">
                <span>Unidades en stock{required}</span>
                <input required aria-invalid={hasError("stock")} data-invalid={hasError("stock")} type="number" min="0" step="1" value={product.stock} onChange={(event) => updateField("stock", event.target.value)} className={fieldClass("stock")} />
                {errorText("stock", "Ingresa las unidades en stock.")}
              </label>
            </div>
          </section>

          <section className="border-t border-brand-line pt-6">
            <h2 className="mb-1 text-sm font-semibold text-brand-ink">Imágenes y video{required}</h2>
            <p className="mb-4 text-xs leading-5 text-brand-muted">Cambia o quita cada foto por separado. Máximo 3 imágenes de 8 MB; se optimizan y se intenta quitar el fondo blanco y sus sombras automáticamente. Revisa la vista previa; para fondos complejos usa una imagen transparente.</p>
            {hasError("images") && <p role="alert" data-invalid="true" className="mb-3 text-[11px] text-brand-sale">Sube al menos una imagen del producto.</p>}
            <div className="grid grid-cols-3 gap-2.5 sm:max-w-md sm:gap-3">
              {slots.map((slot, index) => (
                <div key={index} className="space-y-2">
                  <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-brand-line bg-brand-sand/40">
                    {processingSlot === index ? (
                      <span className="flex h-full items-center justify-center px-1 text-center text-[10px] text-brand-muted">Procesando...</span>
                    ) : slot.url || slot.file ? (
                      <SlotImage slot={slot} index={index} />
                    ) : (
                      <span className="flex h-full items-center justify-center text-[10px] text-brand-muted">Sin imagen</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px]">
                    <label className="cursor-pointer font-medium text-brand-accent hover:underline">
                      {slot.url || slot.file ? "Reemplazar" : "Subir foto"}
                      <input type="file" accept="image/*" className="sr-only" onChange={(event) => { replaceSlot(index, event.target.files?.[0]); event.target.value = ""; }} />
                    </label>
                    {(slot.url || slot.file) && <button type="button" onClick={() => removeSlot(index)} className="text-brand-sale hover:underline">Quitar</button>}
                  </div>
                </div>
              ))}
              {slots.length < 3 && (
                <button type="button" onClick={() => setSlots((current) => [...current, {}])} className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand-line text-[10px] text-brand-muted transition hover:border-brand-accent hover:text-brand-accent">
                  <ImagePlus size={20} className="text-brand-accent" /> Añadir foto
                </button>
              )}
            </div>
            {product.video && !removeVideo && <video src={product.video} controls preload="metadata" className="mt-4 max-h-48 w-full rounded-lg bg-brand-ink" />}
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-brand-accent">
                <Video size={17} /> {videoFile ? videoFile.name : "Reemplazar video"}
                <input type="file" accept="video/*" className="sr-only" onChange={(event) => { setVideoFile(event.target.files?.[0] || null); setRemoveVideo(false); }} />
              </label>
              {product.video && !removeVideo && <button type="button" onClick={() => { setRemoveVideo(true); setVideoFile(null); }} className="text-xs text-brand-sale hover:underline">Quitar video actual</button>}
              {removeVideo && <button type="button" onClick={() => setRemoveVideo(false)} className="text-xs text-brand-accent hover:underline">Deshacer</button>}
            </div>
            <div className="mt-6 border-t border-brand-line pt-4">
              <p className="text-sm font-semibold text-brand-ink">Logo de la marca <span className="font-normal text-brand-muted">(máximo 2 MB)</span></p>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                {(brandLogoPreview || (product.brandLogo && !removeBrandLogo)) && (
                  <span className="relative h-14 w-28 shrink-0 overflow-hidden rounded-lg border border-brand-line bg-white">
                    <Image
                      src={brandLogoPreview || product.brandLogo}
                      alt="Logo de la marca"
                      fill
                      unoptimized={Boolean(brandLogoPreview)}
                      sizes="112px"
                      className="object-contain p-1"
                    />
                  </span>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-brand-accent">
                  <ImagePlus size={17} /> {processingSlot === "brand" ? "Procesando..." : brandLogoFile ? brandLogoFile.name : product.brandLogo ? "Reemplazar logo" : "Subir logo"}
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={async (event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    setRemoveBrandLogo(false);
                    if (!file) return setBrandLogoFile(null);
                    setProcessingSlot("brand");
                    try { setBrandLogoFile(await processProductImage(file)); } finally { setProcessingSlot(null); }
                  }} />
                </label>
                {product.brandLogo && !removeBrandLogo && <button type="button" onClick={() => { setRemoveBrandLogo(true); setBrandLogoFile(null); }} className="text-xs text-brand-sale hover:underline">Quitar logo actual</button>}
                {removeBrandLogo && <button type="button" onClick={() => setRemoveBrandLogo(false)} className="text-xs text-brand-accent hover:underline">Deshacer</button>}
              </div>
            </div>
          </section>

          <ProductBadgeFields isOffer={product.isOffer} isNew={product.isNew} onIsOffer={(value) => updateField("isOffer", value)} onIsNew={(value) => updateField("isNew", value)} />

          <ProductExtraFields
            category={product.category}
            subcategory={product.subcategory}
            printerType={product.printerType}
            onPrinterType={(value) => updateField("printerType", value)}
            model3dUrl={product.model3dUrl}
            onModel3dUrl={(value) => updateField("model3dUrl", value)}
            catalogFile={catalogFile}
            onCatalogFile={(file) => { setCatalogFile(file); if (file) setRemoveCatalog(false); }}
            currentCatalog={product.catalogPdf}
            specsText={product.specsText}
            onSpecsText={(value) => updateField("specsText", value)}
            removeCatalog={removeCatalog}
            onRemoveCatalog={(value) => { setRemoveCatalog(value); if (value) setCatalogFile(null); }}
          />

          <div className="hidden flex-col-reverse gap-3 border-t border-brand-line pt-6 sm:flex sm:flex-row sm:justify-end">
            <Link href="/seller/product-list" className="rounded-xl border border-brand-line px-6 py-3 text-center text-sm font-medium text-brand-charcoal transition hover:bg-brand-sand">Cancelar</Link>
            <button type="submit" disabled={saving || processingSlot !== null} className="rounded-xl bg-brand-accent px-7 py-3 text-sm font-semibold text-white transition hover:bg-brand-accent-hover disabled:cursor-wait disabled:opacity-60">{saving ? "Guardando..." : "Guardar cambios"}</button>
          </div>
        </form>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-line bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(20,35,50,0.08)] backdrop-blur sm:hidden">
          <div className="mx-auto flex max-w-4xl items-center gap-2.5">
            <Link href="/seller/product-list" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl border border-brand-line px-4 text-sm font-semibold text-brand-charcoal">Cancelar</Link>
            <button type="submit" form="edit-product-form" disabled={saving || processingSlot !== null} className="inline-flex min-h-12 flex-[1.6] items-center justify-center rounded-xl bg-brand-accent px-5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60">{saving ? "Guardando..." : "Guardar cambios"}</button>
          </div>
        </div>
      </div>
    </main>
  );
}
