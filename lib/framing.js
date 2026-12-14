// Encuadre de imágenes (zoom y posición). Sin dependencias para poder usarlo en rutas y en componentes.
export const FRAMING_DEFAULTS = { image_zoom: 1, image_position_x: 50, image_position_y: 50 };

const toNumber = (value, fallback) =>
  value === null || value === "" || value === undefined || !Number.isFinite(Number(value)) ? fallback : Number(value);

// Normaliza el encuadre (zoom 1–3, posición 0–100 %) para guardarlo y mostrarlo igual en el panel y en la tienda.
export function normalizeFraming(source = {}) {
  return {
    image_zoom: Number(Math.min(3, Math.max(1, toNumber(source.image_zoom, 1))).toFixed(2)),
    image_position_x: Number(Math.min(100, Math.max(0, toNumber(source.image_position_x, 50))).toFixed(1)),
    image_position_y: Number(Math.min(100, Math.max(0, toNumber(source.image_position_y, 50))).toFixed(1)),
  };
}

// Posición de la imagen dentro del marco (object-position).
export function framingPosition(framing) {
  const { image_position_x, image_position_y } = normalizeFraming(framing);
  return { objectPosition: `${image_position_x}% ${image_position_y}%` };
}

// Zoom alrededor de la misma posición (transform). Úsalo en un contenedor si la imagen ya tiene otra transformación.
export function framingScale(framing) {
  const { image_zoom, image_position_x, image_position_y } = normalizeFraming(framing);
  return { transform: `scale(${image_zoom})`, transformOrigin: `${image_position_x}% ${image_position_y}%` };
}

export function framingStyle(slide) {
  return { ...framingPosition(slide), ...framingScale(slide) };
}
