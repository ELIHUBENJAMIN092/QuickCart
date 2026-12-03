import { formatContactPhone } from "./contacts";

// Sin emojis: en algunos canales de WhatsApp llegan como "�". Se usan viñetas y negritas.
export function buildServiceMessage({ label, name, phone, equipment, invoice }) {
  const lines = [
    `*${label}*`,
    "",
    "¡Hola! *Requiero servicio técnico, ¿pueden ayudarme?*",
    "",
    "*Te adjunto mi factura de compra.*",
    "",
    "*Mis datos:*",
    `• Nombre: *${name}*.`,
    `• Teléfono: *${formatContactPhone(phone)}*.`,
  ];
  if (equipment) lines.push(`• Equipo: *${equipment}*.`);
  if (invoice) lines.push(`• Factura N.º: *${invoice}*.`);
  lines.push("", "Quedo atento a su respuesta. ¡Muchas gracias!");
  return lines.join("\n");
}
