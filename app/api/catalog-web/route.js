import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import authSeller from "@/lib/authSeller";
import { logActivity } from "@/lib/activity";
import { buildCatalogWebSettings } from "@/lib/catalogWeb";
import { createSupabasePublicClient, getAuthenticatedSupabase } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("catalog_web_settings")
      .select("enabled")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw error;
    return NextResponse.json(
      { success: true, settings: buildCatalogWebSettings(data) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    logError("Error cargando los ajustes del catálogo web:", error);
    return NextResponse.json(
      { success: true, settings: buildCatalogWebSettings(null) },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function PUT(request) {
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      body = null;
    }
    if (typeof body?.enabled !== "boolean") {
      return NextResponse.json(
        { success: false, message: "El estado del catálogo web no es válido." },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("catalog_web_settings").upsert({
      id: 1,
      enabled: body.enabled,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;

    revalidateTag("catalog-web");
    await logActivity(supabase, user, {
      area: "catalogo-web",
      action: "actualizar",
      description: `el catálogo web (${body.enabled ? "visible en inicio" : "oculto en inicio"})`,
    });
    return NextResponse.json({
      success: true,
      settings: buildCatalogWebSettings({ enabled: body.enabled }),
      message: body.enabled
        ? "Catálogo web visible en la página de inicio."
        : "Catálogo web oculto en la página de inicio.",
    });
  } catch (error) {
    logError("Error guardando los ajustes del catálogo web:", error);
    return NextResponse.json(
      { success: false, message: "No se pudo guardar la configuración del catálogo web." },
      { status: 500 }
    );
  }
}
