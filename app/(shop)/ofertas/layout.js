import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Ofertas",
  description:
    "Productos en oferta de COMPEL: lectores, impresoras, identificación de pacientes y accesorios con precio especial en Ecuador.",
  path: "/ofertas",
});

export default function Layout({ children }) {
  return children;
}
