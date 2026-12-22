import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import authSeller from "@/lib/authSeller";
import { logActivity } from "@/lib/activity";
import { FOOTER_LIMITS, buildFooterSettings, privacyPdfUrl } from "@/lib/footerSettings";
import { createSupabasePublicClient, getAuthenticatedSupabase } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("site_footer_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw error;
    const settings = buildFooterSettings(data);
    return NextResponse.json(
      { success: true, settings, privacyPdfUrl: privacyPdfUrl(settings) },
      { headers: noStore }
    );
  } catch (error) {
    logError("Error cargando los ajustes del pie de página:", error);
    const settings = buildFooterSettings(null);
    return NextResponse.json(
      { success: true, settings, privacyPdfUrl: privacyPdfUrl(settings) },
      { headers: noStore }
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

    const year = Number(body?.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return NextResponse.json(
        { success: false, message: "El año debe estar entre 2000 y 2100." },
        { status: 400 }
      );
    }

    const copyrightText = String(body?.copyright_text ?? "").trim();
    if (!copyrightText || copyrightText.length > FOOTER_LIMITS.copyright_text) {
      return NextResponse.json(
        { success: false, message: `El texto de derechos es obligatorio (máximo ${FOOTER_LIMITS.copyright_text} caracteres).` },
        { status: 400 }
      );
    }

    const noteText = String(body?.note_text ?? "").trim();
    if (noteText.length > FOOTER_LIMITS.note_text) {
      return NextResponse.json(
        { success: false, message: `El texto inferior admite máximo ${FOOTER_LIMITS.note_text} caracteres.` },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("site_footer_settings")
      .upsert({
        id: 1,
        year,
        copyright_text: copyrightText,
        note_text: noteText,
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error) throw error;

    revalidateTag("footer-settings");
    await logActivity(supabase, user, {
      area: "pagina",
      action: "actualizar",
      description: `el pie de página (año ${year})`,
    });

    const settings = buildFooterSettings(data);
    return NextResponse.json({
      success: true,
      settings,
      privacyPdfUrl: privacyPdfUrl(settings),
      message: "Pie de página guardado.",
    });
  } catch (error) {
    logError("Error guardando los ajustes del pie de página:", error);
    return NextResponse.json(
      { success: false, message: "No se pudo guardar el pie de página." },
      { status: 500 }
    );
  }
}
