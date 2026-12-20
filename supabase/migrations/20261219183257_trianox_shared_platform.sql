-- Shared operator records. Existing restaurant content stays in place.
create table public.platform_operators (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null,
 created_at timestamptz not null default now()
);
alter table public.platform_operators enable row level security;
revoke all on public.platform_operators from anon, authenticated;
grant select on public.platform_operators to authenticated;
create policy "Operators read own identity" on public.platform_operators for select to authenticated using (user_id=(select auth.uid()));

create or replace function private.is_platform_operator() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.platform_operators where user_id=(select auth.uid()))
$$;
revoke all on function private.is_platform_operator() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_platform_operator() to authenticated;

alter table public.restaurants add column table_limit integer not null default 5 check(table_limit between 1 and 500);
alter table public.restaurants add column account_status text not null default 'active' check(account_status in ('active','suspended'));
alter table public.restaurants add column category text not null default 'Restaurant';
alter table public.restaurants add column cuisine text not null default '';

create table public.restaurant_accounts (
 restaurant_id uuid primary key references public.restaurants(id) on delete cascade,
 admin_name text not null check(length(btrim(admin_name)) between 1 and 120),
 admin_email text not null check(length(admin_email)<=254 and position('@' in admin_email)>1),
 admin_user_id uuid references auth.users(id) on delete set null,
 invite_status text not null default 'not_sent' check(invite_status in ('not_sent','pending','accepted','failed','revoked')),
 invited_at timestamptz,
 invite_error text,
 monthly_fee numeric(12,2) not null default 0 check(monthly_fee>=0),
 due_date date,
 billing_cycle text not null default 'Monthly' check(billing_cycle in ('Monthly','Quarterly','Annual')),
 billing_status text not null default 'pending' check(billing_status in ('pending','paid')),
 created_at timestamptz not null default now()
);
create index restaurant_accounts_admin_user_id_idx on public.restaurant_accounts(admin_user_id);
create table public.restaurant_payments (
 id uuid primary key default gen_random_uuid(),
 restaurant_id uuid not null references public.restaurants(id) on delete cascade,
 amount numeric(12,2) not null check(amount>0),
 paid_date date not null,
 method text not null check(method in ('UPI','Cash','Bank transfer','Card')),
 reference text not null default '',
 collected_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
create index restaurant_payments_restaurant_id_idx on public.restaurant_payments(restaurant_id);
create index restaurant_payments_collected_by_idx on public.restaurant_payments(collected_by);
alter table public.restaurant_accounts enable row level security;
alter table public.restaurant_payments enable row level security;
revoke all on public.restaurant_accounts,public.restaurant_payments from anon,authenticated;
grant select on public.restaurant_accounts,public.restaurant_payments to authenticated;
create policy "Operators read restaurant accounts" on public.restaurant_accounts for select to authenticated using ((select private.is_platform_operator()));
create policy "Operators read payment records" on public.restaurant_payments for select to authenticated using ((select private.is_platform_operator()));
create policy "Operators read restaurants" on public.restaurants for select to authenticated using ((select private.is_platform_operator()));

-- Import the existing admin assignment without inventing account or billing details.
insert into public.restaurant_accounts(restaurant_id,admin_name,admin_email,admin_user_id,invite_status)
select distinct on (a.restaurant_id) a.restaurant_id, coalesce(nullif(u.raw_user_meta_data->>'full_name',''),'Restaurant admin'),u.email,u.id,'accepted'
from public.restaurant_admins a join auth.users u on u.id=a.user_id order by a.restaurant_id,a.created_at;
grant all on public.platform_operators,public.restaurant_accounts,public.restaurant_payments to service_role;

create or replace function public.is_restaurant_admin(target_restaurant uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.restaurant_admins a join public.restaurants r on r.id=a.restaurant_id
 where a.restaurant_id=target_restaurant and a.user_id=(select auth.uid()) and r.account_status='active')
$$;

-- Replace the pilot-only cap and automatic demo tables.
drop trigger if exists enforce_cave_table_limit_before_write on public.restaurant_tables;
drop function if exists public.enforce_cave_table_limit();
drop trigger if exists seed_tables_after_restaurant_insert on public.restaurants;
drop function if exists public.seed_restaurant_tables();
create or replace function private.enforce_table_allowance() returns trigger
language plpgsql security definer set search_path='' as $$
declare quota integer;
begin
 select table_limit into quota from public.restaurants where id=new.restaurant_id for update;
 if new.table_number<1 or new.table_number>quota then
   raise exception 'Table number must be between 1 and the restaurant allowance (%).',quota using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function private.enforce_table_allowance() from public,anon,authenticated;
create trigger enforce_table_allowance before insert or update of restaurant_id,table_number on public.restaurant_tables
 for each row execute function private.enforce_table_allowance();

create or replace function private.guard_operator_settings() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if (new.table_limit is distinct from old.table_limit or new.account_status is distinct from old.account_status)
   and coalesce(auth.role(),'') not in ('service_role','') then
   raise exception 'Only the platform operator can change account limits and status.' using errcode='42501';
 end if;
 if new.table_limit<old.table_limit and exists(select 1 from public.restaurant_tables where restaurant_id=new.id and table_number>new.table_limit) then
   raise exception 'Remove tables above the new allowance before lowering it.' using errcode='23514';
 end if;
 return new;
end;
$$;
revoke all on function private.guard_operator_settings() from public,anon,authenticated;
create trigger guard_operator_settings before update on public.restaurants for each row execute function private.guard_operator_settings();

-- A manager can read secure table links only for their assigned restaurant.
drop policy "Admins and guests read table link status" on public.restaurant_tables;
create policy "Managers read own secure table links" on public.restaurant_tables for select to authenticated using(public.is_restaurant_admin(restaurant_id));
alter policy "Public read published restaurants" on public.restaurants using(is_published and account_status='active');
alter policy "Admins and guests read restaurant profile" on public.restaurants using(public.is_restaurant_admin(id) or (is_published and account_status='active'));
create or replace function public.public_table_status(p_slug text,p_table_number integer) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.restaurant_tables t join public.restaurants r on r.id=t.restaurant_id
 where r.slug=p_slug and r.is_published and r.account_status='active' and t.table_number=p_table_number and t.is_active)
