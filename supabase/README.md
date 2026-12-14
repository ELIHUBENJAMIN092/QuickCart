# Supabase setup

This application now uses Supabase Auth, Postgres, and Storage for new accounts and catalog data. Existing MongoDB Atlas and Clerk data is not copied or deleted by this change; no export files were available during implementation.

## Configure and deploy

1. The base schema migration referenced by earlier setup instructions (`migrations/20261020140000_initial_schema.sql`) is not present in this checkout. Do not treat this repository alone as sufficient to create or verify the production schema. Restore the authoritative baseline migration from the Supabase project history before provisioning a new environment. The checked-in `migrations/20261027160000_category_heroes.sql` only extends an existing `categories` table. See `CONTRATO_BASE.md` for the expected contract and `VERIFICACION_SEGURIDAD.sql` for the read-only audit to run in the SQL Editor.
2. After restoring and applying the authoritative base schema, apply `migrations/20261028170000_commerce_visibility.sql` to create the seller-controlled store switch.
3. Apply `migrations/20261028190000_trusted_brands.sql` to create the brand carousel catalog and import the eight existing logo entries. New logo files use the existing `product-media` bucket and seller-owned storage paths.
4. Apply `migrations/20261104130000_certifications.sql` to create the certification seals catalog. Its three seeded Zebra seals are displayed over the first home carousel slide; sellers can add, resize, reorder, and remove them from **Certificaciones**.
5. Apply `migrations/20261104171600_whatsapp_contacts.sql` to create the WhatsApp contacts catalog shown in **Nosotros**. Its three seeded contacts can be renamed, reordered, added, or removed from **Contactos** in the seller dashboard. If that migration was applied before 2026-11-05, also apply `migrations/20261105163000_fix_reorder_whatsapp_contacts.sql` to fix the reorder RPC (its previous version failed with `21000: UPDATE requires a WHERE clause`).
   - Apply `migrations/20261106150000_product_order.sql` to let sellers set the storefront order of products from **Todos los productos** ("Orden en la tienda"); products without a saved position appear first, newest first.
6. Enable the `pg_cron` extension in Supabase, then apply `migrations/20261029190000_chat_phase2.sql`. The migration schedules daily cleanup for expired conversations, events, and feedback (90-day retention).
7. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the local and deployment environments. Never expose a secret/service-role key to the browser. Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for shared production rate limiting; chat, lead, feedback, and event endpoints fail closed if this service is unavailable.
8. Configure an SMTP provider in Supabase Auth settings so confirmation and password-recovery messages can be delivered.
9. Set the site's allowed redirect URL in Supabase Auth, then deploy the `send-order-email` Edge Function with JWT verification enabled (`supabase functions deploy send-order-email`). Set the Edge Function secrets `RESEND_API_KEY` and `RESEND_FROM_EMAIL`; these remain private in Supabase and are not needed in the Next.js app. Configure a custom SMTP provider in Supabase Auth for confirmation and password-recovery emails. An external email delivery provider is still required for transactional messages.
10. Create the first account through `/sign-up`. Seller access is granted by an administrator in the SQL Editor, for example:

   ```sql
   update public.profiles
   set role = 'seller'
   where email = 'admin@example.com';
   ```

11. Verify email confirmation, login, catalog reads, seller-only product changes, media uploads, order creation, and order email delivery before routing production traffic to the new app.

The storefront exposes prices and shopping actions only to authenticated users while the seller-controlled commerce switch is enabled. Turning it off hides prices and cart controls and also blocks cart updates and new order creation at the API layer. The migration also restricts anonymous direct reads of the product table to non-price catalog fields; storefront RPCs return price fields only when the caller is authenticated and the switch is enabled. The switch is polled every 30 seconds and refreshed when a browser tab regains focus.

The seller dashboard's **Marcas de confianza** page manages the logo carousel. Uploaded JPG, PNG, and WebP logos are optimized in the browser, and sellers can add, reorder, and remove entries.

Apply `migrations/20261210120000_social_posts.sql` to create the social media catalog. The seller dashboard's **Redes sociales** page uploads Facebook posts as square-format images (JPG, PNG, or WebP, optimized in the browser) or videos (MP4, WebM, or MOV up to 100 MB), stored under `product-media/<seller>/social`. They appear in the **Redes** tab of the home products section as a carousel, and sellers can reorder and remove them.

Apply `migrations/20261214120000_carousel_framing.sql` to store the framing of each home carousel slide (zoom and image position). Sellers adjust it in **Carrusel** with the zoom slider and the arrow buttons, and the storefront applies the same framing. The migration assumes the `carousel_slides` table from the base schema already exists.

