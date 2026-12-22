import { unstable_cache } from "next/cache";
import { buildFooterSettings } from "@/lib/footerSettings";
import { createSupabasePublicClient } from "@/lib/supabase/server";

// Carga los ajustes del pie de página. La API del admin invalida la caché con
// el tag "footer-settings" al guardar textos o subir el PDF de privacidad.
export const getFooterSettings = unstable_cache(
  async () => {
    try {
      const supabase = createSupabasePublicClient();
      const { data, error } = await supabase
        .from("site_footer_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      return buildFooterSettings(data);
    } catch {
      return buildFooterSettings(null);
    }
  },
  ["footer-settings"],
  { revalidate: 3600, tags: ["footer-settings"] }
);
