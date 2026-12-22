import HeaderSlider from "@/components/HeaderSlider";
import HomeProducts from "@/components/HomeProducts";
import Banner from "@/components/Banner";
import FeaturedProduct from "@/components/FeaturedProduct";
import BrandCarousel from "@/components/BrandLogos";
import HomeEditorial from "@/components/home/HomeEditorial";
import { getHomeCarousel } from "@/lib/homeCarousel";
import { getCatalogWebSettings } from "@/lib/catalogWebServer";
import { getSocialPosts } from "@/lib/socialPostsServer";
import { syncPageVersion } from "@/lib/pageDetailsServer";
import { slideImage } from "@/lib/carousel";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Inicio: soluciones de identificación y cómputo móvil",
  description:
    "Descubre en COMPEL lectores de código de barras, soluciones RFID, impresoras de etiquetas, credenciales PVC e identificación de pacientes con asesoría en Ecuador.",
  path: "/",
});

export const dynamic = "force-dynamic";

export default async function Home() {
  const [{ slides, certifications, settings }, socialPosts, catalogWeb] = await Promise.all([
    getHomeCarousel(),
    getSocialPosts(),
    getCatalogWebSettings(),
    // Registra una nueva versión de la página cuando cambia el despliegue.
    syncPageVersion().catch(() => null),
  ]);
  const firstSlideImage = slides?.[0] ? slideImage(slides[0]) : null;
  const hero = typeof firstSlideImage === "string" ? firstSlideImage : firstSlideImage?.src;

  return (
    <>
      {hero && (
        <link
          rel="preload"
          as="image"
          fetchPriority="high"
          href={hero}
        />
      )}
      <main>
        <HeaderSlider initialSlides={slides} initialCertifications={certifications} slideSeconds={settings?.slideSeconds} />
        <FeaturedProduct />
        <HomeProducts socialPosts={socialPosts} showCatalog={catalogWeb.enabled} />
        <Banner />
        <HomeEditorial />
        <BrandCarousel />
      </main>
    </>
  );
}
