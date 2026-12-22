import { NextResponse } from "next/server";
import authSeller from "@/lib/authSeller";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { measurePagePerformance } from "@/lib/pageDetailsServer";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const MIGRATION_FILE = "20261222130000_page_details_monitoring.sql";
const noStore = { "Cache-Control": "no-store" };

function isMissingTable(error) {
  const code = String(error?.code || "");
  const message = String(error?.message || "").toLowerCase();
  return code === "42P01" || code === "PGRST205" || message.includes("does not exist") || message.includes("schema cache");
}

export async function POST(request) {
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401, headers: noStore });
    }

    const origin = new URL(request.url).origin;
    const measurement = await measurePagePerformance(origin);

    const { data: saved, error } = await supabase
      .from("page_measurements")
      .insert(measurement)
      .select("*")
      .single();

    if (error) {
      if (isMissingTable(error)) {
        return NextResponse.json(
          {
            success: false,
            code: "MIGRATION_REQUIRED",
            message: `Aplica la migración ${MIGRATION_FILE} para guardar mediciones.`,
          },
          { status: 503, headers: noStore }
        );
      }
      throw error;
    }

    const { data: measurements } = await supabase
      .from("page_measurements")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10);

    return NextResponse.json(
      {
        success: true,
        measurement: saved,
        measurements: measurements || [saved],
        message: "Medición guardada.",
      },
      { headers: noStore }
    );
  } catch (error) {
    logError("Error midiendo el rendimiento de la página:", error);
    return NextResponse.json(
      { success: false, message: "No se pudo medir la página en este momento." },
      { status: 500, headers: noStore }
    );
  }
}
