"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { ArrowDown, ArrowUp, ImagePlus, Share2, Trash2 } from "lucide-react";
import { useAppContext } from "@/context/AppContext";
import PageHeader from "@/components/seller/PageHeader";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { optimizeImage } from "@/lib/imageOptimize";
import { SOCIAL_UPLOAD_LIMITS } from "@/lib/socialPosts";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { uploadProductFile } from "@/lib/supabase/storage";

const MIGRATION_FILE = "20261210120000_social_posts.sql";
const acceptedTypes = [...SOCIAL_UPLOAD_LIMITS.image.types, ...SOCIAL_UPLOAD_LIMITS.video.types].join(",");

function mediaTypeOf(file) {
  if (SOCIAL_UPLOAD_LIMITS.image.types.includes(file.type)) return "image";
  if (SOCIAL_UPLOAD_LIMITS.video.types.includes(file.type)) return "video";
  return "";
}

function SocialPostCard({ post, index, total, busy, onMove, onDelete }) {
  const isVideo = post.media_type === "video";
  const label = `publicación ${index + 1}`;

  return (
    <li className={`overflow-hidden rounded-2xl border border-brand-line bg-white shadow-sm transition hover:shadow-md ${busy === post.id ? "opacity-60" : ""}`}>
      <div className="relative aspect-square bg-brand-sand">
        {isVideo ? (
          <video src={post.media_url} className="h-full w-full object-cover" muted controls playsInline preload="metadata" />
        ) : (
          <Image src={post.media_url} alt={label} fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover" />
        )}
        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-brand-ink">#{index + 1}</span>
      </div>
      <div className="flex items-center justify-between gap-2 p-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-muted">{isVideo ? "Video" : "Imagen"}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onMove(index, -1)}
            disabled={index === 0 || busy !== ""}
            aria-label={`Subir ${label}`}
            className="grid h-10 w-10 place-items-center rounded-xl border border-brand-line text-brand-ink transition hover:border-brand-accent hover:text-brand-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowUp size={16} />
          </button>
          <button
            type="button"
            onClick={() => onMove(index, 1)}
            disabled={index === total - 1 || busy !== ""}
            aria-label={`Bajar ${label}`}
            className="grid h-10 w-10 place-items-center rounded-xl border border-brand-line text-brand-ink transition hover:border-brand-accent hover:text-brand-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowDown size={16} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(post)}
            disabled={busy !== ""}
            aria-label={`Eliminar ${label}`}
            className="grid h-10 w-10 place-items-center rounded-xl border border-brand-line text-brand-sale transition hover:border-brand-sale hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </li>
  );
}

