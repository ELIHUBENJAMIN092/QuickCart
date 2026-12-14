// Tiempo que cada diapositiva permanece en pantalla (segundos). Sin dependencias para usarlo en rutas y en componentes.
export const SLIDE_SECONDS = { default: 6, min: 2, max: 30 };

export function isValidSlideSeconds(value) {
  const number = Number(value);
  return value !== null && value !== "" && value !== undefined && Number.isFinite(number) && number >= SLIDE_SECONDS.min && number <= SLIDE_SECONDS.max;
}

// Redondea a medios segundos, que es la precisión que acepta el administrador.
export function normalizeSlideSeconds(value) {
  if (!isValidSlideSeconds(value)) return SLIDE_SECONDS.default;
  return Math.round(Number(value) * 2) / 2;
}

export function buildCarouselSettings(row) {
  return { slideSeconds: normalizeSlideSeconds(row?.slide_seconds) };
}

export async function loadCarouselSettings(supabase) {
  try {
    const { data, error } = await supabase.from("carousel_settings").select("slide_seconds").eq("id", 1).maybeSingle();
    if (error) throw error;
    return buildCarouselSettings(data);
  } catch {
    return buildCarouselSettings(null);
  }
}
