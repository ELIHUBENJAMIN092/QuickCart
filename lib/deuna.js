// Cliente servidor de Deuna (Banco Pichincha). Usa la clave privada: nunca importar en componentes cliente.
const DEFAULT_API_URL = "https://api.sandbox.deuna.io";
const REQUEST_TIMEOUT_MS = 15000;
const CURRENCY = "USD";
const PAID_STATUSES = ["succeeded", "approved", "paid"];
const FAILED_STATUSES = ["failed", "rejected", "declined", "canceled", "cancelled"];

export class DeunaError extends Error {}

function getConfig() {
  const apiKey = process.env.DEUNA_PRIVATE_API_KEY;
  if (!apiKey) throw new DeunaError("Falta configurar DEUNA_PRIVATE_API_KEY.");

  return {
    apiUrl: (process.env.DEUNA_API_URL || DEFAULT_API_URL).replace(/\/$/, ""),
    apiKey,
    storeCode: process.env.DEUNA_STORE_CODE || "all",
  };
}

export function isDeunaConfigured() {
  return Boolean(process.env.DEUNA_PRIVATE_API_KEY);
}

async function deunaRequest(path, { method = "GET", body } = {}) {
  const { apiUrl, apiKey } = getConfig();
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers: {
      "X-Api-Key": apiKey,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new DeunaError(`Deuna respondió ${response.status}: ${data?.message || data?.error || "sin detalle"}`);
  }
  return data;
}

const toCents = (value) => Math.round(Number(value) * 100);

// El total de la orden (con IVA) viene de la base de datos; los productos se envían sin IVA
// y la diferencia se informa como impuesto para que Deuna muestre el mismo monto.
export async function createPaymentLink({ order, email, returnUrl, expiresAt }) {
  const { storeCode } = getConfig();
  const totalCents = toCents(order.amount);
  const items = (order.order_items || []).map((item) => {
    const unitCents = toCents(item.unit_price);
    const itemId = String(item.product_id || item.product_name);
    return {
      id: itemId,
      name: item.product_name,
      description: item.product_name,
      type: "physical",
      category: "general",
      quantity: item.quantity,
      unit_price: { amount: unitCents, currency: CURRENCY, currency_symbol: "$" },
      total_amount: { amount: unitCents * item.quantity, currency: CURRENCY, currency_symbol: "$" },
      ...(String(item.product_image || "").startsWith("https://") ? { image_url: item.product_image } : {}),
    };
  });

  const itemsTotalCents = items.reduce((sum, item) => sum + item.total_amount.amount, 0);
  const taxCents = totalCents - itemsTotalCents;
  if (!items.length || taxCents < 0) {
    throw new DeunaError("El total de la orden no coincide con sus productos.");
  }

  const data = await deunaRequest("/merchants/orders", {
    method: "POST",
    body: {
      order_type: "PAYMENT_LINK",
      payer_info: { email },
      order: {
        order_id: `${order.id}-${Date.now().toString(36)}`,
        store_code: storeCode,
        currency: CURRENCY,
        items_total_amount: itemsTotalCents,
        total_tax_amount: taxCents,
        sub_total: itemsTotalCents + taxCents,
        total_amount: totalCents,
        items,
        payer_info: { email },
        billing_address: { country: "EC", country_code: "EC", email },
        redirect_urls: {
          success: returnUrl,
          pending: returnUrl,
          error: returnUrl,
          fallback: returnUrl,
          close: returnUrl,
        },
        include_payment_options: [{ payment_method: "voucher", processors: ["deuna_wallet"] }],
      },
      configuration: {
        expires_at: expiresAt.toISOString(),
        payment_link_name: `Orden ${String(order.id).slice(0, 8).toUpperCase()}`,
      },
      checkout_modules: [],
    },
  });

  const paymentLink = data?.order?.payment_link;
  if (!data?.token || !paymentLink) {
    throw new DeunaError("Deuna no devolvió el enlace de pago.");
  }
  return { token: data.token, paymentLink };
}

export async function getPaymentStatus(token) {
  const data = await deunaRequest(`/merchants/orders/${encodeURIComponent(token)}`);
  const order = data?.order || {};
  const status = String(order.status || "").toLowerCase();
  const reference = order.payment?.data?.id || order.payment?.data?.external_transaction_id || token;

  if (PAID_STATUSES.includes(status)) return { state: "paid", reference };
  if (FAILED_STATUSES.includes(status)) return { state: "failed" };
  return { state: "pending" };
}