export default function SocialPostsPage() {
  const { authLoading, getToken, isSeller, user } = useAppContext();
  const confirm = useConfirm();
  const [posts, setPosts] = useState(null);
  const [pendingMigration, setPendingMigration] = useState(false);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState("");
  const [loadError, setLoadError] = useState("");
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  const fileType = file ? mediaTypeOf(file) : "";

  useEffect(() => {
    if (!preview) return undefined;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const loadPosts = useCallback(async () => {
    try {
      const { data } = await axios.get("/api/social-posts");
      if (!data.success) throw new Error(data.message || "No se pudieron cargar las publicaciones.");
      setPosts(data.posts);
      setPendingMigration(Boolean(data.pending));
      setLoadError("");
    } catch (error) {
      setLoadError(error.response?.data?.message || error.message || "No se pudieron cargar las publicaciones.");
    }
  }, []);

  useEffect(() => {
    const timeout = setTimeout(loadPosts, 0);
    return () => clearTimeout(timeout);
  }, [loadPosts]);

  const addPost = async (event) => {
    event.preventDefault();
    if (!file) {
      toast.error("Selecciona una imagen o un video.");
      return;
    }
    if (!fileType) {
      toast.error("Usa una imagen JPG, PNG o WebP, o un video MP4, WebM o MOV.");
      return;
    }
    if (file.size > SOCIAL_UPLOAD_LIMITS[fileType].maxSize) {
      toast.error(fileType === "video" ? "El video debe pesar máximo 100 MB." : "La imagen debe pesar máximo 8 MB antes de optimizarla.");
      return;
    }

    setSaving(true);
    let uploadedPath = "";
    let apiRequestStarted = false;
    try {
      const token = await getToken();
      if (!token || !user?.id) throw new Error("Tu sesión expiró. Inicia sesión nuevamente.");
      const media = fileType === "image" ? await optimizeImage(file, { maxSide: 1080, quality: 0.9 }) : file;
      if (media.size > SOCIAL_UPLOAD_LIMITS[fileType].maxSize) {
        throw new Error("La imagen supera 8 MB después de optimizarla. Selecciona una imagen más liviana.");
      }

      uploadedPath = await uploadProductFile(createSupabaseBrowserClient(), user.id, media, "social");
      apiRequestStarted = true;
      const { data } = await axios.post(
        "/api/social-posts",
        { mediaPath: uploadedPath, mediaType: fileType },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!data.success) throw new Error(data.message || "No se pudo agregar la publicación.");

      setFile(null);
      setPendingMigration(false);
      toast.success("Publicación agregada. Ya aparece en la pestaña Redes del inicio.");
      await loadPosts();
    } catch (error) {
      if (uploadedPath && !apiRequestStarted) {
        const { error: cleanupError } = await createSupabaseBrowserClient()
          .storage.from("product-media").remove([uploadedPath]);
        if (cleanupError) console.error("No se pudo limpiar la publicación que no se guardó:", cleanupError);
      }
      toast.error(error.response?.data?.message || error.message || "No se pudo agregar la publicación.");
    } finally {
      setSaving(false);
    }
  };

  const movePost = async (index, step) => {
    if (!posts) return;
    const target = index + step;
    if (target < 0 || target >= posts.length) return;
    const order = posts.map((item) => item.id);
    [order[index], order[target]] = [order[target], order[index]];

    setBusy("order");
    try {
      const token = await getToken();
      const { data } = await axios.patch("/api/social-posts", { order }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!data.success) throw new Error(data.message || "No se pudo actualizar el orden.");
      setPosts(data.posts);
      toast.success("Orden actualizado.");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "No se pudo actualizar el orden.");
    } finally {
      setBusy("");
    }
  };

  const deletePost = async (post) => {
    const accepted = await confirm({
      title: "¿Eliminar esta publicación?",
      message: "Se quitará de la pestaña Redes del inicio.",
      confirmText: "Sí, eliminar",
    });
    if (!accepted) return;

    setBusy(post.id);
    try {
      const token = await getToken();
      const { data } = await axios.delete("/api/social-posts", {
        data: { id: post.id },
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!data.success) throw new Error(data.message || "No se pudo eliminar la publicación.");
      setPosts((current) => current.filter((item) => item.id !== post.id));
      if (data.cleanupWarning) toast.error(data.message);
      else toast.success(data.message || "Publicación eliminada.");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "No se pudo eliminar la publicación.");
    } finally {
      setBusy("");
    }
  };

  if (authLoading) {
    return <main className="flex-1 p-6 text-sm text-brand-muted">Verificando acceso...</main>;
  }
  if (!isSeller) {
    return <main className="flex-1 p-6"><p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-brand-sale">No tienes permiso para administrar las redes sociales.</p></main>;
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] w-full flex-1 p-4 md:p-8">
      <div className="mx-auto w-full max-w-5xl">
        <PageHeader
          eyebrow="Administración · Contenido"
          title="Redes sociales"
          description="Sube las publicaciones de Facebook que se muestran en la pestaña Redes del inicio, en el orden que elijas."
        />

        <form onSubmit={addPost} className="mt-6 rounded-2xl border border-brand-line bg-white p-4 shadow-sm sm:p-5">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-muted">
            <Share2 size={15} className="text-brand-accent" /> Nueva publicación
          </p>

          <div className="mt-3 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div className="min-w-0">
              <span className="block text-xs font-medium text-brand-charcoal">Imagen o video (formato cuadrado 1:1)</span>
              <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-line bg-brand-sand/30 px-3 py-2.5 text-xs font-medium text-brand-accent transition hover:border-brand-accent hover:bg-brand-accent-soft/40">
                <ImagePlus size={16} />
                <span className="min-w-0 truncate">{file ? file.name : "Seleccionar imagen o video"}</span>
                <input required type="file" accept={acceptedTypes} onChange={(event) => setFile(event.target.files?.[0] || null)} disabled={pendingMigration} className="sr-only" />
              </label>
              <span className="mt-1 block text-[11px] leading-4 text-brand-muted">Imágenes JPG, PNG o WebP (máx. 8 MB) · Videos MP4, WebM o MOV (máx. 100 MB). Se muestran recortadas en cuadrado.</span>
            </div>

            <button type="submit" disabled={saving || pendingMigration || !file} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-accent px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-accent-hover disabled:cursor-not-allowed disabled:opacity-50 md:w-auto">
              <ImagePlus size={17} /> {saving ? "Subiendo..." : "Agregar publicación"}
            </button>
          </div>

          {preview && file && (
            <div className="mt-4 flex items-center gap-4 rounded-xl bg-brand-sand/60 p-3">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-white">
                {fileType === "video" ? (
                  <video src={preview} className="h-full w-full object-cover" muted controls playsInline />
                ) : (
                  <Image src={preview} alt="Vista previa de la publicación" fill unoptimized sizes="112px" className="object-cover" />
                )}
              </div>
              <p className="min-w-0 text-xs leading-5 text-brand-muted">Vista previa · {(file.size / (1024 * 1024)).toFixed(1)} MB {fileType === "video" ? "de video" : "antes de optimizar"}<br />Así se verá en el carrusel cuadrado.</p>
            </div>
          )}
        </form>

        {pendingMigration && (
          <div role="alert" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">Falta crear la tabla de redes sociales.</p>
            <p className="mt-1 text-xs leading-5">Aplica la migración <code className="rounded bg-white px-1 py-0.5">{MIGRATION_FILE}</code> en Supabase para poder agregar y ordenar las publicaciones.</p>
          </div>
        )}

        <section className="mt-6" aria-labelledby="social-posts-title">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Share2 size={19} className="shrink-0 text-brand-accent" />
              <h2 id="social-posts-title" className="truncate font-display text-xl text-brand-ink">Publicaciones en Redes</h2>
              {posts?.length ? <span className="shrink-0 rounded-full bg-brand-sand px-2 py-0.5 text-[10px] font-semibold text-brand-muted">{posts.length}</span> : null}
            </div>
            <p className="text-[11px] text-brand-muted">El orden se refleja en el carrusel de la tienda.</p>
          </div>

          {loadError ? (
            <div role="alert" className="mt-3 rounded-2xl border border-red-200 bg-white p-5 text-sm text-brand-sale shadow-sm">
              <p>{loadError}</p>
              <button type="button" onClick={loadPosts} className="mt-3 inline-flex min-h-10 items-center rounded-xl border border-brand-line px-4 text-xs font-semibold text-brand-charcoal transition hover:border-brand-sale hover:text-brand-sale">
                Reintentar
              </button>
            </div>
          ) : posts === null ? (
            <p className="mt-3 rounded-2xl border border-brand-line bg-white p-6 text-sm text-brand-muted shadow-sm">Cargando publicaciones...</p>
          ) : posts.length ? (
            <ol className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post, index) => (
                <SocialPostCard
                  key={`${post.id}-${post.updated_at || ""}`}
                  post={post}
                  index={index}
                  total={posts.length}
                  busy={busy}
                  onMove={movePost}
                  onDelete={deletePost}
                />
              ))}
            </ol>
          ) : (
            <div className="mt-3 rounded-2xl border border-dashed border-brand-line bg-white p-8 text-center">
              <Share2 size={26} className="mx-auto text-brand-muted" />
              <p className="mt-3 text-sm font-semibold text-brand-ink">Aún no hay publicaciones</p>
              <p className="mt-1 text-xs text-brand-muted">Agrega la primera desde el formulario de arriba y aparecerá en la pestaña Redes.</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
