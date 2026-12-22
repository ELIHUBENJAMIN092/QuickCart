import { unstable_cache } from "next/cache";
import { buildSlides } from "@/lib/carousel";
import { buildContacts } from "@/lib/contacts";
import { buildCertifications, defaultCertifications } from "@/lib/certifications";
import { buildCarouselSettings, loadCarouselSettings } from "@/lib/carouselSettings";
import { createSupabasePublicClient } from "@/lib/supabase/server";

// Carga en el servidor las diapositivas y los sellos del inicio para que el
// primer render ya muestre las imágenes correctas. Las APIs del admin invalidan
// el tag "home-carousel" cuando cambia el contenido.
export const getHomeCarousel = unstable_cache(
  async () => {
    try {
      const supabase = createSupabasePublicClient();
      const [slidesResult, contactsResult, certificationsResult, settings] = await Promise.all([
        supabase.from("carousel_slides").select("*").order("position"),
        supabase.from("whatsapp_contacts").select("*").order("position"),
        supabase.from("certifications").select("*").order("position"),
        loadCarouselSettings(supabase),
      ]);
      const contacts = contactsResult.error ? [] : buildContacts(contactsResult.data);

      return {
        slides: slidesResult.error ? buildSlides([], contacts) : buildSlides(slidesResult.data, contacts),
        certifications: certificationsResult.error
          ? defaultCertifications
          : buildCertifications(certificationsResult.data),
        settings,
      };
    } catch {
      return { slides: buildSlides(), certifications: defaultCertifications, settings: buildCarouselSettings(null) };
    }
  },
  ["home-carousel"],
  { revalidate: 3600, tags: ["home-carousel"] }
);
