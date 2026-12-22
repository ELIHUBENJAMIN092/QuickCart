-- La categoría «Kioscos y POS» se reutilizó para «Identificación de Pacientes».
-- Renombra el slug para que la URL sea /categoria/identificacion-de-pacientes
-- y actualiza los productos, diapositivas del carrusel y la diapositiva de
-- manillas hospitalarias que había quedado apuntando a Código de Barras.

update public.categories
set slug = 'identificacion-de-pacientes', updated_at = now()
where slug = 'kioscos-y-pos'
  and not exists (
    select 1 from public.categories where slug = 'identificacion-de-pacientes'
  );

update public.products
set category = 'identificacion-de-pacientes', updated_at = now()
where category = 'kioscos-y-pos';

update public.carousel_slides
set category = 'identificacion-de-pacientes', updated_at = now()
where category = 'kioscos-y-pos';

update public.carousel_slides
set category = 'identificacion-de-pacientes', updated_at = now()
where category = 'codigo-de-barras'
  and (eyebrow ilike '%paciente%' or title ilike '%manilla%');

-- Quita la etiqueta heredada «Conoce la solución» si ya no tiene enlace propio.
update public.categories
set hero = jsonb_set(hero, '{secondary_label}', '""'), updated_at = now()
where slug = 'identificacion-de-pacientes'
  and coalesce(hero->>'secondary_url', '') = ''
  and hero->>'secondary_label' = 'Conoce la solución';
