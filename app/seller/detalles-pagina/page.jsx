"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  ExternalLink,
  FileText,
  GitBranch,
  Globe,
  HardDrive,
  History,
  Layers,
  RefreshCw,
  Rocket,
  Save,
  Server,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import { useAppContext } from "@/context/AppContext";
import PageHeader from "@/components/seller/PageHeader";
import { formatBytes, formatDateTime, formatMs } from "@/lib/pageDetails";
import { privacyPdfUrl } from "@/lib/footerSettings";

const groupIcons = {
  "Núcleo": Code2,
  "Alojamiento": Rocket,
  "Datos y servicios": Database,
  "Interfaz": Layers,
  "Medios y documentos": HardDrive,
  "Utilidades": Server,
};

const environmentLabels = {
  production: "Producción",
  preview: "Vista previa",
  development: "Desarrollo",
};

const inputClass = "mt-2 w-full rounded-xl border border-brand-line bg-white px-4 py-3 text-base text-brand-ink outline-none transition placeholder:text-brand-muted focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/10 sm:text-sm";

function StatusBadge({ active, children }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
        active ? "bg-brand-success/10 text-brand-success" : "bg-brand-sand text-brand-muted"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-brand-success" : "bg-brand-muted"}`} aria-hidden="true" />
      {children}
    </span>
  );
}

