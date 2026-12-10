"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

const arrowClass = "absolute top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-brand-line bg-white text-brand-ink shadow-md transition hover:border-brand-accent hover:text-brand-accent";

export default function SocialCarousel({ posts = [] }) {
  const trackRef = useRef(null);
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!active) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [active]);

  const scrollTrack = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: "smooth" });
  };

  if (!posts.length) {
    return <p className="py-12 text-center text-sm text-brand-muted">Pronto compartiremos nuestras publicaciones en redes.</p>;
  }

  return (
    <div className="relative">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {posts.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => setActive(post)}
            aria-label={post.media_type === "video" ? "Ampliar video" : "Ampliar imagen"}
            className="relative aspect-square w-[78%] shrink-0 snap-start cursor-zoom-in overflow-hidden rounded-2xl bg-brand-sand sm:w-[calc((100%_-_1rem)/2)] lg:w-[calc((100%_-_2rem)/3)]"
          >
            {post.media_type === "video" ? (
              <video
                src={post.media_url}
                className="pointer-events-none h-full w-full object-cover"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
              />
            ) : (
              <Image
                src={post.media_url}
                alt="Publicación de Facebook de COMPEL"
                fill
                sizes="(max-width: 640px) 78vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
            )}
          </button>
        ))}
      </div>

      {posts.length > 1 && (
        <>
          <button type="button" onClick={() => scrollTrack(-1)} aria-label="Ver publicación anterior" className={`${arrowClass} left-2 sm:-left-5`}>
            <ChevronLeft size={18} />
          </button>
          <button type="button" onClick={() => scrollTrack(1)} aria-label="Ver publicación siguiente" className={`${arrowClass} right-2 sm:-right-5`}>
            <ChevronRight size={18} />
          </button>
        </>
      )}

      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Publicación ampliada"
          onClick={() => setActive(null)}
          className="fixed inset-0 z-[100] grid place-items-center bg-brand-ink/85 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setActive(null)}
            aria-label="Cerrar"
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white text-brand-ink shadow-lg transition hover:text-brand-accent"
          >
            <X size={20} />
          </button>
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative h-[min(85vh,90vw)] w-[min(85vh,90vw)] overflow-hidden rounded-2xl bg-black"
          >
            {active.media_type === "video" ? (
              <video
                key={active.id}
                src={active.media_url}
                className="h-full w-full object-contain"
                autoPlay
                controls
                playsInline
              />
            ) : (
              <Image
                src={active.media_url}
                alt="Publicación de Facebook de COMPEL"
                fill
                sizes="90vw"
                className="object-contain"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
