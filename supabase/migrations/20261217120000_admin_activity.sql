-- Registro de actividad del panel de administración.
-- Es de solo lectura e inserción: los vendedores pueden añadir y leer registros, pero nadie puede editarlos ni borrarlos.

create table if not exists public.admin_activity (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null,
  actor_email text not null default '',
  area text not null,
  action text not null,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists admin_activity_created_at_idx on public.admin_activity (created_at desc);

alter table public.admin_activity enable row level security;

drop policy if exists "Sellers can read admin activity" on public.admin_activity;
create policy "Sellers can read admin activity"
  on public.admin_activity for select to authenticated
  using (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  );

drop policy if exists "Sellers can record their own activity" on public.admin_activity;
create policy "Sellers can record their own activity"
  on public.admin_activity for insert to authenticated
  with check (
    actor_id = auth.uid()
    and exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  );

grant select, insert on public.admin_activity to authenticated;