function MetricCard({ label, value, note, icon: Icon, tone = "accent" }) {
  const tones = {
    accent: "bg-brand-accent-soft text-brand-accent",
    success: "bg-emerald-50 text-emerald-700",
    sand: "bg-brand-sand text-brand-charcoal",
  };
  return (
    <div className="rounded-2xl border border-brand-line bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-muted">{label}</p>
          <p className="mt-2 break-words font-display text-2xl leading-tight text-brand-ink">{value}</p>
          {note && <p className="mt-2 text-[11px] leading-4 text-brand-muted">{note}</p>}
        </div>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tones[tone] || tones.accent}`}>
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}

export default function PageDetailsAdmin() {
  const { getToken } = useAppContext();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [measuring, setMeasuring] = useState(false);
  const [footerForm, setFooterForm] = useState(null);
  const [footerSaving, setFooterSaving] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const pdfInputRef = useRef(null);
  const autoMeasured = useRef(false);

  const authHeaders = useCallback(async () => {
    const token = await getToken();
    return { headers: { Authorization: `Bearer ${token}` } };
  }, [getToken]);

  const runMeasure = useCallback(async ({ silent = false } = {}) => {
    setMeasuring(true);
    try {
      const { data: response } = await axios.post("/api/page-details/measure", {}, await authHeaders());
      if (!response.success) throw new Error(response.message);
      setData((current) => (current ? { ...current, measurements: response.measurements } : current));
      if (!silent) toast.success(response.message || "Medición guardada.");
    } catch (error) {
      if (!silent) toast.error(error.response?.data?.message || error.message || "No se pudo medir la página.");
    } finally {
      setMeasuring(false);
    }
  }, [authHeaders]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await authHeaders();
      const [{ data: response }, { data: footerResponse }] = await Promise.all([
        axios.get("/api/page-details", headers),
        axios.get("/api/footer-settings"),
      ]);
      if (!response.success) throw new Error(response.message);
      setData(response);
      if (footerResponse?.success) setFooterForm(footerResponse.settings);
      if (!response.migrationRequired && !(response.measurements || []).length && !autoMeasured.current) {
        autoMeasured.current = true;
        runMeasure({ silent: true });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "No se pudieron cargar los detalles de la página.");
    } finally {
      setLoading(false);
    }
  }, [authHeaders, runMeasure]);

  useEffect(() => {
    load();
  }, [load]);

  const updateFooter = (field) => (event) =>
    setFooterForm((current) => ({ ...current, [field]: event.target.value }));

  const saveFooter = async (event) => {
    event.preventDefault();
    if (!footerForm) return;
    setFooterSaving(true);
    try {
      const token = await getToken();
      const { data: response } = await axios.put("/api/footer-settings", footerForm, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.success) throw new Error(response.message);
      setFooterForm(response.settings);
      toast.success(response.message || "Pie de página guardado.");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "No se pudo guardar el pie de página.");
    } finally {
      setFooterSaving(false);
    }
  };

  const uploadPrivacyPdf = async () => {
    if (!pdfFile) {
      toast.error("Selecciona un archivo PDF.");
      return;
    }
    if (pdfFile.size > 25 * 1024 * 1024) {
      toast.error("El PDF supera el máximo de 25 MB.");
      return;
    }
    setPdfBusy(true);
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append("file", pdfFile);
      const { data: response } = await axios.post("/api/footer-settings/privacy-pdf", formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.success) throw new Error(response.message);
      setFooterForm(response.settings);
      setPdfFile(null);
      if (pdfInputRef.current) pdfInputRef.current.value = "";
      toast.success(response.message || "PDF subido y comprimido.");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "No se pudo subir el PDF.");
    } finally {
      setPdfBusy(false);
    }
  };

  const restorePrivacyPdf = async () => {
    setPdfBusy(true);
    try {
      const token = await getToken();
      const { data: response } = await axios.delete("/api/footer-settings/privacy-pdf", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.success) throw new Error(response.message);
      setFooterForm(response.settings);
      setPdfFile(null);
      if (pdfInputRef.current) pdfInputRef.current.value = "";
      toast.success(response.message || "PDF por defecto restaurado.");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "No se pudo restaurar el PDF.");
    } finally {
      setPdfBusy(false);
    }
  };

  const componentsByGroup = useMemo(() => {
    const groups = new Map();
    for (const component of data?.components || []) {
      if (!groups.has(component.group)) groups.set(component.group, []);
      groups.get(component.group).push(component);
    }
    return [...groups.entries()];
  }, [data]);

  if (loading && !data) {
    return <div className="w-full flex-1 p-8 text-sm text-brand-muted">Cargando...</div>;
  }

  if (!data) {
    return (
      <main className="min-h-[calc(100vh-4rem)] w-full flex-1 p-4 sm:p-6 md:p-8">
        <div className="mx-auto w-full max-w-5xl">
          <PageHeader eyebrow="Administración · Monitoreo" title="Detalles página" />
          <button type="button" onClick={load} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-accent px-5 py-2.5 text-sm font-semibold text-white">
            <RefreshCw size={15} /> Reintentar
          </button>
        </div>
      </main>
    );
  }

  const { version, versions = [], measurements = [], components = [], migrationRequired, message } = data;
  const latest = measurements[0] || null;
  const endpoints = latest?.details?.endpoints || [];
  const assets = latest?.details?.assets || null;

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full flex-1 p-4 sm:p-6 md:p-8">
      <div className="mx-auto w-full max-w-6xl">
        <PageHeader
          eyebrow="Administración · Monitoreo"
          title="Detalles página"
          description="Versión desplegada, componentes tecnológicos, peso y velocidad de carga de la tienda para mantener el sitio al día."
          actions={
            <button
              type="button"
              onClick={() => runMeasure()}
              disabled={measuring}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw size={15} className={measuring ? "animate-spin" : ""} />
              {measuring ? "Midiendo..." : "Medir ahora"}
            </button>
          }
        />

        {migrationRequired && (
          <div role="alert" className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <span>{message || "Aplica la migración para guardar versiones y mediciones."}</span>
          </div>
        )}

        {/* Versión de la página */}
        <section className="mt-6 overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-line px-4 py-3 sm:px-5">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-muted">
              <GitBranch size={14} className="text-brand-accent" /> Versión de la página
            </p>
            <StatusBadge active={version.environment === "production"}>
              {environmentLabels[version.environment] || version.environment}
            </StatusBadge>
          </div>
          <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-muted">Versión actual</p>
              <p className="mt-1 break-all font-display text-3xl leading-tight text-brand-ink">{version.version}</p>
              <div className="mt-4 grid gap-2 text-xs text-brand-muted sm:grid-cols-2">
                <p className="flex items-center gap-2"><Calendar size={14} /> Última actualización: <span className="font-medium text-brand-charcoal">{formatDateTime(versions[0]?.updated_at || version.commitDate)}</span></p>
                <p className="flex items-center gap-2"><Globe size={14} /> Alojamiento: <span className="font-medium text-brand-charcoal">{version.hosting}</span></p>
                {version.branch && <p className="flex items-center gap-2"><GitBranch size={14} /> Rama: <span className="font-medium text-brand-charcoal">{version.branch}</span></p>}
                <p className="flex items-center gap-2"><Rocket size={14} /> Paquete: <span className="font-medium text-brand-charcoal">v{version.packageVersion}</span></p>
              </div>
              {version.commitMessage && (
                <p className="mt-4 rounded-xl border border-brand-line bg-brand-sand/40 px-3 py-2.5 text-xs leading-5 text-brand-charcoal">
                  <span className="font-semibold text-brand-ink">Último cambio: </span>{version.commitMessage}
                </p>
              )}
              {version.dirty && (
                <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-4 text-amber-900">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  Hay cambios locales sin confirmar. La versión guardada corresponde al último commit subido.
                </p>
              )}
            </div>

            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
                <History size={13} /> Historial de versiones
              </p>
              {versions.length ? (
                <ul className="mt-2 divide-y divide-brand-line rounded-xl border border-brand-line">
                  {versions.slice(0, 6).map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-brand-ink">{item.version}</p>
                        <p className="truncate text-[11px] text-brand-muted">{item.commit_message || "Sin mensaje"}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[11px] text-brand-charcoal">{formatDateTime(item.updated_at)}</p>
                        <p className="text-[10px] uppercase tracking-wider text-brand-muted">{environmentLabels[item.environment] || item.environment || "—"}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 rounded-xl border border-dashed border-brand-line p-4 text-xs text-brand-muted">
                  Aún no hay versiones guardadas.
                </p>
              )}
              <p className="mt-2 text-[11px] leading-4 text-brand-muted">
                Cada vez que se sube un cambio nuevo se guarda automáticamente una versión con su fecha de actualización.
              </p>
            </div>
          </div>
        </section>

        {/* Pie de página y política de privacidad */}
        <section className="mt-6 overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-line px-4 py-3 sm:px-5">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-muted">
              <FileText size={14} className="text-brand-accent" /> Pie de página y Política de privacidad
            </p>
            <p className="text-[11px] text-brand-muted">Se muestra en todo el sitio</p>
          </div>

          {footerForm ? (
            <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[1.1fr_1fr]">
              <form onSubmit={saveFooter} className="min-w-0">
                <p className="text-sm font-semibold text-brand-ink">Textos del pie</p>
                <p className="mt-1 text-[11px] leading-4 text-brand-muted">Cambia el año y los textos legales sin tocar código.</p>

                <div className="mt-4 grid gap-4 sm:grid-cols-[120px_1fr]">
                  <label className="block text-xs font-medium text-brand-charcoal">
                    Año
                    <input
                      type="number"
                      inputMode="numeric"
                      min={2000}
                      max={2100}
                      required
                      value={footerForm.year}
                      onChange={updateFooter("year")}
                      className={inputClass}
                    />
                  </label>
                  <label className="block text-xs font-medium text-brand-charcoal">
                    Texto de derechos
                    <input
                      type="text"
                      maxLength={200}
                      required
                      value={footerForm.copyright_text}
                      onChange={updateFooter("copyright_text")}
                      className={inputClass}
                    />
                  </label>
                </div>

                <label className="mt-4 block text-xs font-medium text-brand-charcoal">
                  Texto inferior <span className="font-normal text-brand-muted">(opcional)</span>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={footerForm.note_text}
                    onChange={updateFooter("note_text")}
                    className={inputClass}
                    placeholder="Pago contra entrega y confirmación manual..."
                  />
                </label>

                <div className="mt-4 rounded-xl bg-brand-ink px-4 py-3 text-center text-[11px] leading-5 text-white">
                  <p>© {footerForm.year || "—"} {footerForm.copyright_text || "..."}</p>
                  {footerForm.note_text && <p className="mt-1.5 text-white/80">{footerForm.note_text}</p>}
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={footerSaving}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Save size={15} /> {footerSaving ? "Guardando..." : "Guardar pie de página"}
                  </button>
                </div>
              </form>

              <div className="min-w-0 lg:border-l lg:border-brand-line lg:pl-6">
                <p className="flex items-center gap-2 text-sm font-semibold text-brand-ink">
                  <FileText size={15} className="text-brand-accent" /> Política de privacidad (PDF)
                </p>
                <p className="mt-1 text-[11px] leading-4 text-brand-muted">
                  Se abre en un visor dentro de la misma página al hacer clic en el pie. El PDF se comprime automáticamente al subirlo (máximo 25 MB).
                </p>

                <div className="mt-4 rounded-xl border border-brand-line bg-brand-sand/40 p-3">
                  <p className="truncate text-xs font-semibold text-brand-ink">
                    {footerForm.privacy_pdf_name || "Politica-de-Privacidad-COMPEL.pdf"}
                  </p>
                  <p className="mt-1 text-[11px] text-brand-muted">
                    {footerForm.privacy_pdf_url
                      ? footerForm.privacy_pdf_final_bytes
                        ? `${formatBytes(footerForm.privacy_pdf_final_bytes)} · original ${formatBytes(footerForm.privacy_pdf_original_bytes)}`
                        : "PDF personalizado"
                      : "Documento por defecto del sitio"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={privacyPdfUrl(footerForm)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-brand-line bg-white px-3 py-1.5 text-[11px] font-medium text-brand-charcoal transition hover:border-brand-accent hover:text-brand-accent"
                    >
                      <ExternalLink size={13} /> Ver PDF actual
                    </a>
                    {footerForm.privacy_pdf_url && (
                      <button
                        type="button"
                        onClick={restorePrivacyPdf}
                        disabled={pdfBusy}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-brand-line bg-white px-3 py-1.5 text-[11px] font-medium text-brand-sale transition hover:border-brand-sale disabled:opacity-50"
                      >
                        <Trash2 size={13} /> Restaurar por defecto
                      </button>
                    )}
                  </div>
                </div>

                <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-line bg-brand-sand/30 px-3 py-3 text-xs font-medium text-brand-accent transition hover:border-brand-accent hover:bg-brand-accent-soft/40">
                  <Upload size={15} />
                  <span className="min-w-0 truncate">{pdfFile ? pdfFile.name : "Seleccionar PDF para subir"}</span>
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    className="sr-only"
                    onChange={(event) => setPdfFile(event.target.files?.[0] || null)}
                  />
                </label>
                <button
                  type="button"
                  onClick={uploadPrivacyPdf}
                  disabled={!pdfFile || pdfBusy}
                  className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand-accent px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Upload size={14} /> {pdfBusy ? "Comprimiendo y subiendo..." : "Subir y comprimir PDF"}
                </button>
              </div>
            </div>
          ) : (
            <p className="p-4 text-xs text-brand-muted">Cargando ajustes del pie de página...</p>
          )}
        </section>

        {/* Peso y velocidad */}
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl text-brand-ink">Peso y velocidad</h2>
            {latest && <p className="text-[11px] text-brand-muted">Última medición: {formatDateTime(latest.created_at)}</p>}
          </div>

          {latest ? (
            <>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <MetricCard label="Peso total de la portada" value={formatBytes(latest.total_bytes)} note={`HTML ${formatBytes(latest.html_bytes)} · JS ${formatBytes(latest.js_bytes)} · CSS ${formatBytes(latest.css_bytes)}`} icon={HardDrive} />
                <MetricCard label="Tiempo de respuesta HTML" value={formatMs(latest.html_ms)} note={assets ? `${assets.count} recursos JS/CSS analizados` : "Carga inicial de la página de inicio"} icon={Clock} tone="success" />
                <MetricCard label="Datos clave" value={formatMs(latest.data_ms)} note={`${formatBytes(latest.data_bytes)} transferidos en ${endpoints.length || 5} endpoints`} icon={Zap} />
              </div>
              <p className="mt-2 text-[11px] leading-4 text-brand-muted">
                La medición descarga la portada y sus recursos JS/CSS. En desarrollo incluye los archivos de recarga de Next; en producción refleja el peso real.
              </p>

              <div className="mt-4 overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-line px-4 py-3">
                  <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-muted">
                    <Activity size={14} className="text-brand-accent" /> Velocidad de datos importantes
                  </p>
                  <p className="text-[11px] text-brand-muted">Consultas públicas que alimentan la tienda</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead className="bg-brand-sand/40 text-[10px] uppercase tracking-[0.12em] text-brand-muted">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Dato / endpoint</th>
                        <th className="px-4 py-2.5 font-semibold">Tiempo</th>
                        <th className="px-4 py-2.5 font-semibold">Peso</th>
                        <th className="px-4 py-2.5 font-semibold">Registros</th>
                        <th className="px-4 py-2.5 font-semibold">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-line">
                      {endpoints.length ? endpoints.map((endpoint) => (
                        <tr key={endpoint.path}>
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-brand-ink">{endpoint.label}</p>
                            <p className="font-mono text-[10px] text-brand-muted">{endpoint.path}</p>
                          </td>
                          <td className="px-4 py-2.5 font-medium text-brand-charcoal">{endpoint.ms === null ? "—" : formatMs(endpoint.ms)}</td>
                          <td className="px-4 py-2.5 text-brand-charcoal">{formatBytes(endpoint.bytes)}</td>
                          <td className="px-4 py-2.5 text-brand-muted">{endpoint.records === null || endpoint.records === undefined ? "—" : endpoint.records}</td>
                          <td className="px-4 py-2.5">
                            {endpoint.ok ? (
                              <span className="inline-flex items-center gap-1 text-brand-success"><CheckCircle2 size={13} /> OK</span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-brand-sale"><AlertTriangle size={13} /> Error</span>
                            )}
                          </td>
                        </tr>
                      )) : (
                        <tr><td colSpan={5} className="px-4 py-5 text-center text-brand-muted">Sin detalle de endpoints en esta medición.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {measurements.length > 1 && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm">
                  <div className="border-b border-brand-line px-4 py-3">
                    <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-muted">
                      <History size={14} className="text-brand-accent" /> Mediciones recientes
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left text-xs">
                      <thead className="bg-brand-sand/40 text-[10px] uppercase tracking-[0.12em] text-brand-muted">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Fecha</th>
                          <th className="px-4 py-2.5 font-semibold">HTML</th>
                          <th className="px-4 py-2.5 font-semibold">Peso total</th>
                          <th className="px-4 py-2.5 font-semibold">Datos clave</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-line">
                        {measurements.slice(0, 5).map((item) => (
                          <tr key={item.id}>
                            <td className="px-4 py-2.5 text-brand-charcoal">{formatDateTime(item.created_at)}</td>
                            <td className="px-4 py-2.5 text-brand-charcoal">{formatMs(item.html_ms)}</td>
                            <td className="px-4 py-2.5 text-brand-charcoal">{formatBytes(item.total_bytes)}</td>
                            <td className="px-4 py-2.5 text-brand-charcoal">{formatMs(item.data_ms)} · {formatBytes(item.data_bytes)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="mt-3 rounded-2xl border border-dashed border-brand-line bg-white p-6 text-sm text-brand-muted shadow-sm">
              {measuring ? "Midiendo la portada y los datos clave..." : "Aún no hay mediciones. Pulsa «Medir ahora» para analizar el peso y la velocidad."}
            </div>
          )}
        </section>

        {/* Componentes tecnológicos */}
        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-xl text-brand-ink">Componentes tecnológicos</h2>
              <p className="mt-1 text-xs leading-5 text-brand-muted">Versiones instaladas y servicios configurados en este entorno.</p>
            </div>
            <p className="text-[11px] text-brand-muted">{components.length} componentes</p>
          </div>

          <div className="mt-3 space-y-4">
            {componentsByGroup.map(([group, items]) => {
              const Icon = groupIcons[group] || Layers;
              return (
                <div key={group} className="overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm">
                  <div className="flex items-center gap-2 border-b border-brand-line bg-brand-sand/30 px-4 py-2.5">
                    <Icon size={15} className="text-brand-accent" />
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-muted">{group}</h3>
                  </div>
                  <ul className="divide-y divide-brand-line">
                    {items.map((component) => (
                      <li key={component.name} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-brand-ink">{component.name}</p>
                          <p className="mt-0.5 text-[11px] leading-4 text-brand-muted">{component.detail}</p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-brand-sand px-2 py-1 font-mono text-[11px] font-medium text-brand-charcoal">
                            {component.version}
                          </span>
                          <StatusBadge active={component.active}>{component.status}</StatusBadge>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
