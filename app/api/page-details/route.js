import { NextResponse } from "next/server";
import authSeller from "@/lib/authSeller";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { getPageVersionInfo, getTechComponents, syncPageVersion } from "@/lib/pageDetailsServer";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MIGRATION_FILE = "20261222130000_page_details_monitoring.sql";
const noStore = { "Cache-Control": "no-store" };

function isMissingTable(error) {
  const code = String(error?.code || "");
  const message = String(error?.message || "").toLowerCase();
  return code === "42P01" || code === "PGRST205" || message.includes("does not exist") || message.includes("schema cache");
}

export async function GET(request) {
  try {
    const { supabase, user } = await getAuthenticatedSupabase(request);
    if (!user || !(await authSeller(supabase, user.id))) {
      return NextResponse.json({ success: false, message: "No autorizado." }, { status: 401, headers: noStore });
    }

    const version = getPageVersionInfo();
    const components = getTechComponents();
    let migrationRequired = false;

    await syncPageVersion(supabase).catch((error) => {
      if (isMissingTable(error)) migrationRequired = true;
      else logError("No se pudo registrar la versión de la página:", error);
    });

    const [versionsResult, measurementsResult] = await Promise.all([
      supabase.from("page_versions").select("*").order("updated_at", { ascending: false }).limit(20),
      supabase.from("page_measurements").select("*").order("created_at", { ascending: false }).limit(10),
    ]);

    const error = versionsResult.error || measurementsResult.error;
    if (error) {
      if (isMissingTable(error)) {
        return NextResponse.json(
          {
            success: true,
            version,
            components,
            versions: [],
            measurements: [],
            migrationRequired: true,
            message: `Aplica la migración ${MIGRATION_FILE} para guardar versiones y mediciones.`,
          },
          { headers: noStore }
        );
      }
      throw error;
    }

    return NextResponse.json(
      {
        success: true,
        version,
        components,
        versions: versionsResult.data || [],
        measurements: measurementsResult.data || [],
        migrationRequired,
      },
      { headers: noStore }
    );
  } catch (error) {
    logError("Error cargando los detalles de la página:", error);
    return NextResponse.json(
      { success: false, message: "No se pudieron cargar los detalles de la página." },
      { status: 500, headers: noStore }
    );
  }
}
