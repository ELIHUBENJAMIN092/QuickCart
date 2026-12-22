import { logError } from "@/lib/logger";

// Áreas del panel en las que se registra la actividad. El valor se guarda; la etiqueta se muestra en la pantalla.
export const ACTIVITY_AREAS = {
  productos: "Productos",
  categorias: "Categorías",
  carrusel: "Carrusel",
  certificaciones: "Certificaciones",
  marcas: "Marcas de confianza",
  redes: "Redes sociales",
  banner: "Banner",
  popup: "Ventana emergente",
  "catalogo-web": "Catálogo WEB",
  pagina: "Detalles página",
  contactos: "Contactos",
  tienda: "Carrito y precios",
  kiosco: "Kiosco",
  pedidos: "Pedidos",
  chat: "Asistente IA",
  seguridad: "Seguridad",
  visitas: "Visitas",
  usuarios: "Usuarios",
};

export const ACTIVITY_ACTIONS = {
  crear: "creó",
  actualizar: "actualizó",
  eliminar: "eliminó",
  reordenar: "reordenó",
  bloquear: "bloqueó",
  desbloquear: "desbloqueó",
  invitar: "invitó",
  confirmar: "confirmó",
  limpiar: "limpió",
  otro: "cambió",
};

const MAX_DESCRIPTION = 300;

// Escribe un registro sin interrumpir la operación principal: si falla, solo se deja constancia en el log del servidor.
export async function logActivity(supabase, user, { area, action, description }) {
  if (!supabase || !user?.id) return;
  try {
    const { error } = await supabase.from("admin_activity").insert({
      actor_id: user.id,
      actor_email: user.email || "",
      area,
      action,
      description: String(description || "").slice(0, MAX_DESCRIPTION),
    });
    if (error) throw error;
  } catch (error) {
    logError("No se pudo registrar la actividad:", error);
  }
}
