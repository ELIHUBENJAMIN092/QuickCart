import { normalizeFraming } from "@/lib/framing";

// Devuelve { [productId]: { [imageUrl]: encuadre } }. Si la tabla aún no existe, devuelve {} y la tienda usa el encuadre por defecto.
export async function loadImageFramings(supabase, productId = null) {
  try {
    let query = supabase.from("product_image_framings").select("product_id, image_url, image_zoom, image_position_x, image_position_y");
    if (productId) query = query.eq("product_id", productId);
    const { data, error } = await query;
    if (error) throw error;

    const framings = {};
    for (const row of data) {
      (framings[row.product_id] ||= {})[row.image_url] = normalizeFraming(row);
    }
    return framings;
  } catch {
    return {};
  }
}

// Añade `image_framings` (alineado con `image`) a cada producto ya mapeado.
export function attachImageFramings(products, framings = {}) {
  return products.map((product) => ({
    ...product,
    image_framings: (product.image_urls || []).map((url) => normalizeFraming(framings[product._id]?.[url])),
  }));
}

export function imageFramingRows(productId, imageUrls, framings = []) {
  return imageUrls.map((url, index) => ({
    product_id: productId,
    image_url: url,
    ...normalizeFraming(framings[index]),
    updated_at: new Date().toISOString(),
  }));
}
