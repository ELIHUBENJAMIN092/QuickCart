import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import sharp from "sharp";
import { buildCatalogPages, catalogContact, formatCatalogDate } from "@/lib/catalog";
import { catalogCoverPng, catalogTrailPng } from "@/lib/catalogArtwork";
import { catalogLogoPng } from "@/lib/catalogLogo";
import { siteUrl } from "@/lib/seo";

const PAGE_W = 841.89;
const PAGE_H = 595.28;
const MARGIN = 28;
const HEADER_H = 46;
const CARD_GAP = 10;
const CARD_TOP = 58;
const CARD_H = 240;
const IMAGE_BOX = { x: 8, top: 30, width: 218, height: 78 };
const NAME_BAR_H = 20;
const QR_SIZE = 28;
const SPEC_VALUE_MAX = 72;

const hex = (value) => {
  const number = parseInt(value.slice(1), 16);
  return rgb(((number >> 16) & 255) / 255, ((number >> 8) & 255) / 255, (number & 255) / 255);
};

const COLORS = {
  ink: hex("#0B0D12"),
  header: hex("#121317"),
  white: hex("#FFFFFF"),
  muted: hex("#656A76"),
  line: hex("#E0E3EA"),
  sand: hex("#D9DDE3"),
  accent: hex("#0060E6"),
  accentLight: hex("#3BA6EF"),
  silver: hex("#C9CED8"),
  lime: hex("#8DC63F"),
  limeLight: hex("#A5DF52"),
  red: hex("#E0403B"),
  orange: hex("#F08A24"),
  charcoal: hex("#3A3A3A"),
  soft: hex("#F4F5F7"),
};

const CATEGORY_COLORS = [COLORS.accent, COLORS.lime, COLORS.red, COLORS.charcoal, COLORS.orange];

// Helvetica (WinAnsi) solo puede codificar estos caracteres; el resto se descarta.
const WIN_ANSI_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ•–—˜™š›œžŸ";

