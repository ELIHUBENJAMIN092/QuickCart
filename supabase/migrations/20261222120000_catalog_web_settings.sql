-- Ajustes del catálogo web que se muestra en la página de inicio (una sola fila).
-- enabled: muestra u oculta el bloque del Catálogo COMPEL 2026 en el inicio.

create table if not exists public.catalog_web_settings (
  id integer primary key default 1 check (id = 1),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.catalog_web_settings (id) values (1) on conflict (id) do nothing;

alter table public.catalog_web_settings enable row level security;

drop policy if exists "Anyone can read catalog web settings" on public.catalog_web_settings;
create policy "Anyone can read catalog web settings"
  on public.catalog_web_settings for select to anon, authenticated using (true);

drop policy if exists "Sellers can manage catalog web settings" on public.catalog_web_settings;
create policy "Sellers can manage catalog web settings"
  on public.catalog_web_settings for all to authenticated
  using (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  )
  with check (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  );

grant select on public.catalog_web_settings to anon, authenticated;
grant insert, update on public.catalog_web_settings to authenticated;
