import { buildSlides } from "../lib/carousel";
import { validateSlideBody } from "../lib/carouselServer";

jest.mock("@/assets/assets", () => ({ assets: {} }), { virtual: true });

const CONTACT_ID = "28517ab3-936e-4c6c-9368-583e91162028";
const validBody = {
  category: "codigo-de-barras",
  eyebrow: "Productos Zebra",
  title: "Todo en productos Zebra",
  description: "Distribuidores certificados y autorizados",
  primary_label: "Ver código de barras",
  secondary_label: "Hablar con un asesor",
};

describe("contacto de WhatsApp en el carrusel", () => {
  it("adjunta el contacto elegido a la diapositiva", () => {
    const slides = buildSlides(
      [{ position: 1, ...validBody, secondary_contact_id: CONTACT_ID }],
      [{ id: CONTACT_ID, name: "Carolina", phone: "0984617873" }]
    );

    expect(slides[0].secondary_contact_id).toBe(CONTACT_ID);
    expect(slides[0].secondary_contact).toEqual({
      id: CONTACT_ID,
      name: "Carolina",
      phone: "0984617873",
    });
  });

  it("no inventa contacto si el id guardado ya no existe", () => {
    const slides = buildSlides([
      { position: 1, ...validBody, secondary_contact_id: "a5a9fe83-a257-4ce0-847a-21131e0b3a2b" },
    ], []);

    expect(slides[0].secondary_contact).toBeNull();
  });

  it("acepta un contacto válido o vacío y rechaza ids inválidos", () => {
    expect(validateSlideBody({ ...validBody, secondary_contact_id: CONTACT_ID }).values.secondary_contact_id).toBe(CONTACT_ID);
    expect(validateSlideBody({ ...validBody, secondary_contact_id: "" }).values.secondary_contact_id).toBeNull();
    expect(validateSlideBody({ ...validBody, secondary_contact_id: "no-es-un-contacto" }).error).toMatch(/contacto/i);
  });
});
