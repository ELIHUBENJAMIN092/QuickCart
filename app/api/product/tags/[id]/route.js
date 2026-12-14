import { NextResponse } from "next/server";
import authSeller from "@/lib/authSeller";
import { hasActiveOffer } from "@/lib/pricing";
import { mapProduct } from "@/lib/supabase/records";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

export async function PATCH(request, context) {
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!isUuid(id)) {
      return NextResponse.json({ success: false, message: "Identificador de producto inválido." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const changes = {};
    if (typeof body?.isOffer === "boolean") changes.is_offer = body.isOffer;
    if (typeof body?.isNew === "boolean") changes.is_new = body.isNew;
    if (!Object.keys(changes).length) {
      return NextResponse.json({ success: false, message: "Indica la etiqueta que quieres cambiar." }, { status: 400 });
    }

    const { data: current, error: readError } = await supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (readError) throw readError;
    if (!current) {
      return NextResponse.json({ success: false, message: "Producto no encontrado." }, { status: 404 });
    }

    if (changes.is_offer === true && !hasActiveOffer(current)) {
      return NextResponse.json({ success: false, message: "Define un precio de oferta menor al normal antes de marcar oferta." }, { status: 400 });
    }

    const { data: updated, error } = await supabase
      .from("products")
      .update({ ...changes, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error) throw error;

    const tag = changes.is_offer !== undefined ? "Oferta" : "Novedad";
    const value = changes.is_offer ?? changes.is_new;
    await logActivity(supabase, user, {
      area: "productos",
      action: "actualizar",
      description: `la etiqueta «${tag}» del producto «${current.name}» (${value ? "activada" : "desactivada"})`,
    });

    return NextResponse.json({
      success: true,
      message: "Etiqueta actualizada.",
      product: mapProduct(updated),
    });
  } catch (error) {
    console.error("Error actualizando etiquetas del producto:", error);
    return NextResponse.json(
      { success: false, message: "No se pudo actualizar la etiqueta." },
      { status: 500 }
    );
  }
}
