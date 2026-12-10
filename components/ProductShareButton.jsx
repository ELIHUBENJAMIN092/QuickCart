"use client";

import { useState } from "react";
import { Copy, Loader2 } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import toast from "react-hot-toast";
import { whatsappHref } from "@/lib/contacts";
import { buildProductInquiryMessage } from "@/lib/productInquiry";
import { buildProductShareText } from "@/lib/productShare";
import { siteUrl } from "@/lib/seo";

const INQUIRY_PHONE = "098 461 7873";

function copyTextFallback(text) {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Se intenta el método clásico más abajo.
    }
  }
  return copyTextFallback(text);
}

function getShareUrl(product) {
  if (!product?._id) return "";
  // Usa la URL pública de producción (dominio canónico del sitio) en lugar de
  // window.location.origin, para que el enlace copiado siempre apunte al sitio
  // publicado y no a localhost durante el desarrollo.
  return `${siteUrl}/product/${product._id}`;
}

export default function ProductShareButton({ product, canShop = false, currency = "$", category = "" }) {
  const [busy, setBusy] = useState(false);

  const buildText = () =>
    buildProductShareText(product, {
      canShop,
      currency,
      category,
      url: getShareUrl(product),
    });

  // Copia solo el texto (nombre, categoría, descripción, características y
  // enlace) para pegarlo en WhatsApp.
  const handleCopy = async () => {
    if (busy) return;
    setBusy(true);

    try {
      const textCopied = await copyText(buildText());
      if (!textCopied) {
        toast.error("No se pudo copiar el texto. Revisa los permisos del navegador.");
        return;
      }

      toast.success("Descripción copiada. Pégala en WhatsApp.");
    } catch {
      toast.error("No se pudo copiar la descripción.");
    } finally {
      setBusy(false);
    }
  };

  const handleInquiry = () => {
    const message = buildProductInquiryMessage(product?.name);
    window.open(`${whatsappHref(INQUIRY_PHONE)}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        disabled={busy}
        className="inline-flex min-h-10 items-center justify-center gap-2 border border-brand-ink bg-white px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-ink transition hover:bg-brand-ink hover:text-white disabled:cursor-wait disabled:opacity-60"
      >
        {busy ? <Loader2 size={15} className="animate-spin" /> : <Copy size={15} />}
        {busy ? "Copiando…" : "Descripción"}
      </button>

      <button
        type="button"
        onClick={handleInquiry}
        className="inline-flex min-h-10 items-center justify-center gap-2 bg-[#25D366] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#128C7E]"
      >
        <FaWhatsapp size={16} aria-hidden="true" /> Saber más
      </button>
    </div>
  );
}
