jest.mock("@/assets/assets", () => ({ assets: {} }));
jest.mock("@/lib/supabase/server", () => ({ createSupabasePublicClient: jest.fn(() => ({})) }));
jest.mock("@/lib/categoryServer", () => ({ syncCategories: jest.fn(async () => {}) }));
jest.mock("@/lib/productOrder", () => ({ loadPositions: jest.fn(async () => []), sortByPosition: jest.fn((items) => items) }));
jest.mock("@/lib/productFraming", () => ({
  loadImageFramings: jest.fn(async () => new Map()),
  attachImageFramings: jest.fn((items) => items),
}));

import { buildCatalogPages, CATALOG_PRODUCTS_PER_PAGE, catalogContact, highlightSpecs } from "@/lib/catalog";

const product = (id: string) => ({ id, name: id, description: "", subcategory: "", image: "", specs: [] as string[], url: "" });

const catalog = {
  generatedAt: "2026-12-14T00:00:00.000Z",
  total: 6,
  categories: [
    {
      name: "Código de Barras",
      slug: "codigo-de-barras",
      description: "Etiquetas e impresión.",
      subcategories: [],
      products: [1, 2, 3, 4, 5].map((index) => product(`p${index}`)),
    },
    {
      name: "RFID",
      slug: "rfid",
      description: "Radiofrecuencia.",
      subcategories: [],
      products: [product("r1")],
    },
  ],
};

describe("catálogo", () => {
  it("extrae características ignorando la fila de encabezado y respetando el límite", () => {
    const specs = highlightSpecs(
      [
        {
          rows: [
            { label: "Característica", value: "Especificación" },
            { label: "Marca", value: "Zebra" },
            { label: "Resolución", value: "203 dpi" },
          ],
          items: ["Incluye batería"],
        },
      ],
      2
    );

    expect(specs).toEqual(["Marca: Zebra", "Resolución: 203 dpi"]);
  });

  it("pagina los productos de a cuatro y numera portada, índice, separadores y contraportada", () => {
    const pages = buildCatalogPages(catalog);

    const productPages = pages.filter((page) => page.type === "products");
    expect(productPages).toHaveLength(3);
    expect(productPages[0].products).toHaveLength(CATALOG_PRODUCTS_PER_PAGE);
    expect(productPages[1].products).toHaveLength(1);
    expect(productPages[2].products[0].id).toBe("r1");

    expect(pages[0].type).toBe("cover");
    expect(pages[1].type).toBe("index");
    expect(pages.at(-1)?.type).toBe("back");
    expect(pages.map((page) => page.number)).toEqual(pages.map((_, index) => index + 1));

    // Portada + índice + separador de la categoría, y luego sus fichas.
    const [barCodes, rfid] = catalog.categories;
    expect(barCodes.startPage).toBe(3);
    expect(barCodes.endPage).toBe(5);
    expect(rfid.startPage).toBe(6);
    expect(rfid.endPage).toBe(7);
  });

  it("mantiene los datos de contacto del catálogo", () => {
    expect(catalogContact.email).toBe("info@compelecuador.com");
    expect(catalogContact.phones).toContain("098 461 7873");
  });
});
