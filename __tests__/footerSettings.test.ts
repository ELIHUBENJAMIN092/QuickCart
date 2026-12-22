import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_PRIVACY_PDF_URL,
  buildFooterSettings,
  defaultFooterSettings,
  normalizeFooterYear,
  privacyPdfUrl,
} from "../lib/footerSettings";
import { compressPdfBytes } from "../lib/pdfCompress";

describe("pie de página y política de privacidad", () => {
  it("usa el año actual y los textos por defecto cuando no hay configuración", () => {
    const settings = buildFooterSettings(null);
    expect(settings.year).toBe(new Date().getFullYear());
    expect(settings.copyright_text).toBe(defaultFooterSettings.copyright_text);
    expect(settings.note_text).toBe(defaultFooterSettings.note_text);
    expect(privacyPdfUrl(settings)).toBe(DEFAULT_PRIVACY_PDF_URL);
  });

  it("acepta año, textos y PDF personalizados", () => {
    const settings = buildFooterSettings({
      year: 2027,
      copyright_text: "COMPEL · Todos los derechos reservados.",
      note_text: "Nuevo texto de condiciones.",
      privacy_pdf_url: "https://example.supabase.co/storage/v1/object/public/product-media/a.pdf",
      privacy_pdf_name: "Politica.pdf",
      privacy_pdf_original_bytes: 2048,
      privacy_pdf_final_bytes: 1024,
    });
    expect(settings.year).toBe(2027);
    expect(settings.copyright_text).toBe("COMPEL · Todos los derechos reservados.");
    expect(settings.note_text).toBe("Nuevo texto de condiciones.");
    expect(privacyPdfUrl(settings)).toContain("a.pdf");
    expect(settings.privacy_pdf_final_bytes).toBe(1024);
  });

  it("valida el rango del año", () => {
    expect(normalizeFooterYear("2028")).toBe(2028);
    expect(normalizeFooterYear(1999, 2026)).toBe(2026);
    expect(normalizeFooterYear("abc", 2026)).toBe(2026);
  });

  it("comprime un PDF válido y rechaza archivos que no son PDF", async () => {
    const input = fs.readFileSync(path.join(process.cwd(), "public/docs/Politica-de-Privacidad-COMPEL.pdf"));
    const result = await compressPdfBytes(input);
    expect(result.finalBytes).toBeLessThanOrEqual(input.length);
    expect(result.bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");

    await expect(compressPdfBytes(Buffer.from("esto no es un pdf"))).rejects.toThrow();
  });
});
