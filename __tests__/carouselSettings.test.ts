import { buildCarouselSettings, isValidSlideSeconds, normalizeSlideSeconds } from "../lib/carouselSettings";

describe("tiempo entre diapositivas", () => {
  it("usa 6 segundos cuando no hay un valor guardado", () => {
    expect(buildCarouselSettings(null)).toEqual({ slideSeconds: 6 });
    expect(normalizeSlideSeconds(undefined)).toBe(6);
  });

  it("acepta solo valores entre 2 y 30 segundos", () => {
    expect(isValidSlideSeconds(2)).toBe(true);
    expect(isValidSlideSeconds(30)).toBe(true);
    expect(isValidSlideSeconds(1.5)).toBe(false);
    expect(isValidSlideSeconds(31)).toBe(false);
    expect(isValidSlideSeconds("")).toBe(false);
    expect(isValidSlideSeconds("abc")).toBe(false);
  });

  it("redondea a medios segundos", () => {
    expect(normalizeSlideSeconds(4.2)).toBe(4);
    expect(normalizeSlideSeconds("7.7")).toBe(7.5);
    expect(buildCarouselSettings({ slide_seconds: "10.0" })).toEqual({ slideSeconds: 10 });
  });
});
