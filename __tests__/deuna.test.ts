import { createPaymentLink, DeunaError, getPaymentStatus } from "../lib/deuna";

const order = {
  id: "9b1d7f3e-2c4a-4f8e-9d6b-1a2b3c4d5e6f",
  amount: 115,
  order_items: [
    { product_id: "p1", product_name: "Lector", product_image: "https://cdn.example.com/a.png", unit_price: 50, quantity: 2 },
  ],
};

describe("deuna client", () => {
  const originalEnv = process.env;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    process.env = { ...originalEnv, DEUNA_PRIVATE_API_KEY: "test-private", DEUNA_API_URL: "https://api.sandbox.deuna.io" };
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  test("sends the order in cents with the tax as the difference from the stored total", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ token: "tok-1", order: { payment_link: "https://pay.example/tok-1" } }),
    });
    const expiresAt = new Date("2026-12-03T12:15:00.000Z");

    const result = await createPaymentLink({
      order,
      email: "cliente@example.com",
      returnUrl: "https://tienda.example/pago/9b1d",
      expiresAt,
    });

    expect(result).toEqual({ token: "tok-1", paymentLink: "https://pay.example/tok-1" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.sandbox.deuna.io/merchants/orders");
    expect(init.headers["X-Api-Key"]).toBe("test-private");

    const body = JSON.parse(init.body);
    expect(body.order_type).toBe("PAYMENT_LINK");
    expect(body.order.items_total_amount).toBe(10000);
    expect(body.order.total_tax_amount).toBe(1500);
    expect(body.order.total_amount).toBe(11500);
    expect(body.order.items[0].image_url).toBe("https://cdn.example.com/a.png");
    expect(body.order.include_payment_options).toEqual([{ payment_method: "voucher", processors: ["deuna_wallet"] }]);
    expect(body.configuration.expires_at).toBe("2026-12-03T12:15:00.000Z");
  });

  test("rejects an order whose stored total is lower than its products", async () => {
    await expect(
      createPaymentLink({
        order: { ...order, amount: 50 },
        email: "cliente@example.com",
        returnUrl: "https://tienda.example/pago/x",
        expiresAt: new Date(),
      })
    ).rejects.toBeInstanceOf(DeunaError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("fails clearly when the private key is missing", async () => {
    delete process.env.DEUNA_PRIVATE_API_KEY;
    await expect(getPaymentStatus("tok-1")).rejects.toThrow("DEUNA_PRIVATE_API_KEY");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each([
    ["succeeded", { state: "paid", reference: "txn-9" }],
    ["failed", { state: "failed" }],
    ["pending", { state: "pending" }],
  ])("maps Deuna status %s", async (status, expected) => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ order: { status, payment: { data: { id: "txn-9" } } } }),
    });
    await expect(getPaymentStatus("tok-1")).resolves.toEqual(expected);
  });
});
