import { getEffectiveUnitPrice, hasActiveOffer } from "@/lib/pricing";
import { specificationsToText } from "@/lib/specsText";

const MAX_DESCRIPTION_LENGTH = 700;

function truncateDescription(description) {
  if (description.length <= MAX_DESCRIPTION_LENGTH) return description;

  const cut = description.slice(0, MAX_DESCRIPTION_LENGTH).trimEnd();
  const lastSpace = cut.lastIndexOf(" ");
  const safeCut = lastSpace >= MAX_DESCRIPTION_LENGTH * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${safeCut.trimEnd()}…`;
}

export function formatSharePrice(product, currency = "$") {
  const amount = getEffectiveUnitPrice(product);
  if (!Number.isFinite(amount) || amount <= 0) return "";

  return `${currency || "$"}${amount.toLocaleString("es-EC", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function buildProductShareText(
  product,
  { canShop = false, currency = "$", url = "", category = "" } = {},
) {
  if (!product) return "";

  const blocks = [`*${String(product.name || "Producto").trim()}*`];

  if (category) blocks.push(`Categoría: ${category}`);

  const description = String(product.description || "").trim();
  if (description) blocks.push(truncateDescription(description));

  const specifications = specificationsToText(product.specifications).trim();
  if (specifications) blocks.push(`*Características:*\n${specifications}`);

  // El precio solo se incluye a quien puede verlo en la tienda (usuarios con
  // sesión y comercio habilitado), igual que en la página del producto.
  if (canShop) {
    const price = formatSharePrice(product, currency);
    if (price) {
      const before = hasActiveOffer(product)
        ? formatSharePrice({ price: product.price, offerPrice: null }, currency)
        : "";
      blocks.push(before && before !== price ? `*Precio:* ${price} (antes ${before})` : `*Precio:* ${price}`);
    }
  }

  if (url) blocks.push(`Ver producto: ${url}`);

  return blocks.join("\n\n");
}
