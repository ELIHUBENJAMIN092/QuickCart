import { NextResponse } from "next/server";
import authSeller from "@/lib/authSeller";
import { ADMIN_ROLE, REVOKED_ROLE } from "@/lib/adminUsers";
import { logActivity } from "@/lib/activity";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

const jsonError = (message, status) => NextResponse.json({ success: false, message }, { status });

export async function DELETE(request, { params }) {
  const { supabase, user } = await getAuthenticatedSupabase(request);
  if (!user || !(await authSeller(supabase, user.id))) return jsonError("No autorizado.", 401);

  const { id } = await params;
  if (!isUuid(id)) return jsonError("Usuario no válido.", 400);
  if (id === user.id) return jsonError("No puedes quitarte tu propio acceso.", 400);

  try {
    const admin = createSupabaseAdminClient();

    const { data: target, error: targetError } = await admin
      .from("profiles")
      .select("id, email, role")
      .eq("id", id)
      .maybeSingle();
    if (targetError) throw targetError;
    if (!target || target.role !== ADMIN_ROLE) return jsonError("Ese usuario no es administrador.", 404);

    const { count, error: countError } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", ADMIN_ROLE);
    if (countError) throw countError;
    if ((count || 0) <= 1) return jsonError("Debe quedar al menos un administrador.", 400);

    const { error } = await admin.from("profiles").update({ role: REVOKED_ROLE }).eq("id", id);
    if (error) throw error;

    await logActivity(supabase, user, { area: "usuarios", action: "eliminar", description: `el acceso de administrador de ${target.email || id}` });
    return NextResponse.json({ success: true, message: "Acceso de administrador retirado." });
  } catch (error) {
    logError("Error quitando acceso de administrador:", error);
    return jsonError("No se pudo quitar el acceso.", 500);
  }
}
