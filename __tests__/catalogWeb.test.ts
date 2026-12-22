import { buildCatalogWebSettings, defaultCatalogWebSettings } from "../lib/catalogWeb";

describe("catálogo web en inicio", () => {
  it("se muestra por defecto cuando no hay configuración guardada", () => {
    expect(buildCatalogWebSettings(null)).toEqual({ enabled: true });
    expect(buildCatalogWebSettings(undefined)).toEqual(defaultCatalogWebSettings);
  });

  it("respeta el estado guardado en el panel", () => {
    expect(buildCatalogWebSettings({ enabled: true })).toEqual({ enabled: true });
    expect(buildCatalogWebSettings({ enabled: false })).toEqual({ enabled: false });
  });
});
