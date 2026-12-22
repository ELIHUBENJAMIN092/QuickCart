import { unstable_cache } from "next/cache";
import { buildCatalogWebSettings } from "@/lib/catalogWeb";
import { createSupabasePublicClient } from "@/lib/supabase/server";

// Carga los ajustes del catálogo web en el servidor. La API del admin invalida
// la caché con el tag "catalog-web" cuando se guarda.
export const getCatalogWebSettings = unstable_cache(
  async () => {
    try {
      const supabase = createSupabasePublicClient();
      const { data, error } = await supabase
        .from("catalog_web_settings")
        .select("enabled")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      return buildCatalogWebSettings(data);
    } catch {
      return buildCatalogWebSettings(null);
    }
  },
  ["catalog-web-settings"],
  { revalidate: 3600, tags: ["catalog-web"] }
);
