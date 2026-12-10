-- Publicaciones de redes sociales para la pestaña "Redes" del inicio.
-- Cada publicación es una imagen o un video guardado en storage "product-media" bajo /social.

create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  media_url text not null,
  media_type text not null check (media_type in ('image', 'video')),
  position integer not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.social_posts enable row level security;

drop policy if exists "Anyone can read social posts" on public.social_posts;
create policy "Anyone can read social posts"
  on public.social_posts for select to anon, authenticated using (true);

drop policy if exists "Sellers can insert social posts" on public.social_posts;
create policy "Sellers can insert social posts"
  on public.social_posts for insert to authenticated
  with check (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  );

drop policy if exists "Sellers can update social posts" on public.social_posts;
create policy "Sellers can update social posts"
  on public.social_posts for update to authenticated
  using (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  )
  with check (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  );

drop policy if exists "Sellers can delete social posts" on public.social_posts;
create policy "Sellers can delete social posts"
  on public.social_posts for delete to authenticated
  using (
    exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller')
  );

grant select on public.social_posts to anon, authenticated;
grant insert, update, delete on public.social_posts to authenticated;

create or replace function public.reorder_social_posts(new_order uuid[])
returns setof public.social_posts
language plpgsql
security definer
set search_path = public
as $$
declare
  item_count integer;
  item_index integer;
begin
  if not exists (
    select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'seller'
  ) then
    raise exception 'Seller authorization required';
  end if;

  select count(*) into item_count from public.social_posts;
  if coalesce(array_length(new_order, 1), 0) <> item_count
    or (select count(distinct item_id) from unnest(new_order) as order_ids(item_id)) <> item_count
    or exists (
      select 1 from unnest(new_order) as order_ids(item_id)
      where not exists (select 1 from public.social_posts where id = order_ids.item_id)
    ) then
    raise exception 'Social post order does not match the current records';
  end if;

  update public.social_posts set position = -position;
  for item_index in 1..item_count loop
    update public.social_posts
      set position = item_index, updated_at = now()
      where id = new_order[item_index];
  end loop;

  return query select * from public.social_posts order by position;
end;
$$;

revoke all on function public.reorder_social_posts(uuid[]) from public;
grant execute on function public.reorder_social_posts(uuid[]) to authenticated;
