"use client";

import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { History } from "lucide-react";
import { useAppContext } from "@/context/AppContext";
import PageHeader from "@/components/seller/PageHeader";
import { ACTIVITY_ACTIONS, ACTIVITY_AREAS } from "@/lib/activity";

const selectClass = "rounded-xl border border-brand-line bg-white px-4 py-2.5 text-sm text-brand-ink outline-none transition focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/10";

const formatDate = (value) => new Date(value).toLocaleString("es-EC", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export default function ActivityAdmin() {
  const { getToken } = useAppContext();
  const [entries, setEntries] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [area, setArea] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async (nextArea, offset = 0) => {
    const token = await getToken();
    const { data } = await axios.get("/api/activity", {
      params: { area: nextArea, offset },
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!data.success) throw new Error(data.message);
    setEntries((current) => (offset === 0 || !current ? data.entries : [...current, ...data.entries]));
    setHasMore(data.hasMore);
  }, [getToken]);

  useEffect(() => {
    setEntries(null);
    load(area).catch((error) => toast.error(error.response?.data?.message || error.message || "No se pudo cargar la actividad."));
  }, [area, load]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      await load(area, entries?.length || 0);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "No se pudo cargar más actividad.");
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full flex-1 p-4 md:p-8">
      <div className="mx-auto w-full max-w-5xl">
        <PageHeader
          eyebrow="Monitoreo · Registro"
          title="Actividad del panel"
          description="Historial de lo que se crea, cambia o elimina en el panel: productos, carrusel, banner, pedidos y más, con quién lo hizo y cuándo."
          actions={(
            <select value={area} onChange={(event) => setArea(event.target.value)} aria-label="Filtrar por área" className={selectClass}>
              <option value="">Todas las áreas</option>
              {Object.entries(ACTIVITY_AREAS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          )}
        />

        <section className="mt-6 overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm" aria-live="polite">
          {entries === null && <p className="p-6 text-sm text-brand-muted">Cargando actividad...</p>}
          {entries?.length === 0 && (
            <div className="flex flex-col items-center gap-3 p-10 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-sand text-brand-accent"><History size={20} /></span>
              <p className="text-sm text-brand-muted">Todavía no hay actividad registrada{area ? " en esta área" : ""}.</p>
            </div>
          )}
          {entries?.length > 0 && (
            <ul className="divide-y divide-brand-line">
              {entries.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:gap-4 sm:p-5">
                  <time dateTime={entry.created_at} className="shrink-0 text-xs text-brand-muted sm:w-40">{formatDate(entry.created_at)}</time>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-brand-ink">
                      <span className="font-semibold">{entry.actor_email || "Usuario desconocido"}</span>{" "}
                      <span className="text-brand-charcoal">{ACTIVITY_ACTIONS[entry.action] || ACTIVITY_ACTIONS.otro}</span>{" "}
                      <span className="break-words">{entry.description}</span>
                    </p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-accent">{ACTIVITY_AREAS[entry.area] || entry.area}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {hasMore && (
            <div className="border-t border-brand-line p-4 text-center">
              <button type="button" onClick={loadMore} disabled={loadingMore} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand-line px-5 py-2.5 text-sm font-semibold text-brand-ink transition hover:bg-brand-sand disabled:cursor-wait disabled:opacity-60">
                {loadingMore ? "Cargando..." : "Cargar más"}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
