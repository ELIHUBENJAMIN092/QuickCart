import { NextResponse } from "next/server";
import { createSupabasePublicClient, getAuthenticatedSupabase } from "@/lib/supabase/server";
import { mapProduct } from "@/lib/supabase/records";
import { loadPositions, sortByPosition } from "@/lib/productOrder";
import { attachImageFramings, loadImageFramings } from "@/lib/productFraming";

export async function GET(request) {
  try {
    const { supabase: authenticatedClient, user } = await getAuthenticatedSupabase(request);
    const supabase = user ? authenticatedClient : createSupabasePublicClient();
    const { data, error } = await supabase.rpc("storefront_products");
    if (error) throw error;

    const positions = await loadPositions(supabase);
    const framings = await loadImageFramings(supabase);
    const products = sortByPosition(attachImageFramings(data.map(mapProduct), framings), positions);
    // La compresión la gestiona la plataforma (Vercel/Next). Comprimir aquí
    // provoca una doble compresión y el navegador no puede leer el JSON.
    return NextResponse.json(
      { success: true, products },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Error cargando productos:", error);
    return NextResponse.json(
      { success: false, message: "No se pudo cargar el catálogo." },
      { status: 500 }
    );
  }
}
