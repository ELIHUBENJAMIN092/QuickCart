import { NextResponse } from "next/server";
import { createPaymentLink, DeunaError, isDeunaConfigured } from "@/lib/deuna";
import { logError } from "@/lib/logger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedSupabase } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

const QR_VALIDITY_MS = 15 * 60 * 1000;
const REUSE_MARGIN_MS = 60 * 1000;

function parseAddress(value) {
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return {};
    }
  }
  return value && typeof value === "object" ? value : {};
}

export async function POST(request) {
  const { supabase, user } = await getAuthenticatedSupabase(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Inicia sesión para pagar." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const orderId = body?.orderId;
  if (!isUuid(orderId)) {
    return NextResponse.json({ success: false, message: "Identificador de orden inválido." }, { status: 400 });
  }

  try {
    const { data: order, error: readError } = await supabase
      .from("orders")
      .select("id, amount, is_paid, payment_link, payment_expires_at, address, order_items(product_id, product_name, product_image, unit_price, quantity)")
      .eq("id", orderId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (readError) throw readError;
    if (!order) {
      return NextResponse.json({ success: false, message: "Orden no encontrada." }, { status: 404 });
    }
    if (order.is_paid) {
      return NextResponse.json({ success: false, paid: true, message: "Esta orden ya fue pagada." }, { status: 409 });
    }

    const amount = Number(order.amount);
    const existingExpiry = order.payment_expires_at ? new Date(order.payment_expires_at) : null;
    if (order.payment_link && existingExpiry && existingExpiry.getTime() - Date.now() > REUSE_MARGIN_MS) {
      return NextResponse.json({
        success: true,
        orderId: order.id,
        amount,
        paymentLink: order.payment_link,
        expiresAt: existingExpiry.toISOString(),
      });
    }

    if (!isDeunaConfigured()) {
      return NextResponse.json({ success: false, message: "El pago con Deuna no está configurado." }, { status: 503 });
    }

    const address = parseAddress(order.address);
    const email = typeof address.email === "string" && address.email ? address.email : user.email;
    const expiresAt = new Date(Date.now() + QR_VALIDITY_MS);
    const returnUrl = `${new URL(request.url).origin}/pago/${order.id}`;
    const payment = await createPaymentLink({ order: { ...order, amount }, email, returnUrl, expiresAt });

    const admin = createSupabaseAdminClient();
    const { error: updateError } = await admin
      .from("orders")
      .update({
        payment_provider: "deuna",
        provider_order_token: payment.token,
        payment_link: payment.paymentLink,
        payment_expires_at: expiresAt.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id)
      .eq("user_id", user.id)
      .eq("is_paid", false);
    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amount,
      paymentLink: payment.paymentLink,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof DeunaError) {
      logError("No se pudo crear el enlace de pago de Deuna:", error);
      return NextResponse.json(
        { success: false, message: "No se pudo generar el código QR de Deuna. Intenta de nuevo en unos segundos." },
        { status: 502 }
      );
    }
    logError("Error creando el pago con Deuna:", error);
    return NextResponse.json({ success: false, message: "No se pudo preparar el pago." }, { status: 500 });
  }
}
