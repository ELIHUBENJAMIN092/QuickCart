import { NextResponse } from "next/server";
import authSeller from "@/lib/authSeller";
import { ADMIN_ROLE, isValidAdminEmail, normalizeAdminEmail, normalizeAdminName, toAdminView } from "@/lib/adminUsers";
import { logActivity } from "@/lib/activity";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

const jsonError = (message, status) => NextResponse.json({ success: false, message }, { status });

// La tabla profiles solo permite leer la propia fila, así que la lista de administradores usa la clave de servicio tras verificar el rol.
export async function GET(request) {
  const { supabase, user } = await getAuthenticatedSupabase(request);
  if (!user || !(await authSeller(supabase, user.id))) return jsonError("No autorizado.", 401);

  try {
    const { data, error } = await createSupabaseAdminClient()
      .from("profiles")
      .select("id, name, email, role")
      .eq("role", ADMIN_ROLE)
      .order("email");
    if (error) throw error;
    return NextResponse.json({ success: true, admins: data.map(toAdminView) });
  } catch (error) {
    logError("Error cargando administradores:", error);
    return jsonError("No se pudo cargar la lista de administradores.", 500);
  }
}

export async function POST(request) {
  const { supabase, user } = await getAuthenticatedSupabase(request);
  if (!user || !(await authSeller(supabase, user.id))) return jsonError("No autorizado.", 401);

  const body = await request.json();
  const email = normalizeAdminEmail(body.email);
  const name = normalizeAdminName(body.name);
  if (!isValidAdminEmail(email)) return jsonError("Ingresa un correo válido.", 400);

  try {
    const admin = createSupabaseAdminClient();

    const { data: existing, error: existingError } = await admin
      .from("profiles")
      .select("id, name, email, role")
      .eq("email", email)
      .maybeSingle();
    if (existingError) throw existingError;

    if (existing) {
      if (existing.role === ADMIN_ROLE) return jsonError("Esa cuenta ya es administradora.", 409);
      const { data, error } = await admin
        .from("profiles")
        .update({ role: ADMIN_ROLE })
        .eq("id", existing.id)
        .select("id, name, email, role")
        .single();
      if (error) throw error;
      await logActivity(supabase, user, { area: "usuarios", action: "actualizar", description: `a ${email} como administrador` });
      return NextResponse.json({
        success: true,
        message: "La cuenta existente ahora tiene acceso al panel de administración.",
        admin: toAdminView(data),
      });
    }

    const redirectTo = `${new URL(request.url).origin}/update-password`;
    const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo,
      data: name ? { name } : undefined,
    });
    if (inviteError) {
      if (inviteError.code === "email_exists" || /already/i.test(inviteError.message || "")) {
        return jsonError("Ya existe una cuenta con ese correo, pero no tiene perfil. Revísala en Supabase.", 409);
      }
      throw inviteError;
    }

    const { data, error } = await admin
      .from("profiles")
      .upsert({ id: invited.user.id, email, name, role: ADMIN_ROLE }, { onConflict: "id" })
      .select("id, name, email, role")
      .single();
    if (error) throw error;

    await logActivity(supabase, user, { area: "usuarios", action: "invitar", description: `a ${email} como administrador` });
    return NextResponse.json({
      success: true,
      message: `Invitación enviada a ${email}. Debe elegir su contraseña desde el correo.`,
      admin: toAdminView(data),
    });
  } catch (error) {
    logError("Error invitando administrador:", error);
    return jsonError("No se pudo invitar al administrador.", 500);
  }
}