$$;
revoke all on function public.public_table_status(text,integer) from public;
grant execute on function public.public_table_status(text,integer) to anon,authenticated;

-- Browser clients submit guest feedback through a token-checked endpoint.
revoke insert on public.guest_feedback from anon,authenticated;
revoke insert(restaurant_id,table_number,overall,food_rating,ambience_rating,service_rating,visit_again,message) on public.guest_feedback from anon,authenticated;
drop policy if exists "Guests can submit feedback" on public.guest_feedback;
drop policy if exists "Guests can request service for active tables" on public.guest_requests;
create or replace function public.submit_guest_feedback(p_slug text,p_table_number integer,p_access_token text,p_entry jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare rid uuid; tid uuid; result uuid;
begin
 select r.id,t.id into rid,tid from public.restaurants r join public.restaurant_tables t on t.restaurant_id=r.id
 where r.slug=p_slug and r.is_published and r.account_status='active' and t.table_number=p_table_number and t.is_active and t.access_token=p_access_token;
 if tid is null then raise exception 'This table link is invalid or offline.' using errcode='42501'; end if;
 insert into public.guest_feedback(restaurant_id,table_id,table_number,overall,food_rating,ambience_rating,service_rating,visit_again,message)
 values(rid,tid,p_table_number,nullif(p_entry->>'overall',''),nullif(p_entry->>'foodRating','')::smallint,nullif(p_entry->>'ambienceRating','')::smallint,nullif(p_entry->>'serviceRating','')::smallint,nullif(p_entry->>'visitAgain',''),p_entry->>'message')
 returning id into result;
 return result;
end;
$$;
revoke all on function public.submit_guest_feedback(text,integer,text,jsonb) from public;
grant execute on function public.submit_guest_feedback(text,integer,text,jsonb) to anon,authenticated;

-- Atomic operator writes, callable only from the authenticated server function.
create or replace function public.operator_save_restaurant(p_id uuid,p_data jsonb) returns uuid
language plpgsql security invoker set search_path='' as $$
declare rid uuid:=p_id;
begin
 if rid is null then
   insert into public.restaurants(name,slug,city,address,phone,category,cuisine,table_limit)
   values(btrim(p_data->>'name'),p_data->>'slug',btrim(p_data->>'city'),btrim(p_data->>'address'),p_data->>'phone',p_data->>'category',coalesce(p_data->>'cuisine',''),(p_data->>'tableLimit')::integer)
   returning id into rid;
   insert into public.restaurant_accounts(restaurant_id,admin_name,admin_email,monthly_fee,due_date)
   values(rid,btrim(p_data->>'owner'),lower(btrim(p_data->>'email')),(p_data->>'monthlyBill')::numeric,nullif(p_data->>'dueDate','')::date);
 else
   perform 1 from public.restaurants where id=rid for update;
   if not found then raise exception 'Restaurant not found'; end if;
   update public.restaurants set name=btrim(p_data->>'name'),city=btrim(p_data->>'city'),address=btrim(p_data->>'address'),
     phone=p_data->>'phone',whatsapp=p_data->>'whatsapp',category=p_data->>'category',cuisine=coalesce(p_data->>'cuisine',''),
     table_limit=(p_data->>'tableLimit')::integer,account_status=p_data->>'status' where id=rid;
   -- Changing the invited address revokes the previous login assignment.
   if exists(select 1 from public.restaurant_accounts where restaurant_id=rid and admin_email<>lower(btrim(p_data->>'email'))) then
     delete from public.restaurant_admins where restaurant_id=rid and user_id=(select admin_user_id from public.restaurant_accounts where restaurant_id=rid);
     update public.restaurant_accounts set admin_user_id=null,invite_status='not_sent',invite_error=null,invited_at=null where restaurant_id=rid;
   end if;
   update public.restaurant_accounts set admin_name=btrim(p_data->>'owner'),admin_email=lower(btrim(p_data->>'email')) where restaurant_id=rid;
 end if;
 return rid;
end;
$$;
revoke all on function public.operator_save_restaurant(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.operator_save_restaurant(uuid,jsonb) to service_role;

create or replace function public.operator_record_payment(p_id uuid,p_data jsonb,p_actor uuid) returns uuid
language plpgsql security invoker set search_path='' as $$
declare payment_id uuid;
begin
 perform 1 from public.restaurant_accounts where restaurant_id=p_id for update;
 if not found then raise exception 'Restaurant account not found'; end if;
 insert into public.restaurant_payments(restaurant_id,amount,paid_date,method,reference,collected_by)
 values(p_id,(p_data->>'amount')::numeric,(p_data->>'paidDate')::date,p_data->>'paymentMethod',coalesce(p_data->>'paymentReference',''),p_actor) returning id into payment_id;
 update public.restaurant_accounts set billing_status='paid',due_date=coalesce(nullif(p_data->>'nextDueDate','')::date,(p_data->>'paidDate')::date+interval '1 month') where restaurant_id=p_id;
 return payment_id;
end;
$$;
revoke all on function public.operator_record_payment(uuid,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.operator_record_payment(uuid,jsonb,uuid) to service_role;

create or replace function public.accept_restaurant_invite() returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
 update public.restaurant_accounts set invite_status='accepted',invite_error=null
 where admin_user_id=auth.uid() and invite_status='pending'
 and exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null);
end;
$$;
revoke all on function public.accept_restaurant_invite() from public,anon;
grant execute on function public.accept_restaurant_invite() to authenticated;

CREATE OR REPLACE FUNCTION public.publish_restaurant_setup(p_slug text, p_setup jsonb)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET row_security TO 'off'
AS $function$
declare
  restaurant_uuid uuid;
  published_time timestamptz := now();
begin
  if (select auth.uid()) is null then raise exception 'Sign in is required to publish restaurant changes.' using errcode = '42501'; end if;
  select r.id into restaurant_uuid from public.restaurants r where r.slug = btrim(p_slug) for update;
  if restaurant_uuid is null then raise exception 'Restaurant % was not found.', p_slug using errcode = 'P0002'; end if;
  if not public.is_restaurant_admin(restaurant_uuid) then raise exception 'You do not have permission to publish this restaurant.' using errcode = '42501'; end if;
  if exists (select 1 from jsonb_array_elements(coalesce(p_setup->'menuItems', '[]'::jsonb)) as item(value) where not exists (select 1 from jsonb_array_elements(coalesce(p_setup->'menuCategories', '[]'::jsonb)) as category(value) where category.value->>'id' = item.value->>'category')) then raise exception 'Every dish must belong to a saved menu category.'; end if;
  update public.restaurants set name=p_setup#>>'{restaurant,name}', tagline=p_setup#>>'{restaurant,tagline}', descriptor=p_setup#>>'{restaurant,descriptor}', menu_title=p_setup#>>'{restaurant,menuTitle}', menu_subtitle=p_setup#>>'{restaurant,menuSubtitle}', menu_footer_note=p_setup#>>'{restaurant,menuFooterNote}', description=p_setup#>>'{restaurant,heroDescription}', phone=p_setup#>>'{restaurant,phone}', whatsapp=p_setup#>>'{restaurant,whatsapp}', address=p_setup#>>'{restaurant,address}', city=p_setup#>>'{restaurant,city}', google_review_url=p_setup#>>'{restaurant,googleReviewUrl}', instagram_url=p_setup#>>'{restaurant,instagramUrl}', instagram_profile_url=p_setup#>>'{restaurant,instagramProfileUrl}', maps_url=p_setup#>>'{restaurant,mapsUrl}', logo_url=p_setup#>>'{restaurant,logoUrl}', cover_image_url=p_setup#>>'{restaurant,coverImageUrl}', wifi_network=p_setup#>>'{restaurant,wifiNetwork}', wifi_password=p_setup#>>'{restaurant,wifiPassword}', opening_hours=coalesce(p_setup#>'{restaurant,openingHours}', '{}'::jsonb), services=coalesce(p_setup->'services', '[]'::jsonb), is_published=true where id=restaurant_uuid;
  insert into public.restaurant_tables (restaurant_id, table_number, label, is_active) select restaurant_uuid, (entry.value->>'number')::integer, 'Table ' || (entry.value->>'number'), coalesce((entry.value->>'isActive')::boolean, true) from jsonb_array_elements(coalesce(p_setup->'tables', '[]'::jsonb)) as entry(value) on conflict (restaurant_id, table_number) do update set label=excluded.label, is_active=excluded.is_active;
  delete from public.restaurant_tables t where t.restaurant_id=restaurant_uuid and not exists (select 1 from jsonb_array_elements(coalesce(p_setup->'tables', '[]'::jsonb)) as entry(value) where (entry.value->>'number')::integer=t.table_number);
  insert into public.menu_categories (restaurant_id, category_key, name, subtitle, image_url, sort_order, is_active) select restaurant_uuid, entry.value->>'id', entry.value->>'name', nullif(entry.value->>'subtitle',''), nullif(entry.value->>'imageUrl',''), (entry.ordinality-1)::integer, true from jsonb_array_elements(coalesce(p_setup->'menuCategories','[]'::jsonb)) with ordinality as entry(value,ordinality) on conflict (restaurant_id,category_key) do update set name=excluded.name, subtitle=excluded.subtitle, image_url=excluded.image_url, sort_order=excluded.sort_order, is_active=true;
  insert into public.menu_items (restaurant_id,category_id,source_id,name,description,price,is_vegetarian,is_maharaja_special,is_todays_special,is_popular,image_url,portion_label,taste_note,spiciness_level,tags,is_available,sort_order) select restaurant_uuid, category.id, item.value->>'id', item.value->>'name', nullif(item.value->>'description',''), (item.value->>'price')::numeric, coalesce((item.value->>'isVegetarian')::boolean,false), coalesce((item.value->>'isMaharajaSpecial')::boolean,false), coalesce((item.value->>'isTodaysSpecial')::boolean,false), coalesce((item.value->>'isPopular')::boolean,false), nullif(item.value->>'imageUrl',''), nullif(item.value->>'portionLabel',''), nullif(item.value->>'tasteNote',''), nullif(item.value->>'spicinessLevel','')::smallint, array(select jsonb_array_elements_text(coalesce(item.value->'tags','[]'::jsonb))), coalesce((item.value->>'isAvailable')::boolean,true), (item.ordinality-1)::integer from jsonb_array_elements(coalesce(p_setup->'menuItems','[]'::jsonb)) with ordinality as item(value,ordinality) join public.menu_categories category on category.restaurant_id=restaurant_uuid and category.category_key=item.value->>'category' on conflict (restaurant_id,source_id) do update set category_id=excluded.category_id,name=excluded.name,description=excluded.description,price=excluded.price,is_vegetarian=excluded.is_vegetarian,is_maharaja_special=excluded.is_maharaja_special,is_todays_special=excluded.is_todays_special,is_popular=excluded.is_popular,image_url=excluded.image_url,portion_label=excluded.portion_label,taste_note=excluded.taste_note,spiciness_level=excluded.spiciness_level,tags=excluded.tags,is_available=excluded.is_available,sort_order=excluded.sort_order;
  delete from public.menu_items i where i.restaurant_id=restaurant_uuid and not exists (select 1 from jsonb_array_elements(coalesce(p_setup->'menuItems','[]'::jsonb)) as item(value) where item.value->>'id'=i.source_id);
  delete from public.menu_categories c where c.restaurant_id=restaurant_uuid and not exists (select 1 from jsonb_array_elements(coalesce(p_setup->'menuCategories','[]'::jsonb)) as category(value) where category.value->>'id'=c.category_key);
  insert into public.restaurant_drafts (restaurant_id,draft,updated_at) values (restaurant_uuid,p_setup,published_time) on conflict (restaurant_id) do update set draft=excluded.draft, updated_at=excluded.updated_at;
  return published_time;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.submit_guest_request(p_slug text, p_table_number integer, p_access_token text, p_request_type text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_restaurant_id uuid;
  v_table_id uuid;
  v_request_id uuid;
begin
  if p_slug is null or char_length(btrim(p_slug)) not between 1 and 80
    or p_table_number is null or p_table_number < 1
    or p_access_token is null or char_length(btrim(p_access_token)) < 32
    or p_request_type is null or char_length(btrim(p_request_type)) not between 1 and 64 then
    raise exception 'This table link is invalid. Scan the current QR code and try again.'
      using errcode = '22023';
  end if;

  select r.id into v_restaurant_id
  from public.restaurants r
  where r.slug = btrim(p_slug) and r.is_published and r.account_status='active';

  if v_restaurant_id is null then
    raise exception 'This restaurant link is unavailable.' using errcode = 'P0002';
  end if;

  select t.id into v_table_id
  from public.restaurant_tables t
  where t.restaurant_id = v_restaurant_id
    and t.table_number = p_table_number
    and t.is_active
    and t.access_token = btrim(p_access_token);

  if v_table_id is null then
    raise exception 'This table link is invalid or offline.' using errcode = '42501';
  end if;

  insert into public.guest_requests (restaurant_id, table_id, table_number, request_type)
  values (v_restaurant_id, v_table_id, p_table_number, btrim(p_request_type))
  returning id into v_request_id;

  return v_request_id;
end;
$function$
;


