-- Permite elegir, por diapositiva del carrusel, qué contacto de WhatsApp
-- atiende el botón secundario «Hablar con un asesor».
alter table public.carousel_slides
  add column if not exists secondary_contact_id uuid
    references public.whatsapp_contacts(id) on delete set null;

comment on column public.carousel_slides.secondary_contact_id is
  'Contacto de WhatsApp al que abre el botón secundario de la diapositiva.';

-- Las diapositivas actuales con el botón «Hablar con un asesor» quedan
-- enlazadas al primer contacto visible (o al primero guardado si ninguno está visible).
update public.carousel_slides as slides
set secondary_contact_id = chosen.id
from (
  select id
  from public.whatsapp_contacts
  order by visible desc, position asc
  limit 1
) as chosen
where slides.secondary_contact_id is null
  and slides.secondary_label ilike '%hablar con un asesor%';
