"use client";

import { useMemo } from "react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import BrandCarousel from "@/components/BrandLogos";
import Loading from "@/components/Loading";
import Container from "@/components/ui/Container";
import { useAppContext } from "@/context/AppContext";

export default function OfertasPage() {
  const { products, productsLoading } = useAppContext();
  const offers = useMemo(() => products.filter((product) => product.is_offer === true), [products]);

  if (productsLoading && !products.length) return <Loading />;

  return (
    <main>
      <Container className="py-12 md:py-16">
        <div className="mb-10 border-b border-brand-line pb-10">
          <p className="mb-3 text-xs text-brand-muted"><Link href="/" className="hover:text-brand-accent">Inicio</Link> <span className="px-1">/</span> Ofertas</p>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-accent">COMPEL · Ofertas</p>
          <h1 className="font-display text-4xl leading-[0.96] text-brand-ink md:text-6xl">Ofertas especiales.</h1>
          <p className="mt-4 text-sm text-brand-muted">{offers.length} productos en oferta</p>
        </div>

        {offers.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">
            {offers.map((product) => <ProductCard key={product._id} product={product} />)}
          </div>
        ) : (
          <p className="bg-white py-20 text-center text-sm text-brand-muted">Por el momento no hay productos en oferta.</p>
        )}
      </Container>
      <BrandCarousel />
    </main>
  );
}
