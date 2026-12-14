-- Ajustes generales del carrusel de inicio (una sola fila).
-- slide_seconds: segundos que cada diapositiva permanece visible (2 a 30).

create table if not exists public.carousel_settings (
  id integer primary key default 1 check (id = 1),
  slide_seconds numeric(4, 1) not null default 6 check (slide_seconds between 2 and 30),
  updated_at timestamptz not null default now()
);

insert into public.carousel_settings (id) values (1) on conflict (id) do nothing;

alter table public.carousel_settings enable row level security;

drop policy if exists "Anyone can read carousel settings" on public.carousel_settings;
create policy "Anyone can read carousel settings"
  on public.carousel_settings for select to anon, authenticated using (true);

drop policy if exists "Sellers can write carousel settings" on public.carousel_settings;
create policy "Sellers can write carousel settings"
  on public.carousel_settings for all to authenticated
  using (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  )
  with check (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  );

grant select on public.carousel_settings to anon, authenticated;
grant insert, update on public.carousel_settings to authenticated;
