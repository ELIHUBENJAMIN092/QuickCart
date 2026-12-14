import { framingStyle, normalizeFraming } from "../lib/carousel";

jest.mock("@/assets/assets", () => ({ assets: {} }), { virtual: true });

describe("encuadre del carrusel", () => {
  it("usa valores por defecto cuando no hay encuadre guardado", () => {
    expect(normalizeFraming({})).toEqual({ image_zoom: 1, image_position_x: 50, image_position_y: 50 });
    expect(normalizeFraming({ image_zoom: null, image_position_x: "", image_position_y: undefined })).toEqual({
      image_zoom: 1,
      image_position_x: 50,
      image_position_y: 50,
    });
  });

  it("limita el zoom entre 1 y 3 y la posición entre 0 y 100", () => {
    expect(normalizeFraming({ image_zoom: 9, image_position_x: -20, image_position_y: 140 })).toEqual({
      image_zoom: 3,
      image_position_x: 0,
      image_position_y: 100,
    });
    expect(normalizeFraming({ image_zoom: 0.2 }).image_zoom).toBe(1);
  });

  it("genera el estilo de posición y zoom que usa la tienda", () => {
    expect(framingStyle({ image_zoom: "1.5", image_position_x: 30, image_position_y: 72.25 })).toEqual({
      objectPosition: "30% 72.3%",
      transformOrigin: "30% 72.3%",
      transform: "scale(1.5)",
    });
  });
});
