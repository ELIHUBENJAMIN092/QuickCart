import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import authSeller from "@/lib/authSeller";
import { logActivity } from "@/lib/activity";
import { buildSocialPosts, isSocialPostId, SOCIAL_MEDIA_TYPES, SOCIAL_UPLOAD_LIMITS } from "@/lib/socialPosts";
import { createSupabasePublicClient, getAuthenticatedSupabase } from "@/lib/supabase/server";
import { removeProductMedia, validateProductFile } from "@/lib/supabase/storage";

export const dynamic = "force-dynamic";

const MIGRATION_FILE = "20261210120000_social_posts.sql";
const noStore = { "Cache-Control": "no-store" };

const isMissingTable = (error) =>
  error?.code === "PGRST205" || error?.code === "42P01" || /social_posts/i.test(error?.message || "") && /find|exist|schema cache/i.test(error?.message || "");

const migrationMessage = `Aplica la migración ${MIGRATION_FILE} para administrar las redes sociales.`;

async function removeOwnedUpload(supabase, user, path) {
  if (!path || !path.startsWith(`${user.id}/social/`)) return;
  const { error } = await supabase.storage.from("product-media").remove([path]);
  if (error) console.error("No se pudo limpiar la publicación que no se guardó:", error);
}

export async function GET() {
  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase.from("social_posts").select("*").order("position");
    if (error) throw error;

    return NextResponse.json({ success: true, posts: buildSocialPosts(data) }, { headers: noStore });
  } catch (error) {
    if (isMissingTable(error)) {
      return NextResponse.json({ success: true, pending: true, posts: [], message: migrationMessage }, { headers: noStore });
    }
    console.error("Error cargando las redes sociales:", error);
    return NextResponse.json(
      { success: false, message: "No se pudieron cargar las publicaciones." },
      { status: 500, headers: noStore }
    );
  }
}

export async function POST(request) {
  revalidateTag("social-posts");
  let supabase;
  let user;
  let mediaPath = "";
  try {
    ({ supabase, user } = await getAuthenticatedSupabase(request));
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, message: "La solicitud no contiene JSON válido." }, { status: 400 });
    }

    mediaPath = typeof body.mediaPath === "string" ? body.mediaPath : "";
    const mediaType = SOCIAL_MEDIA_TYPES.includes(body.mediaType) ? body.mediaType : "";
    if (!mediaType || !mediaPath) {
      await removeOwnedUpload(supabase, user, mediaPath);
      return NextResponse.json({ success: false, message: "Selecciona una imagen o un video válido." }, { status: 400 });
    }

    const limits = SOCIAL_UPLOAD_LIMITS[mediaType];
    const mediaUrl = await validateProductFile(
      supabase, user.id, mediaPath, "social", limits.maxSize, `${mediaType}/`, limits.types
    );

    const { data: last, error: lastError } = await supabase
      .from("social_posts")
      .select("position")
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (lastError) throw lastError;

    const { data, error } = await supabase
      .from("social_posts")
      .insert({ media_url: mediaUrl, media_type: mediaType, position: (last?.position || 0) + 1 })
      .select("*")
      .single();
    if (error) throw error;

    await logActivity(supabase, user, { area: "redes", action: "crear", description: `una publicación de ${mediaType === "video" ? "video" : "imagen"}` });
    return NextResponse.json(
      { success: true, message: "Publicación agregada.", post: data },
      { headers: noStore }
    );
  } catch (error) {
    console.error("Error agregando una publicación de redes:", error);
    if (supabase && user) await removeOwnedUpload(supabase, user, mediaPath);
    if (isMissingTable(error)) {
      return NextResponse.json({ success: false, message: migrationMessage }, { status: 409, headers: noStore });
    }
    return NextResponse.json(
      { success: false, message: error?.message?.includes("formato") ? error.message : "No se pudo agregar la publicación." },
      { status: 500, headers: noStore }
    );
  }
}

export async function PATCH(request) {
  revalidateTag("social-posts");
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, message: "La solicitud no contiene JSON válido." }, { status: 400 });
    }

    const order = Array.isArray(body.order) ? body.order : [];
    if (!order.length || order.some((id) => !isSocialPostId(id)) || new Set(order).size !== order.length) {
      return NextResponse.json({ success: false, message: "El orden de las publicaciones no es válido." }, { status: 400 });
    }

    const { data, error } = await supabase.rpc("reorder_social_posts", { new_order: order });
    if (error) throw error;
    await logActivity(supabase, user, { area: "redes", action: "reordenar", description: "las publicaciones de redes sociales" });

    return NextResponse.json(
      { success: true, posts: buildSocialPosts(data), message: "Orden actualizado." },
      { headers: noStore }
    );
  } catch (error) {
    console.error("Error reordenando las redes sociales:", error);
    if (isMissingTable(error)) {
      return NextResponse.json({ success: false, message: migrationMessage }, { status: 409, headers: noStore });
    }
    return NextResponse.json(
      { success: false, message: "No se pudo actualizar el orden." },
      { status: 500, headers: noStore }
    );
  }
}

export async function DELETE(request) {
  revalidateTag("social-posts");
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, message: "La solicitud no contiene JSON válido." }, { status: 400 });
    }
    if (!isSocialPostId(body.id)) {
      return NextResponse.json({ success: false, message: "La publicación seleccionada no es válida." }, { status: 400 });
    }

    const { data: post, error: lookupError } = await supabase
      .from("social_posts")
      .select("id, media_url")
      .eq("id", body.id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!post) return NextResponse.json({ success: false, message: "La publicación ya no existe." }, { status: 404 });

    const { error } = await supabase.from("social_posts").delete().eq("id", post.id);
    if (error) throw error;
    await logActivity(supabase, user, { area: "redes", action: "eliminar", description: "una publicación de redes sociales" });

    let cleanupWarning = false;
    try {
      await removeProductMedia(supabase, [post.media_url]);
    } catch (cleanupError) {
      cleanupWarning = true;
      console.error("La publicación se eliminó, pero no se pudo borrar su archivo:", cleanupError);
    }

    return NextResponse.json({
      success: true,
      cleanupWarning,
      message: cleanupWarning
        ? "La publicación se eliminó, pero no se pudo borrar su archivo."
        : "Publicación eliminada.",
    });
  } catch (error) {
    console.error("Error eliminando una publicación de redes:", error);
    if (isMissingTable(error)) {
      return NextResponse.json({ success: false, message: migrationMessage }, { status: 409, headers: noStore });
    }
    return NextResponse.json({ success: false, message: "No se pudo eliminar la publicación." }, { status: 500 });
  }
}
