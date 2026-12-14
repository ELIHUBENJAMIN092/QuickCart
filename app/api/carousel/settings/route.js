import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import authSeller from "@/lib/authSeller";
import { logActivity } from "@/lib/activity";
import { SLIDE_SECONDS, buildCarouselSettings, isValidSlideSeconds, normalizeSlideSeconds } from "@/lib/carouselSettings";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";

export async function PUT(request) {
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
    }

    const body = await request.json();
    if (!isValidSlideSeconds(body.slideSeconds)) {
      return NextResponse.json(
        { success: false, message: `El tiempo debe estar entre ${SLIDE_SECONDS.min} y ${SLIDE_SECONDS.max} segundos.` },
        { status: 400 }
      );
    }

    const slideSeconds = normalizeSlideSeconds(body.slideSeconds);
    const { error } = await supabase.from("carousel_settings").upsert({
      id: 1,
      slide_seconds: slideSeconds,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;

    revalidateTag("home-carousel");
    await logActivity(supabase, user, { area: "carrusel", action: "actualizar", description: `el tiempo entre diapositivas a ${slideSeconds} segundos` });
    return NextResponse.json({
      success: true,
      message: "Tiempo del carrusel guardado.",
      settings: buildCarouselSettings({ slide_seconds: slideSeconds }),
    });
  } catch (error) {
    logError("Error guardando el tiempo del carrusel:", error);
    return NextResponse.json({ success: false, message: "No se pudo guardar el tiempo del carrusel." }, { status: 500 });
  }
}
