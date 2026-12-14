import Image from "next/image";
import { framingPosition, framingScale } from "@/lib/framing";

// Imagen de producto con el encuadre elegido por el vendedor. El zoom va en un contenedor
// para no pisar las animaciones que ya tenga la imagen (zoom al pasar el ratón o en la ficha).
export default function FramedImage({ framing, style, ...props }) {
  return (
    <div className="absolute inset-0" style={framingScale(framing)}>
      <Image fill {...props} style={{ ...framingPosition(framing), ...style }} />
    </div>
  );
}
