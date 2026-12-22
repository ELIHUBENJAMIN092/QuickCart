"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { ArrowRight, BookOpen, Download, Eye, EyeOff } from "lucide-react";
import { useAppContext } from "@/context/AppContext";
import PageHeader from "@/components/seller/PageHeader";
import { defaultCatalogWebSettings } from "@/lib/catalogWeb";

export default function CatalogWebAdmin() {
  const { getToken } = useAppContext();
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    axios
      .get("/api/catalog-web")
      .then(({ data }) => setSettings(data.settings || defaultCatalogWebSettings))
      .catch(() => {
        setSettings(defaultCatalogWebSettings);
        toast.error("No se pudo cargar la configuración del catálogo web.");
      });
  }, []);

  const toggle = async (event) => {
    const enabled = event.target.checked;
    setSaving(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("Tu sesión expiró. Inicia sesión nuevamente.");
      const { data } = await axios.put(
        "/api/catalog-web",
        { enabled },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!data.success) throw new Error(data.message);
      setSettings(data.settings);
      toast.success(data.message || "Configuración guardada.");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "No se pudo guardar la configuración.");
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <div className="w-full flex-1 p-8 text-sm text-brand-muted">Cargando...</div>;
  }

  const enabled = settings.enabled;

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full flex-1 p-4 sm:p-6 md:p-8">
      <div className="mx-auto w-full max-w-4xl">
        <PageHeader
          eyebrow="Administración · Contenido"
          title="Catálogo WEB"
          description="Activa o desactiva el bloque del Catálogo COMPEL 2026 que se muestra en la página de inicio, con los botones «Ver catálogo» y «Descargar PDF»."
        />

        <section className="mt-6 overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-line px-4 py-3">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-muted">
              <BookOpen size={14} className="text-brand-accent" /> Vista previa en inicio
            </p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                enabled ? "bg-brand-success/10 text-brand-success" : "bg-brand-sand text-brand-muted"
              }`}
            >
              {enabled ? <Eye size={12} /> : <EyeOff size={12} />}
              {enabled ? "Visible en la página" : "Oculto"}
            </span>
          </div>

          <div className="bg-brand-sand/30 p-3 sm:p-5">
            <div
              aria-hidden="true"
              className={`overflow-hidden bg-brand-ink p-5 text-white transition sm:p-8 ${enabled ? "" : "opacity-40"}`}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A5DF52]">Catálogo COMPEL 2026</p>
              <p className="mt-2 font-display text-2xl leading-[1.02] sm:text-3xl">Todo nuestro portafolio, en un solo folleto.</p>
              <p className="mt-2 max-w-md text-xs leading-5 text-white/70">
                Productos organizados por categoría, con imagen, características y código QR. Hojéalo en línea o descárgalo en PDF.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 bg-[#A5DF52] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-ink">
                  Ver catálogo <ArrowRight size={13} />
                </span>
                <span className="inline-flex items-center gap-1.5 border border-white/35 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
                  <Download size={13} /> Descargar PDF
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-brand-line bg-white p-4 shadow-sm sm:p-6">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-brand-line bg-brand-sand/40 p-4">
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-brand-ink">Mostrar el catálogo web en la página de inicio</span>
              <span className="mt-1 block text-xs text-brand-muted">
                Si lo desactivas, el bloque del Catálogo COMPEL 2026 dejará de mostrarse en el inicio. La página /catalogo y el PDF seguirán disponibles por enlace directo.
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-label="Mostrar el catálogo web en la página de inicio"
              checked={enabled}
              onChange={toggle}
              disabled={saving}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-7 w-12 shrink-0 rounded-full bg-brand-line transition peer-checked:bg-brand-success peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-accent peer-disabled:opacity-50 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
            />
          </label>

          {saving && (
            <p role="status" className="mt-3 text-xs text-brand-muted">
              Guardando configuración...
            </p>
          )}
          <p className="mt-4 flex items-center gap-2 text-xs text-brand-muted">
            {enabled ? <Eye size={14} /> : <EyeOff size={14} />}
            {enabled
              ? "El catálogo 2026 se muestra en la página de inicio."
              : "El catálogo 2026 no se muestra en la página de inicio."}
          </p>
        </section>
      </div>
    </main>
  );
}
