-- Fix: reorder_certifications, reorder_social_posts y reorder_trusted_brands
-- usaban un UPDATE sin WHERE, que Supabase rechaza con
-- "21000: UPDATE requires a WHERE clause".
-- Esta versión mantiene todos los UPDATE filtrados para que las RPC funcionen.
-- Mismo patrón aplicado antes en 20261105163000_fix_reorder_whatsapp_contacts.sql.

create or replace function public.reorder_certifications(new_order uuid[])
returns setof public.certifications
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

  select count(*) into item_count from public.certifications;
  if coalesce(array_length(new_order, 1), 0) <> item_count
    or (select count(distinct item_id) from unnest(new_order) as order_ids(item_id)) <> item_count
    or exists (
      select 1 from unnest(new_order) as order_ids(item_id)
      where not exists (select 1 from public.certifications where id = order_ids.item_id)
    ) then
    raise exception 'Certification order does not match the current records';
  end if;

  -- Mueve todas las filas a posiciones negativas únicas antes de reasignar.
  update public.certifications
    set position = -1000000 - position
    where id is not null;

  for item_index in 1..item_count loop
    update public.certifications
      set position = item_index, updated_at = now()
      where id = new_order[item_index];
  end loop;

  return query select * from public.certifications order by position;
end;
$$;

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

  update public.social_posts
    set position = -1000000 - position
    where id is not null;

  for item_index in 1..item_count loop
    update public.social_posts
      set position = item_index, updated_at = now()
      where id = new_order[item_index];
  end loop;

  return query select * from public.social_posts order by position;
end;
$$;

create or replace function public.reorder_trusted_brands(new_order uuid[])
returns setof public.trusted_brands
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

  select count(*) into item_count from public.trusted_brands;
  if coalesce(array_length(new_order, 1), 0) <> item_count
    or (select count(distinct item_id) from unnest(new_order) as order_ids(item_id)) <> item_count
    or exists (
      select 1 from unnest(new_order) as order_ids(item_id)
      where not exists (select 1 from public.trusted_brands where id = order_ids.item_id)
    ) then
    raise exception 'Brand order does not match the current records';
  end if;

  update public.trusted_brands
    set position = -1000000 - position
    where id is not null;

  for item_index in 1..item_count loop
    update public.trusted_brands
      set position = item_index, updated_at = now()
      where id = new_order[item_index];
  end loop;

  return query select * from public.trusted_brands order by position;
end;
$$;

revoke all on function public.reorder_certifications(uuid[]) from public;
grant execute on function public.reorder_certifications(uuid[]) to authenticated;

revoke all on function public.reorder_social_posts(uuid[]) from public;
grant execute on function public.reorder_social_posts(uuid[]) to authenticated;

revoke all on function public.reorder_trusted_brands(uuid[]) from public;
grant execute on function public.reorder_trusted_brands(uuid[]) to authenticated;
