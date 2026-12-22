import { cleanVersion, extractPageAssets, formatBytes, formatMs } from "../lib/pageDetails";

describe("detalles de la página", () => {
  it("formatea pesos en B, KB y MB", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(1536 * 1024)).toBe("1.5 MB");
  });

  it("formatea tiempos en milisegundos y segundos", () => {
    expect(formatMs(0)).toBe("0 ms");
    expect(formatMs(850)).toBe("850 ms");
    expect(formatMs(1500)).toBe("1.50 s");
    expect(formatMs(undefined)).toBe("—");
  });

  it("extrae solo los scripts y estilos estáticos de Next", () => {
    const html = `
      <script src="/_next/static/chunks/app.js?dpl=1"></script>
      <script src="/_next/static/chunks/app.js?dpl=1"></script>
      <link rel="stylesheet" href="/_next/static/css/app.css" />
      <script src="https://www.googletagmanager.com/gtag/js"></script>
      <img src="/logo.png" />
    `;
    expect(extractPageAssets(html)).toEqual([
      "/_next/static/chunks/app.js?dpl=1",
      "/_next/static/css/app.css",
    ]);
  });

  it("limpia rangos de versión de package.json", () => {
    expect(cleanVersion("^15.5.29")).toBe("15.5.29");
    expect(cleanVersion("~3.4.1")).toBe("3.4.1");
    expect(cleanVersion("")).toBe("");
  });
});
