// Ajustes del pie de página y PDF de política de privacidad.
export const DEFAULT_PRIVACY_PDF_URL = "/docs/Politica-de-Privacidad-COMPEL.pdf";

export const FOOTER_LIMITS = {
  copyright_text: 200,
  note_text: 300,
};

export const defaultFooterSettings = {
  year: 2026,
  copyright_text: "COMPEL · Tecnología e identificación en Ecuador. Todos los derechos reservados.",
  note_text: "Pago contra entrega y confirmación manual · Consulta condiciones con nuestro equipo.",
  privacy_pdf_url: "",
  privacy_pdf_name: "",
  privacy_pdf_original_bytes: 0,
  privacy_pdf_final_bytes: 0,
};

export function normalizeFooterYear(value, fallback = new Date().getFullYear()) {
  const year = Number(value);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return fallback;
  return year;
}

export function buildFooterSettings(row) {
  if (!row) {
    return { ...defaultFooterSettings, year: new Date().getFullYear() };
  }
  return {
    ...defaultFooterSettings,
    ...row,
    year: normalizeFooterYear(row.year),
    copyright_text: row.copyright_text ?? defaultFooterSettings.copyright_text,
    note_text: row.note_text ?? defaultFooterSettings.note_text,
    privacy_pdf_url: row.privacy_pdf_url || "",
    privacy_pdf_name: row.privacy_pdf_name || "",
    privacy_pdf_original_bytes: Number(row.privacy_pdf_original_bytes) || 0,
    privacy_pdf_final_bytes: Number(row.privacy_pdf_final_bytes) || 0,
  };
}

export function privacyPdfUrl(settings) {
  return settings?.privacy_pdf_url || DEFAULT_PRIVACY_PDF_URL;
}
