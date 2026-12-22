-- Ajustes del pie de página: año, textos editables y PDF de política de privacidad.
-- Fila única (id = 1).

create table if not exists public.site_footer_settings (
  id integer primary key default 1 check (id = 1),
  year integer not null default 2026 check (year between 2000 and 2100),
  copyright_text text not null default 'COMPEL · Tecnología e identificación en Ecuador. Todos los derechos reservados.',
  note_text text not null default 'Pago contra entrega y confirmación manual · Consulta condiciones con nuestro equipo.',
  privacy_pdf_url text not null default '',
  privacy_pdf_name text not null default '',
  privacy_pdf_original_bytes integer not null default 0,
  privacy_pdf_final_bytes integer not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.site_footer_settings (id)
values (1)
on conflict (id) do nothing;

alter table public.site_footer_settings enable row level security;

drop policy if exists "Anyone can read footer settings" on public.site_footer_settings;
create policy "Anyone can read footer settings"
  on public.site_footer_settings for select to anon, authenticated using (true);

drop policy if exists "Sellers can manage footer settings" on public.site_footer_settings;
create policy "Sellers can manage footer settings"
  on public.site_footer_settings for all to authenticated
  using (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  )
  with check (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  );

grant select on public.site_footer_settings to anon, authenticated;
grant insert, update on public.site_footer_settings to authenticated;
