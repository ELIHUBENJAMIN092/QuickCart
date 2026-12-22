import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import authSeller from "@/lib/authSeller";
import { normalizeFraming } from "@/lib/carousel";
import { logActivity } from "@/lib/activity";
import { validateSlideBody, validateSlideContact } from "@/lib/carouselServer";
import { loadCategoryRows } from "@/lib/categoryServer";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { validateProductFile } from "@/lib/supabase/storage";

const CONTACT_MIGRATION_FILE = "20261222180000_carousel_secondary_contact.sql";
const isMissingContactColumn = (error) =>
  (error?.code === "42703" || error?.code === "PGRST204") &&
  /secondary_contact_id/i.test(error?.message || "");

export async function PUT(request, { params }) {
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
    }

    const { position } = await params;
    const target = Number(position);
    if (!Number.isInteger(target) || target < 1) {
      return NextResponse.json({ success: false, message: "Diapositiva no válida." }, { status: 400 });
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
    } else if (body.resetImage) {
      values.image_url = "";
    }

    const { error } = await supabase.from("carousel_slides").upsert({
      position: target,
      ...values,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;

    revalidateTag("home-carousel");
    await logActivity(supabase, user, { area: "carrusel", action: "actualizar", description: `la diapositiva ${target} «${values.title}»` });
    return NextResponse.json({ success: true, message: "Diapositiva guardada." });
  } catch (error) {
    console.error("Error guardando diapositiva:", error);
    if (isMissingContactColumn(error)) {
      return NextResponse.json({
        success: false,
        message: `Aplica la migración ${CONTACT_MIGRATION_FILE} para guardar el contacto de WhatsApp del botón secundario.`,
      }, { status: 409 });
    }
    return NextResponse.json({ success: false, message: "No se pudo guardar la diapositiva." }, { status: 500 });
  }
}
