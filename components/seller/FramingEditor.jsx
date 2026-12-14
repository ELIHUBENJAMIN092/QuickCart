"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from "lucide-react";
import { FRAMING_DEFAULTS, framingStyle, normalizeFraming } from "@/lib/carousel";

// Carrusel: escritorio ocupa el ancho completo (≈2:1); móvil es vertical (≈3:5).
export const CAROUSEL_FRAME_VIEWS = {
  desktop: { label: "Escritorio", frame: "aspect-[2/1] w-full" },
  mobile: { label: "Móvil", frame: "mx-auto aspect-[3/5] w-44" },
};
export const SQUARE_FRAME_VIEWS = {
  square: { label: "Tarjeta", frame: "aspect-square w-full" },
};

const PAN_STEP = 5;

export function PanButton({ label, icon: Icon, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-9 w-9 place-items-center rounded-lg border border-brand-line text-brand-charcoal transition hover:border-brand-accent hover:text-brand-accent"
    >
      <Icon size={15} />
    </button>
  );
}

export default function FramingEditor({
  framing,
  src,
  unoptimized = false,
  onChange,
  views = CAROUSEL_FRAME_VIEWS,
  imageClass = "object-cover object-center",
  hint = "Así se verá en el carrusel.",
}) {
  const [view, setView] = useState(Object.keys(views)[0]);
  const current = normalizeFraming(framing);
  const pan = (dx, dy) => onChange(normalizeFraming({
    image_position_x: current.image_position_x + dx,
    image_position_y: current.image_position_y + dy,
  }));
  const hasSeveralViews = Object.keys(views).length > 1;

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-brand-charcoal">Encuadre</span>
        {hasSeveralViews && (
          <div className="inline-flex rounded-lg border border-brand-line p-0.5">
            {Object.entries(views).map(([key, item]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => setView(key)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${view === key ? "bg-brand-accent text-white" : "text-brand-charcoal hover:bg-brand-sand"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={`relative mt-2 overflow-hidden rounded-xl border border-brand-line bg-brand-sand ${views[view].frame}`}>
        <Image src={src} alt="" fill unoptimized={unoptimized} sizes="300px" className={imageClass} style={framingStyle(framing)} />
      </div>

      <div className="mt-3 flex items-center gap-4">
        <div className="grid shrink-0 grid-cols-3 gap-1">
          <span />
          <PanButton label="Mover imagen hacia arriba" icon={ArrowUp} onClick={() => pan(0, PAN_STEP)} />
          <span />
          <PanButton label="Mover imagen hacia la izquierda" icon={ArrowLeft} onClick={() => pan(PAN_STEP, 0)} />
          <PanButton label="Centrar imagen" icon={RotateCcw} onClick={() => onChange(FRAMING_DEFAULTS)} />
          <PanButton label="Mover imagen hacia la derecha" icon={ArrowRight} onClick={() => pan(-PAN_STEP, 0)} />
          <span />
          <PanButton label="Mover imagen hacia abajo" icon={ArrowDown} onClick={() => pan(0, -PAN_STEP)} />
          <span />
        </div>
        <label className="min-w-0 flex-1 text-xs font-medium text-brand-charcoal">
          <span className="flex items-center justify-between">
            <span>Zoom</span>
            <span className="font-normal tabular-nums text-brand-muted">{current.image_zoom.toFixed(2)}×</span>
          </span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.05"
            value={current.image_zoom}
            onChange={(event) => onChange({ image_zoom: Number(event.target.value) })}
            className="mt-3 w-full accent-brand-accent"
          />
        </label>
      </div>
      <p className="mt-2 text-[11px] leading-4 text-brand-muted">Las flechas mueven la imagen dentro del marco y el zoom la acerca. {hint}</p>
    </div>
  );
}
