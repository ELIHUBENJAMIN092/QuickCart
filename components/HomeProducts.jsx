"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Tag } from "lucide-react";
import ProductCard from "./ProductCard";
import { useAppContext } from "@/context/AppContext";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";
import SocialCarousel from "@/components/SocialCarousel";

const tabs = [
  { id: "featured", label: "Selección destacada" },
  { id: "new", label: "Novedades" },
  { id: "offers", label: "Ofertas" },
  { id: "social", label: "Redes" },
];

export default function HomeProducts({ socialPosts = [] }) {
  const { products, router } = useAppContext();
  const [activeTab, setActiveTab] = useState("featured");
  const visibleProducts = useMemo(() => {
    if (activeTab === "offers") {
      return products.filter((product) => product.is_offer === true);
    }
    if (activeTab === "new") {
      return products.filter((product) => product.is_new === true).sort((a, b) => Number(b.date || 0) - Number(a.date || 0));
    }
    return products;
  }, [activeTab, products]);

  return (
    <section className="bg-white pb-16 md:pb-24">
      <div className="border-y border-brand-line bg-brand-sand pt-14 md:pt-20">
        <Container>
          <SectionHeading
            eyebrow="Una selección para ti"
            title="Tecnología en la que puedes confiar."
            description="Productos profesionales seleccionados para mejorar la productividad de tu operación."
          />
          <div className="flex flex-wrap gap-x-8 border-t border-brand-line/70">
            {tabs.map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`!rounded-none border-b-2 px-1 py-4 outline-none focus-visible:text-brand-accent text-[11px] font-semibold uppercase tracking-[0.14em] transition ${activeTab === tab.id ? "border-brand-accent text-brand-ink" : "border-transparent text-brand-muted hover:text-brand-ink"}`}>
                {tab.label}
              </button>
            ))}
            {activeTab === "offers" && (
              <Link href="/ofertas" className="ml-auto inline-flex items-center gap-2 py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-accent transition hover:text-brand-ink">
                <Tag size={15} /> Ver página de ofertas <ArrowRight size={15} />
              </Link>
            )}
          </div>
        </Container>
      </div>
      <Container className="pt-10 md:pt-14">
        {activeTab === "social" ? (
          <SocialCarousel posts={socialPosts} />
        ) : (
          <>
            {visibleProducts.length ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
                {visibleProducts.slice(0, 8).map((product) => <ProductCard key={product._id} product={product} />)}
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-brand-muted">No hay productos disponibles en esta selección por el momento.</p>
            )}
            <div className="mt-10 text-center">
              <Button variant="primary" onClick={() => router.push("/all-products")}>Explorar catálogo</Button>
            </div>
          </>
        )}
      </Container>
    </section>
  );
}