function clean(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2192/g, "->")
    .split("")
    .filter((char) => {
      const code = char.charCodeAt(0);
      return (code >= 32 && code <= 126) || (code >= 160 && code <= 255 && code !== 173) || WIN_ANSI_EXTRA.includes(char);
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

const widthOf = (font, text, size) => font.widthOfTextAtSize(text, size);

function ellipsize(line, font, size, maxWidth) {
  let value = line;
  while (value && widthOf(font, `${value}...`, size) > maxWidth) value = value.slice(0, -1);
  return `${value.trimEnd()}...`;
}

function fitLine(text, font, size, maxWidth) {
  const value = clean(text);
  return widthOf(font, value, size) <= maxWidth ? value : ellipsize(value, font, size, maxWidth);
}

function wrapText(text, font, size, maxWidth, maxLines) {
  const words = clean(text).split(" ").filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (widthOf(font, next, size) <= maxWidth) {
      current = next;
      continue;
    }
    if (current) lines.push(current);
    current = widthOf(font, word, size) > maxWidth ? fitLine(word, font, size, maxWidth) : word;
  }
  if (current) lines.push(current);

  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = ellipsize(kept[maxLines - 1], font, size, maxWidth);
  return kept;
}

function rect(page, { x, top, width, height, color, border }) {
  page.drawRectangle({
    x,
    y: PAGE_H - top - height,
    width,
    height,
    color,
    borderColor: border,
    borderWidth: border ? 0.8 : 0,
  });
}

function drawText(page, text, { x, top, size, font, color }) {
  page.drawText(text, { x, y: PAGE_H - top - size, size, font, color });
}

function drawRightText(page, text, { right, top, size, font, color }) {
  const value = clean(text);
  drawText(page, value, { x: right - widthOf(font, value, size), top, size, font, color });
}

function drawCenteredText(page, text, { center, top, size, font, color }) {
  const value = clean(text);
  drawText(page, value, { x: center - widthOf(font, value, size) / 2, top, size, font, color });
}

function drawLines(page, lines, { x, top, size, font, color, leading }) {
  lines.forEach((line, index) => drawText(page, line, { x, top: top + index * leading, size, font, color }));
}

function drawFitted(page, image, { x, top, width, height }) {
  const scale = Math.min(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  page.drawImage(image, {
    x: x + (width - drawWidth) / 2,
    y: PAGE_H - top - height + (height - drawHeight) / 2,
    width: drawWidth,
    height: drawHeight,
  });
}

// Dibuja "Etiqueta: valor" con la etiqueta en negrita y el valor en regular.
function drawSpec(page, item, { x, top, width, size, leading, fonts, color, labelColor, bullet }) {
  const separator = item.indexOf(": ");
  const label = separator > 0 ? clean(item.slice(0, separator)).replace(/[.:]$/, "") : "";
  const raw = label ? clean(item.slice(separator + 2)) : clean(item);
  const value = raw.length > SPEC_VALUE_MAX ? `${raw.slice(0, SPEC_VALUE_MAX).trimEnd()}...` : raw;
  const bold = fonts.bold;
  const regular = fonts.regular;
  const bulletWidth = 7;

  if (label) {
    const labelText = `${label}: `;
    let cursorX = x + bulletWidth;
    let cursorTop = top;
    page.drawText("-", { x, y: PAGE_H - top - size, size, font: bold, color: bullet });
    page.drawText(labelText, { x: cursorX, y: PAGE_H - cursorTop - size, size, font: bold, color: labelColor });
    cursorX += widthOf(bold, labelText, size);

    for (const word of value.split(" ")) {
      const piece = `${word} `;
      if (cursorX + widthOf(regular, piece, size) > x + width && cursorX > x + bulletWidth) {
        cursorTop += leading;
        cursorX = x + bulletWidth;
      }
      page.drawText(word, { x: cursorX, y: PAGE_H - cursorTop - size, size, font: regular, color });
      cursorX += widthOf(regular, `${word} `, size);
    }
    return cursorTop - top;
  }

  page.drawText("-", { x, y: PAGE_H - top - size, size, font: bold, color: bullet });
  drawLines(page, wrapText(value, regular, size, width - bulletWidth, 2), {
    x: x + bulletWidth,
    top,
    size,
    font: regular,
    color,
    leading,
  });
  return leading;
}

function drawSpecs(page, items, { x, top, width, size, leading, maxHeight, fonts }) {
  let cursorTop = top;
  for (const item of items) {
    if (cursorTop - top > maxHeight - leading) break;
    const height = drawSpec(page, item, {
      x,
      top: cursorTop,
      width,
      size,
      leading,
      fonts,
      color: COLORS.charcoal,
      labelColor: COLORS.ink,
      bullet: COLORS.accent,
    });
    cursorTop += height + leading;
  }
}

async function mapLimit(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

async function fetchProductImage(url) {
  if (!url) return null;
  try {
    // Algunas fichas guardan rutas relativas (/products/...) en vez de URL completa.
    const source = /^(https?:)?\/\//i.test(url) ? url : new URL(url, siteUrl).href;
    const response = await fetch(source, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    // 480 px de ancho cubre con holgura el tamaño de impresión de las fichas
    // (≈168 pt) sin inflar el archivo, pensado para compartirse por WhatsApp.
    return await sharp(buffer)
      .rotate()
      .resize({ width: 480, height: 360, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 72 })
      .toBuffer();
  } catch (error) {
    console.error("No se pudo preparar la imagen del catálogo:", url, error.message);
    return null;
  }
}

const qrPng = (url) =>
  QRCode.toBuffer(url, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 1,
    width: 240,
    color: { dark: "#0B0D12", light: "#FFFFFF" },
  });

function createImageEmbedder(pdf) {
  const cache = new Map();
  return (url) => {
    if (!url) return Promise.resolve(null);
    if (!cache.has(url)) {
      cache.set(url, fetchProductImage(url).then((bytes) => (bytes ? pdf.embedJpg(bytes) : null)));
    }
    return cache.get(url);
  };
}

async function prepareMedia(pdf, catalog, embedImage) {
  const products = catalog.categories.flatMap((group) => group.products);
  const media = await mapLimit(products, 6, async (product) => {
    const [image, qrBytes] = await Promise.all([embedImage(product.image), qrPng(product.url)]);
    return { image, qr: await pdf.embedPng(qrBytes) };
  });
  return new Map(products.map((product, index) => [product.id, media[index]]));
}

// Portada: una muestra variada, priorizando una foto por categoría.
function coverHighlights(catalog) {
  const chosen = [];
  for (const group of catalog.categories) {
    const product = group.products.find((item) => item.image);
    if (product) chosen.push(product);
  }
  const rest = catalog.categories
    .flatMap((group) => group.products)
    .filter((product) => product.image && !chosen.some((item) => item.id === product.id));
  return [...chosen, ...rest].slice(0, 6);
}

function drawTrailBand(page, trail, { top, height, width = PAGE_W }) {
  page.drawImage(trail, {
    x: 0,
    y: PAGE_H - top - height,
    width,
    height,
  });
}

function drawPageHeader(page, fonts, trail, { title, right }) {
  rect(page, { x: 0, top: 0, width: PAGE_W, height: HEADER_H, color: COLORS.header });
  drawTrailBand(page, trail, { top: 0, height: HEADER_H });

  const titleSize = 21;
  const titleWidth = Math.min(widthOf(fonts.bold, clean(title), titleSize) + 30, PAGE_W - 2 * MARGIN - 120);
  rect(page, { x: MARGIN, top: 8, width: titleWidth, height: HEADER_H - 16, color: COLORS.ink });
  drawText(page, fitLine(title, fonts.bold, titleSize, titleWidth - 20), {
    x: MARGIN + 12,
    top: 13,
    size: titleSize,
    font: fonts.bold,
    color: COLORS.white,
  });
  if (right) {
    drawRightText(page, right, { right: PAGE_W - MARGIN, top: 18, size: 9, font: fonts.regular, color: COLORS.silver });
  }
}

function drawPageFooter(page, fonts, { number, label = "Catálogo COMPEL 2026" }) {
  rect(page, { x: MARGIN, top: 552, width: PAGE_W - 2 * MARGIN, height: 0.7, color: COLORS.line });
  drawText(page, label, { x: MARGIN, top: 560, size: 7.5, font: fonts.regular, color: COLORS.muted });
  drawText(page, `${catalogContact.phones}  ·  ${catalogContact.web}`, {
    x: MARGIN + 150,
    top: 560,
    size: 7.5,
    font: fonts.regular,
    color: COLORS.muted,
  });
  drawRightText(page, String(number), { right: PAGE_W - MARGIN, top: 558, size: 9, font: fonts.bold, color: COLORS.ink });
}

function drawCover(page, fonts, catalog, media, trail, logo) {
  rect(page, { x: 0, top: 0, width: PAGE_W, height: PAGE_H, color: COLORS.ink });
  page.drawImage(trail, { x: 0, y: PAGE_H - 300, width: 390, height: 300 });
  page.drawImage(trail, { x: 0, y: 0, width: 390, height: 190, opacity: 0.6 });

  const logoWidth = 168;
  const logoHeight = (logo.height / logo.width) * logoWidth;
  page.drawImage(logo, { x: MARGIN + 8, y: PAGE_H - 50 - logoHeight, width: logoWidth, height: logoHeight });
  drawText(page, "Tecnología e identificación", { x: MARGIN + 8, top: 84, size: 8.5, font: fonts.regular, color: COLORS.silver });

  drawText(page, "Catálogo de", { x: MARGIN + 8, top: 176, size: 46, font: fonts.bold, color: COLORS.white });
  drawText(page, "productos", { x: MARGIN + 8, top: 224, size: 46, font: fonts.bold, color: COLORS.white });
  drawText(page, "2026", { x: MARGIN + 8, top: 272, size: 58, font: fonts.bold, color: COLORS.limeLight });
  drawLines(page, wrapText("Código de barras · RFID · Identificación PVC · Cómputo móvil · Identificación de pacientes", fonts.regular, 10.5, 330, 2), {
    x: MARGIN + 8,
    top: 352,
    size: 10.5,
    font: fonts.regular,
    color: COLORS.silver,
    leading: 15,
  });

  rect(page, { x: MARGIN + 8, top: 452, width: 330, height: 0.8, color: COLORS.charcoal });
  drawText(page, catalogContact.address, { x: MARGIN + 8, top: 466, size: 9, font: fonts.regular, color: COLORS.silver });
  drawText(page, catalogContact.phones, { x: MARGIN + 8, top: 481, size: 9, font: fonts.regular, color: COLORS.silver });
  drawText(page, `${catalogContact.web}  ·  ${catalogContact.email}`, { x: MARGIN + 8, top: 496, size: 9, font: fonts.bold, color: COLORS.white });
  drawText(page, `${catalog.total} productos en ${catalog.categories.length} categorías  ·  Actualizado el ${formatCatalogDate(catalog.generatedAt)}`, {
    x: MARGIN + 8,
    top: 516,
    size: 8,
    font: fonts.regular,
    color: COLORS.limeLight,
  });

  const featured = coverHighlights(catalog);
  const columns = 2;
  const rows = 3;
  const gap = 10;
  const areaX = 408;
  const areaW = PAGE_W - MARGIN - areaX;
  const areaTop = 56;
  const areaH = 452;
  const cellW = (areaW - gap) / columns;
  const cellH = (areaH - gap * (rows - 1)) / rows;

  featured.forEach((product, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = areaX + column * (cellW + gap);
    const top = areaTop + row * (cellH + gap);
    rect(page, { x, top, width: cellW, height: cellH, color: COLORS.soft });
    const image = media.get(product.id)?.image;
    if (image) drawFitted(page, image, { x: x + 8, top: top + 8, width: cellW - 16, height: cellH - 16 });
  });
}

function drawIndex(page, fonts, catalog, trail) {
  drawPageHeader(page, fonts, trail, { title: "Contenido", right: `${catalog.total} productos` });
  drawText(page, "Resumen del portafolio 2026", { x: MARGIN, top: 70, size: 24, font: fonts.bold, color: COLORS.ink });
  drawText(page, "Productos organizados por categoría, con imagen y características principales.", {
    x: MARGIN,
    top: 102,
    size: 10,
    font: fonts.regular,
    color: COLORS.muted,
  });

  catalog.categories.forEach((group, index) => {
    const top = 138 + index * 78;
    const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
    rect(page, { x: MARGIN, top, width: 44, height: 62, color });
    drawCenteredText(page, String(index + 1).padStart(2, "0"), {
      center: MARGIN + 22,
      top: top + 18,
      size: 17,
      font: fonts.bold,
      color: COLORS.white,
    });
    drawText(page, group.name, { x: MARGIN + 58, top: top + 2, size: 17, font: fonts.bold, color: COLORS.ink });
    drawLines(page, wrapText(group.description, fonts.regular, 9.5, 520, 2), {
      x: MARGIN + 58,
      top: top + 26,
      size: 9.5,
      font: fonts.regular,
      color: COLORS.muted,
      leading: 12,
    });
    drawRightText(page, `${group.products.length} productos`, { right: PAGE_W - MARGIN - 92, top: top + 8, size: 9.5, font: fonts.regular, color: COLORS.muted });
    drawRightText(page, `Pág. ${group.startPage}`, { right: PAGE_W - MARGIN, top: top + 4, size: 13, font: fonts.bold, color: COLORS.ink });
    rect(page, { x: MARGIN, top: top + 70, width: PAGE_W - 2 * MARGIN, height: 0.7, color: COLORS.line });
  });

  drawPageFooter(page, fonts, { number: 2 });
}

function drawCategoryPage(page, fonts, catalog, trail, cover, model) {
  const index = catalog.categories.indexOf(model.category);
  const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length];

  rect(page, { x: 0, top: 0, width: PAGE_W, height: PAGE_H, color: COLORS.ink });
  page.drawImage(cover, { x: 0, y: 0, width: PAGE_W, height: PAGE_H, opacity: 0.5 });
  rect(page, { x: 0, top: 0, width: PAGE_W, height: PAGE_H, color: COLORS.ink, opacity: 0.55 });

  drawText(page, `CATEGORÍA ${String(index + 1).padStart(2, "0")}`, {
    x: MARGIN + 30,
    top: 150,
    size: 10,
    font: fonts.bold,
    color: color,
  });
  drawLines(page, wrapText(model.category.name, fonts.bold, 44, 720, 2), {
    x: MARGIN + 30,
    top: 172,
    size: 44,
    font: fonts.bold,
    color: COLORS.white,
    leading: 50,
  });
  rect(page, { x: MARGIN + 30, top: 288, width: 90, height: 4, color });
  drawLines(page, wrapText(model.category.description, fonts.regular, 13, 560, 3), {
    x: MARGIN + 30,
    top: 306,
    size: 13,
    font: fonts.regular,
    color: COLORS.silver,
    leading: 19,
  });

  const subcategories = model.category.subcategories.filter((item) =>
    model.category.products.some((product) => product.subcategory === item.name)
  );
  drawText(page, "SUBCATEGORÍAS", { x: MARGIN + 30, top: 396, size: 8.5, font: fonts.bold, color: color });
  const half = Math.ceil(subcategories.length / 2);
  [subcategories.slice(0, half), subcategories.slice(half)].forEach((column, columnIndex) => {
    column.forEach((item, itemIndex) => {
      drawText(page, `-  ${fitLine(item.name, fonts.regular, 11, 290)}`, {
        x: MARGIN + 30 + columnIndex * 330,
        top: 416 + itemIndex * 19,
        size: 11,
        font: fonts.regular,
        color: COLORS.white,
      });
    });
  });

  drawText(page, `${model.category.products.length} productos  ·  páginas ${model.category.startPage}–${model.category.endPage}`, {
    x: MARGIN + 30,
    top: 530,
    size: 10,
    font: fonts.regular,
    color: COLORS.silver,
  });
}

function drawProductCard(page, fonts, product, media, color, { x, top, width, height }) {
  rect(page, { x, top, width, height, color: COLORS.white, border: COLORS.line });

  rect(page, { x, top, width, height: 24, color });
  drawCenteredText(page, product.subcategory || "COMPEL", {
    center: x + width / 2,
    top: top + 7,
    size: 10,
    font: fonts.bold,
    color: COLORS.white,
  });

  const nameTop = top + 24;
  rect(page, { x, top: nameTop, width, height: NAME_BAR_H, color: COLORS.sand });
  drawCenteredText(page, fitLine(product.name, fonts.bold, 12.5, width - 18), {
    center: x + width / 2,
    top: nameTop + 4.5,
    size: 12.5,
    font: fonts.bold,
    color: COLORS.ink,
  });

  const imageTop = nameTop + NAME_BAR_H + 6;
  const imageX = x + IMAGE_BOX.x;
  const imageWidth = IMAGE_BOX.width - QR_SIZE - 10;
  rect(page, { x: imageX, top: imageTop, width: imageWidth, height: IMAGE_BOX.height, color: COLORS.white, border: COLORS.line });
  const image = media?.image;
  if (image) {
    drawFitted(page, image, { x: imageX + 4, top: imageTop + 4, width: imageWidth - 8, height: IMAGE_BOX.height - 8 });
  } else {
    drawCenteredText(page, "Imagen no disponible", {
      center: imageX + imageWidth / 2,
      top: imageTop + IMAGE_BOX.height / 2 - 3,
      size: 7,
      font: fonts.regular,
      color: COLORS.muted,
    });
  }

  if (media?.qr) {
    const qrX = imageX + imageWidth + 10;
    const qrY = imageTop + IMAGE_BOX.height / 2 - QR_SIZE / 2;
    page.drawImage(media.qr, { x: qrX, y: PAGE_H - qrY - QR_SIZE, width: QR_SIZE, height: QR_SIZE });
  }

  const specsTop = imageTop + IMAGE_BOX.height + 10;
  drawSpecs(page, product.specs, {
    x: x + 10,
    top: specsTop,
    width: width - 20,
    size: 7.4,
    leading: 9.6,
    maxHeight: top + height - 8 - specsTop,
    fonts,
  });
}

function drawProductsPage(page, fonts, trail, model, media, catalogIndex) {
  const color = CATEGORY_COLORS[catalogIndex % CATEGORY_COLORS.length];
  drawPageHeader(page, fonts, trail, {
    title: model.category.name,
    right: `${model.category.products.length} productos`,
  });

  const cardW = (PAGE_W - 2 * MARGIN - CARD_GAP) / 2;
  model.products.forEach((product, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    drawProductCard(page, fonts, product, media.get(product.id), color, {
      x: MARGIN + column * (cardW + CARD_GAP),
      top: CARD_TOP + row * (CARD_H + CARD_GAP),
      width: cardW,
      height: CARD_H,
    });
  });

  drawPageFooter(page, fonts, { number: model.number });
}

function drawBack(page, fonts, trail, cover, logo, qr) {
  rect(page, { x: 0, top: 0, width: PAGE_W, height: PAGE_H, color: COLORS.ink });
  page.drawImage(cover, { x: 0, y: 0, width: PAGE_W, height: PAGE_H, opacity: 0.65 });
  rect(page, { x: 0, top: 0, width: PAGE_W, height: PAGE_H, color: COLORS.ink, opacity: 0.5 });
  page.drawImage(trail, { x: 0, y: 0, width: PAGE_W, height: 150, opacity: 0.8 });

  const logoWidth = 150;
  const logoHeight = (logo.height / logo.width) * logoWidth;
  page.drawImage(logo, { x: MARGIN + 8, y: PAGE_H - 56 - logoHeight, width: logoWidth, height: logoHeight });

  drawLines(page, wrapText("¿Listo para dar el siguiente paso?", fonts.bold, 34, 470, 2), {
    x: MARGIN + 8,
    top: 140,
    size: 34,
    font: fonts.bold,
    color: COLORS.white,
    leading: 40,
  });
  drawLines(
    page,
    wrapText("Te ayudamos a elegir la solución adecuada para tu operación. Para precios, stock y condiciones, consulta con nuestro equipo.", fonts.regular, 12, 430, 3),
    { x: MARGIN + 8, top: 224, size: 12, font: fonts.regular, color: COLORS.silver, leading: 18 }
  );

  const contacts = [
    ["DIRECCIÓN", catalogContact.address],
    ["TELÉFONOS", catalogContact.phones],
    ["CORREO", catalogContact.email],
    ["WEB", catalogContact.web],
  ];
  contacts.forEach(([label, value], index) => {
    const top = 300 + index * 48;
    drawText(page, label, { x: MARGIN + 8, top, size: 8, font: fonts.bold, color: COLORS.limeLight });
    drawText(page, value, { x: MARGIN + 8, top: top + 14, size: 12, font: fonts.regular, color: COLORS.white });
  });

  const qrSize = 150;
  const qrX = PAGE_W - MARGIN - 40 - qrSize;
  page.drawImage(qr, { x: qrX, y: PAGE_H - 296 - qrSize, width: qrSize, height: qrSize });
  drawRightText(page, "Catálogo en línea", { right: PAGE_W - MARGIN - 40, top: 300 + qrSize + 8, size: 11, font: fonts.bold, color: COLORS.white });
  drawRightText(page, `${siteUrl.replace(/^https?:\/\//, "")}/catalogo`, {
    right: PAGE_W - MARGIN - 40,
    top: 300 + qrSize + 24,
    size: 8.5,
    font: fonts.regular,
    color: COLORS.silver,
  });
}

export async function buildCatalogPdf(catalog) {
  const pdf = await PDFDocument.create();
  pdf.setTitle("Catálogo de productos COMPEL 2026");
  pdf.setAuthor("COMPEL");
  pdf.setSubject("Catálogo de productos por categoría");
  pdf.setCreator("COMPEL");

  const fonts = {
    regular: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
  };

  const [trailBytes, coverBytes] = await Promise.all([catalogTrailPng(), catalogCoverPng()]);
  const [trail, cover, logo] = await Promise.all([
    pdf.embedPng(trailBytes),
    pdf.embedPng(coverBytes),
    pdf.embedPng(Buffer.from(catalogLogoPng.split(",")[1], "base64")),
  ]);

  const pages = buildCatalogPages(catalog);
  const embedImage = createImageEmbedder(pdf);
  const media = await prepareMedia(pdf, catalog, embedImage);
  const highlights = await Promise.all(
    coverHighlights(catalog).map(async (product) => [product.id, await embedImage(product.image)])
  );
  const coverMedia = new Map(highlights);
  const backQr = await pdf.embedPng(await qrPng(`${siteUrl}/catalogo`));

  for (const model of pages) {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    if (model.type === "cover") drawCover(page, fonts, catalog, coverMedia, trail, logo);
    if (model.type === "index") drawIndex(page, fonts, catalog, trail);
    if (model.type === "category") drawCategoryPage(page, fonts, catalog, trail, cover, model);
    if (model.type === "products") {
      drawProductsPage(page, fonts, trail, model, media, catalog.categories.indexOf(model.category));
    }
    if (model.type === "back") drawBack(page, fonts, trail, cover, logo, backQr);
  }

  return pdf.save();
}