Apply `migrations/20261215120000_product_image_framing.sql` to store the framing (zoom and image position) of each product photo. **Añadir producto** lets sellers frame each of the three photos, the storefront cards, product page, cart and menu apply it, and sellers can only write framings for their own products. The framings are stored per image URL, so they survive reordering and replacing photos.

Apply `migrations/20261216120000_carousel_settings.sql` to store the home carousel timing. In **Carrusel**, sellers set how many seconds each slide stays visible (2 to 30, in half-second steps); the storefront carousel and its progress bar use the same value.

The seller dashboard's **Usuarios** page invites administrators by email (`app/api/admins`). It uses Supabase Auth's invite flow, so the invited person sets a password from the email and then signs in at `/sign-in`; the invitation redirects to `/update-password`, which must be listed in the allowed redirect URLs. If the email already has an account, the page only grants it the seller role. Revoking access sets the profile role to `customer` and is blocked for your own account and for the last remaining administrator. These routes use `SUPABASE_SERVICE_ROLE_KEY` on the server only, after checking the caller is a seller. Confirm which role value your ordinary customers have (the code assumes `customer`).

Apply `migrations/20261217120000_admin_activity.sql` to create the activity log shown in **Actividad**. Every change made from the seller dashboard (products, carousel, banner, popup, categories, certifications, brands, social posts, contacts, kiosk page, cart switch, blocked IPs, visit history, order payments, assistant leads and administrator accounts) writes one row with the account email, the area, the action and a short description. The table is append-only: sellers can read and insert their rows, but nobody can edit or delete them. The log uses the seller's own session, so it does not need `SUPABASE_SERVICE_ROLE_KEY`.

The seller dashboard's **Certificaciones** page manages the certified rating seals. Uploaded JPG, PNG, and WebP seals are optimized in the browser, each one has an adjustable display height, and sellers can add, rename, resize, reorder, and remove them. The seals are overlaid only on the first slide of the home carousel.

The seller dashboard's **Contactos** page manages the WhatsApp numbers shown in the Contact section of **Nosotros**. Sellers can add, rename, edit the phone number, reorder, and remove contacts; each one opens a WhatsApp conversation using the Ecuador country code.

The application expects a public product-media bucket, seller-restricted storage writes, and an atomic order-creation RPC that records item snapshots and clears the user's cart. Verify these controls against the deployed Supabase policies and function before relying on them; their definitions are not checked into this repository.

Apply `migrations/20261124140000_order_idempotency.sql`, `migrations/20261124150000_order_payment_audit.sql`, `migrations/20261124160000_address_contact_fields.sql` and `migrations/20261124170000_newsletter.sql` before enabling checkout idempotency, payment audit, reusable addresses and the newsletter subscription form. The API degrades gracefully if the columns are missing, but idempotency and the payment event log require them. Set `SELLER_ORDER_SCOPE=own` if more than one seller account should only see their own orders; the default `all` is intended for a single administrator.

## Database security verification before release

The base schema, RLS policies, storage policies, and `create_order` RPC definition are not included in this checkout, so their deployed behavior cannot be confirmed from the application source. Before a release, verify them in the target Supabase project:

- Users can read and update only their own profile, cart, addresses, and orders; profile updates must not let users grant themselves the `seller` role.
- Public catalog reads expose only published products, while seller-only writes require the intended role.
- Storage policies restrict writes and deletes to authorized seller-owned paths and enforce the expected media constraints.
- `create_order` derives prices from trusted product records, checks availability and stock, records the authenticated user's ownership, and changes the order and cart atomically.
- The stored order amount follows the displayed checkout rule: a 15% IVA charge, with shipping excluded until it is quoted separately.

## Existing data

No base-schema migration is available in this checkout, and no data migration is performed here. Before retiring Atlas or Clerk, export and separately migrate the products, orders, addresses, user profiles, and any product media that must be retained. New Supabase accounts do not inherit Clerk passwords or seller roles. The fixed marketing illustrations in `assets/assets.js` still reference existing Cloudinary URLs; only newly managed product media is uploaded to Supabase Storage in this change.

## Pagos con Deuna (Banco Pichincha)

- Aplica `migrations/20261203120000_deuna_payments.sql`. Agrega las columnas de pago de Deuna a `orders` y un trigger que impide que los clientes cambien `is_paid`, `status` o los campos de pago desde la API.
- Variables de entorno (solo del servidor): `DEUNA_PRIVATE_API_KEY`, `DEUNA_API_URL` (por defecto `https://api.sandbox.deuna.io`; producción `https://api.deuna.io`), `DEUNA_STORE_CODE` (por defecto `all`) y `SUPABASE_SERVICE_ROLE_KEY`. La clave service_role solo se usa para escribir el estado de pago confirmado por Deuna; nunca debe exponerse al cliente.
