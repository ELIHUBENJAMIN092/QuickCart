import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import authSeller from "@/lib/authSeller";
import { buildSlides, normalizeFraming } from "@/lib/carousel";
import { validateSlideBody, validateSlideContact } from "@/lib/carouselServer";
import { buildCarouselSettings, loadCarouselSettings } from "@/lib/carouselSettings";
import { logActivity } from "@/lib/activity";
import { loadCategoryRows } from "@/lib/categoryServer";
import { createSupabasePublicClient, getAuthenticatedSupabase } from "@/lib/supabase/server";
import { validateProductFile } from "@/lib/supabase/storage";

export const dynamic = "force-dynamic";

const CONTACT_MIGRATION_FILE = "20261222180000_carousel_secondary_contact.sql";
const isMissingContactColumn = (error) =>
  (error?.code === "42703" || error?.code === "PGRST204") &&
  /secondary_contact_id/i.test(error?.message || "");

export async function GET() {
  try {
    const supabase = createSupabasePublicClient();
    const [{ data, error }, probe] = await Promise.all([
      supabase.from("carousel_slides").select("*").order("position"),
      supabase.from("carousel_slides").select("position,secondary_contact_id").limit(1),
    ]);
    if (error) throw error;
    return NextResponse.json({
      success: true,
      slides: buildSlides(data),
      settings: await loadCarouselSettings(supabase),
      contactFieldReady: !isMissingContactColumn(probe.error),
    });
  } catch (error) {
    console.error("Error cargando el carrusel:", error);
    return NextResponse.json({
      success: true,
      slides: buildSlides([]),
      settings: buildCarouselSettings(null),
      contactFieldReady: false,
    });
  }
}

export async function POST(request) {
  revalidateTag("home-carousel");
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
    }

    const body = await request.json();
    const { values, error: invalid } = validateSlideBody(body, await loadCategoryRows(supabase));
    if (invalid) {
      return NextResponse.json({ success: false, message: invalid }, { status: 400 });
    }
    const contact = await validateSlideContact(supabase, values.secondary_contact_id);
    if (contact.error) {
      return NextResponse.json({ success: false, message: contact.error }, { status: 400 });
    }
    values.secondary_contact_id = contact.value;
    Object.assign(values, normalizeFraming(body));

    if (body.imagePath) {
      values.image_url = await validateProductFile(
        supabase, user.id, body.imagePath, "carousel", 8 * 1024 * 1024, "image/"
      );
    }

    const { data: last, error: lastError } = await supabase
      .from("carousel_slides")
      .select("position")
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (lastError) throw lastError;

    const { data, error } = await supabase
      .from("carousel_slides")
      .insert({ position: (last?.position || 0) + 1, ...values })
      .select("*")
      .single();
    if (error) throw error;

    await logActivity(supabase, user, { area: "carrusel", action: "crear", description: `la diapositiva «${values.title}»` });
    return NextResponse.json({ success: true, message: "Diapositiva creada.", slide: data });
  } catch (error) {
    console.error("Error creando diapositiva:", error);
    if (error?.code === "23514") {
      return NextResponse.json({
        success: false,
        message: "La base de datos aún limita el carrusel a 4 diapositivas. Aplica la migración 20261027130000_carousel_add_reorder.sql.",
      }, { status: 409 });
    }
    if (isMissingContactColumn(error)) {
      return NextResponse.json({
        success: false,
        message: `Aplica la migración ${CONTACT_MIGRATION_FILE} para guardar el contacto de WhatsApp del botón secundario.`,
      }, { status: 409 });
    }
    return NextResponse.json({ success: false, message: "No se pudo crear la diapositiva." }, { status: 500 });
  }
}

export async function PATCH(request) {
  revalidateTag("home-carousel");
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
    }

    const body = await request.json();
    const order = Array.isArray(body.order) ? body.order.map(Number) : [];
    if (!order.length || order.some((position) => !Number.isInteger(position))) {
      return NextResponse.json({ success: false, message: "El orden no es válido." }, { status: 400 });
    }

    const { data: rows, error: rowsError } = await supabase.from("carousel_slides").select("position");
    if (rowsError) throw rowsError;

    const current = (rows || []).map((row) => row.position).sort((a, b) => a - b);
    const next = [...order].sort((a, b) => a - b);
    if (current.length !== next.length || current.some((position, index) => position !== next[index])) {
      return NextResponse.json({ success: false, message: "El orden no coincide con las diapositivas actuales." }, { status: 400 });
    }

    const { data, error } = await supabase.rpc("reorder_carousel_slides", { new_order: order });
    if (error) throw error;

    await logActivity(supabase, user, { area: "carrusel", action: "reordenar", description: "las diapositivas del carrusel" });
    return NextResponse.json({ success: true, message: "Orden actualizado.", slides: buildSlides(data) });
  } catch (error) {
    console.error("Error reordenando el carrusel:", error);
    return NextResponse.json({ success: false, message: "No se pudo reordenar el carrusel." }, { status: 500 });
  }
}
