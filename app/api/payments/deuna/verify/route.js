import { NextResponse } from "next/server";
import { getPaymentStatus } from "@/lib/deuna";
import { logError } from "@/lib/logger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export async function POST(request) {
  const { supabase, user } = await getAuthenticatedSupabase(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Inicia sesión para verificar tu pago." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const orderId = body?.orderId;
  if (!isUuid(orderId)) {
    return NextResponse.json({ success: false, message: "Identificador de orden inválido." }, { status: 400 });
  }

  try {
    const { data: order, error: readError } = await supabase
      .from("orders")
      .select("id, status, is_paid, provider_order_token, payment_expires_at")
      .eq("id", orderId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (readError) throw readError;
    if (!order) {
      return NextResponse.json({ success: false, message: "Orden no encontrada." }, { status: 404 });
    }
    if (order.is_paid) {
      return NextResponse.json({ success: true, paid: true, status: "paid" });
    }
    if (!order.provider_order_token) {
      return NextResponse.json({ success: true, paid: false, status: "not_created" });
    }

    let result;
    try {
      result = await getPaymentStatus(order.provider_order_token);
    } catch (error) {
      // Un fallo puntual de Deuna no debe cortar el sondeo: el cliente reintenta.
      logError("No se pudo consultar el estado del pago en Deuna:", error);
      return NextResponse.json({ success: true, paid: false, status: "unknown" });
    }

    if (result.state === "paid") {
      const admin = createSupabaseAdminClient();
      const now = new Date().toISOString();
      const { data: updated, error: updateError } = await admin
        .from("orders")
        .update({
          is_paid: true,
          status: "paid",
          paid_at: now,
          payment_ref: result.reference,
          updated_at: now,
        })
        .eq("id", order.id)
        .eq("is_paid", false)
        .select("id")
        .maybeSingle();
      if (updateError) throw updateError;

      if (updated) {
        try {
          await admin.from("order_payment_events").insert({
            order_id: order.id,
            actor: null,
            previous_status: order.status || "pending",
            new_status: "paid",
            payment_ref: result.reference,
          });
        } catch (auditError) {
          console.error("No se pudo registrar el evento de pago de Deuna:", auditError.message);
        }
      }

      return NextResponse.json({ success: true, paid: true, status: "paid" });
    }

    if (result.state === "failed") {
      return NextResponse.json({ success: true, paid: false, status: "failed" });
    }

    const expired = order.payment_expires_at && new Date(order.payment_expires_at).getTime() <= Date.now();
    return NextResponse.json({ success: true, paid: false, status: expired ? "expired" : "pending" });
  } catch (error) {
    logError("Error verificando el pago con Deuna:", error);
    return NextResponse.json({ success: false, message: "No se pudo verificar el pago." }, { status: 500 });
  }
}
