-- Permite mostrar u ocultar cada asesor en la sección «Escríbenos por WhatsApp» de Nosotros.
-- Los contactos existentes quedan visibles por defecto.

alter table public.whatsapp_contacts
  add column if not exists visible boolean not null default true;
