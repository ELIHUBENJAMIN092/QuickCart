-- Encuadre de cada imagen de producto (zoom y posición dentro del marco).
-- Se guarda por URL de imagen para que siga correcto al reordenar o reemplazar fotos.
-- image_zoom: 1 (sin zoom) a 3. image_position_x / image_position_y: 0–100 %.

create table if not exists public.product_image_framings (
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  image_zoom numeric(4, 2) not null default 1 check (image_zoom between 1 and 3),
  image_position_x numeric(5, 2) not null default 50 check (image_position_x between 0 and 100),
  image_position_y numeric(5, 2) not null default 50 check (image_position_y between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (product_id, image_url)
);

alter table public.product_image_framings enable row level security;

drop policy if exists "Anyone can read product image framings" on public.product_image_framings;
create policy "Anyone can read product image framings"
  on public.product_image_framings for select to anon, authenticated using (true);

drop policy if exists "Sellers manage their product image framings" on public.product_image_framings;
create policy "Sellers manage their product image framings"
  on public.product_image_framings for all to authenticated
  using (
    exists (
      select 1 from public.products
      where products.id = product_image_framings.product_id and products.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.products
      where products.id = product_image_framings.product_id and products.user_id = auth.uid()
    )
  );

grant select on public.product_image_framings to anon, authenticated;
grant insert, update, delete on public.product_image_framings to authenticated;
