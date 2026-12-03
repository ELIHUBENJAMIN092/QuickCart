-- Pagos con Deuna (Banco Pichincha) por QR.
-- El enlace de pago y la confirmación los escribe solo el servidor con la clave
-- service_role. El cliente no puede cambiar el estado de pago desde la API.

alter table public.orders
  add column if not exists payment_provider text,
  add column if not exists provider_order_token text,
  add column if not exists payment_link text,
  add column if not exists payment_expires_at timestamptz;

create unique index if not exists orders_provider_order_token_idx
  on public.orders (provider_order_token)
  where provider_order_token is not null;

create or replace function public.guard_order_payment_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'service_role' then
    return new;
  end if;

  if (new.is_paid, new.status, new.paid_at, new.paid_by, new.payment_ref,
      new.payment_provider, new.provider_order_token, new.payment_link, new.payment_expires_at)
     is distinct from
     (old.is_paid, old.status, old.paid_at, old.paid_by, old.payment_ref,
      old.payment_provider, old.provider_order_token, old.payment_link, old.payment_expires_at)
  then
    if not exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'seller'
    ) then
      raise exception 'Solo el vendedor o el sistema de pagos puede cambiar el estado de pago.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_order_payment_fields on public.orders;
create trigger guard_order_payment_fields
  before update on public.orders
  for each row execute function public.guard_order_payment_fields();
