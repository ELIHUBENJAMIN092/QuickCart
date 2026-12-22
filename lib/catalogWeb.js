// Ajustes del catálogo web visible en la página de inicio.
// enabled = true muestra el bloque del Catálogo COMPEL 2026 con "Ver catálogo" y "Descargar PDF".
export const defaultCatalogWebSettings = { enabled: true };

export function buildCatalogWebSettings(row) {
  return { enabled: row?.enabled !== false };
}
