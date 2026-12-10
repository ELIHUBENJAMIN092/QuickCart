export function buildProductInquiryMessage(name) {
  return `Hola estoy interesado en este producto "${String(name || "").trim()}" me puedes ayudar con más información.`;
}
