-- Encuadre de la imagen de cada diapositiva del carrusel de inicio.
-- image_zoom: 1 (sin zoom) a 3.
-- image_position_x / image_position_y: punto de la imagen fijado al marco, en porcentaje (0 = izquierda/arriba, 100 = derecha/abajo).

alter table public.carousel_slides
  add column if not exists image_zoom numeric(4, 2) not null default 1 check (image_zoom between 1 and 3),
  add column if not exists image_position_x numeric(5, 2) not null default 50 check (image_position_x between 0 and 100),
  add column if not exists image_position_y numeric(5, 2) not null default 50 check (image_position_y between 0 and 100);
