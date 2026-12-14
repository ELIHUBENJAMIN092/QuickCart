import { attachImageFramings, imageFramingRows } from "../lib/productFraming";

describe("encuadre de imágenes de producto", () => {
  const url1 = "https://cdn.example.com/a.webp";
  const url2 = "https://cdn.example.com/b.webp";

  it("alinea el encuadre de cada foto con su URL aunque falten algunos encuadres", () => {
    const [product] = attachImageFramings(
      [{ _id: "p1", image: [url2, url1], image_urls: [url2, url1] }],
      { p1: { [url1]: { image_zoom: 2, image_position_x: 20, image_position_y: 80 } } }
    );

    expect(product.image_framings).toEqual([
      { image_zoom: 1, image_position_x: 50, image_position_y: 50 },
      { image_zoom: 2, image_position_x: 20, image_position_y: 80 },
    ]);
  });

  it("genera una fila por imagen con el encuadre normalizado", () => {
    const rows = imageFramingRows("p1", [url1, url2], [{ image_zoom: 9, image_position_x: 10 }]);

    expect(rows).toEqual([
      expect.objectContaining({ product_id: "p1", image_url: url1, image_zoom: 3, image_position_x: 10, image_position_y: 50 }),
      expect.objectContaining({ product_id: "p1", image_url: url2, image_zoom: 1, image_position_x: 50, image_position_y: 50 }),
    ]);
  });
});
