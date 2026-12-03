import { buildServiceMessage } from "../lib/serviceMessage";

const fullMessage = {
  label: "Solicitud de reparación",
  name: "Juan Pérez",
  phone: "098 461 7873",
  equipment: "Zebra ZD421",
  invoice: "001-001-000123",
};

describe("servicio técnico por WhatsApp", () => {
  test("incluye los datos del cliente en negrita con viñetas", () => {
    const message = buildServiceMessage(fullMessage);

    expect(message).toContain("*Solicitud de reparación*");
    expect(message).toContain("*Requiero servicio técnico, ¿pueden ayudarme?*");
    expect(message).toContain("*Te adjunto mi factura de compra.*");
    expect(message).toContain("• Nombre: *Juan Pérez*.");
    expect(message).toContain("• Teléfono: *098 461 7873*.");
    expect(message).toContain("• Equipo: *Zebra ZD421*.");
    expect(message).toContain("• Factura N.º: *001-001-000123*.");
  });

  test("omite los campos opcionales vacíos", () => {
    const message = buildServiceMessage({ ...fullMessage, equipment: "", invoice: "" });

    expect(message).not.toContain("Equipo:");
    expect(message).not.toContain("Factura N.º:");
    expect(message).toContain("• Teléfono: *098 461 7873*.");
  });

  test("no contiene emojis", () => {
    const message = buildServiceMessage(fullMessage);

    expect(message).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
