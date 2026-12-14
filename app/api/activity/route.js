import { NextResponse } from "next/server";
import authSeller from "@/lib/authSeller";
import { ACTIVITY_AREAS } from "@/lib/activity";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

export async function GET(request) {
  const { supabase, user } = await getAuthenticatedSupabase(request);
  if (!user || !(await authSeller(supabase, user.id))) {
    return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const area = searchParams.get("area") || "";
  const offset = Math.max(0, Number(searchParams.get("offset")) || 0);

  try {
    let query = supabase
      .from("admin_activity")
      .select("id, actor_email, area, action, description, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);
    if (area && ACTIVITY_AREAS[area]) query = query.eq("area", area);

    const { data, error, count } = await query;
    if (error) throw error;

    return NextResponse.json({
      success: true,
      entries: data,
      hasMore: offset + PAGE_SIZE < (count || 0),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    logError("Error cargando la actividad:", error);
    return NextResponse.json({ success: false, message: "No se pudo cargar la actividad." }, { status: 500 });
  }
}
