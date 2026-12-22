import { categories as defaultCategories } from "@/lib/categories";
import { isContactId } from "@/lib/contacts";

const CAROUSEL_LIMITS = {
  eyebrow: 80,
  title: 140,
  description: 300,
  primary_label: 40,
  secondary_label: 40,
};

export function validateSlideBody(body, validCategories = defaultCategories) {
  const category = String(body.category ?? "").trim();
  if (!validCategories.some((item) => item.slug === category)) {
    return { error: "Selecciona una categoría válida." };
  }

  const values = { category };
  for (const [field, max] of Object.entries(CAROUSEL_LIMITS)) {
    const value = String(body[field] ?? "").trim();
    if (!value || value.length > max) {
      return { error: `Revisa el campo ${field} (máximo ${max} caracteres).` };
    }
    values[field] = value;
  }

  const contactId = typeof body.secondary_contact_id === "string" ? body.secondary_contact_id.trim() : "";
  if (contactId && !isContactId(contactId)) {
    return { error: "Selecciona un contacto de WhatsApp válido." };
  }
  values.secondary_contact_id = contactId || null;

  return { values };
}

export async function validateSlideContact(supabase, contactId) {
  if (!contactId) return { value: null };

  const { data, error } = await supabase
    .from("whatsapp_contacts")
    .select("id")
    .eq("id", contactId)
    .maybeSingle();

  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") {
      return { error: "Falta la tabla de contactos de WhatsApp. Aplica la migración 20261104171600_whatsapp_contacts.sql." };
    }
    throw error;
  }
  if (!data) return { error: "El contacto de WhatsApp seleccionado ya no existe." };
  return { value: data.id };
}
