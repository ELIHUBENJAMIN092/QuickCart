jest.mock("@/assets/assets", () => ({ assets: {} }));

const {
  applyCategories,
  categories,
  getProductSubcategories,
  matchesCategoryFilter,
} = require("../lib/categories");

describe("jerarquía de impresoras de etiquetas", () => {
  beforeEach(() => {
    applyCategories([{
      slug: "codigo-de-barras",
      name: "Código de Barras",
      description: "",
      subcategories: [
        { name: "Impresoras de etiquetas", slug: "impresoras-etiquetas" },
        { name: "Lectores", slug: "lectores" },
        { name: "Suministros", slug: "suministros" },
        { name: "Etiquetas / Nylon", slug: "suministros-etiquetas", parent: "suministros" },
      ],
    }]);
  });

  test("agrega Portátiles, Escritorio e Industriales como hijas en ese orden", () => {
    const category = categories.find((item) => item.slug === "codigo-de-barras");
    expect(category.subcategories.map((item) => item.slug)).toEqual([
      "impresoras-etiquetas",
      "portatil",
      "escritorio",
      "industrial",
      "lectores",
      "suministros",
      "suministros-etiquetas",
    ]);
    const parent = category.subcategories.find((item) => item.slug === "impresoras-etiquetas");
    expect(parent.href).toBe("/impresoras-etiquetas");
    const children = category.subcategories.filter((item) => item.parent === "impresoras-etiquetas");
    expect(children.map((item) => item.name)).toEqual(["Portátiles", "Escritorio", "Industriales"]);
    expect(children.map((item) => item.href)).toEqual([
      "/impresoras-etiquetas#portatil",
      "/impresoras-etiquetas#escritorio",
      "/impresoras-etiquetas#industrial",
    ]);
  });

  test("no ofrece los tipos como subcategoría de producto", () => {
    const category = categories.find((item) => item.slug === "codigo-de-barras");
    expect(getProductSubcategories(category).map((item) => item.slug)).not.toContain("portatil");
  });

  test("filtra impresoras por printer_type al seleccionar un tipo", () => {
    const printer = { category: "codigo-de-barras", subcategory: "impresoras-etiquetas", printer_type: "industrial" };
    expect(matchesCategoryFilter(printer, "codigo-de-barras/industrial")).toBe(true);
    expect(matchesCategoryFilter(printer, "codigo-de-barras/portatil")).toBe(false);
    expect(matchesCategoryFilter(printer, "codigo-de-barras/impresoras-etiquetas")).toBe(true);
  });
});
