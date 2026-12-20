-- Keep retries and admin assignment changes atomic.
alter table public.restaurants add column creation_request_id uuid unique;
alter table public.restaurant_payments add column request_id uuid unique;
alter table public.restaurant_accounts add column access_version bigint not null default 0;

create or replace function public.operator_save_restaurant(p_id uuid,p_data jsonb) returns uuid
language plpgsql security invoker set search_path='' as $$
declare rid uuid:=p_id; request_key uuid:=(p_data->>'requestId')::uuid;
begin
 if rid is null then
   if request_key is null then raise exception 'Creation request ID required'; end if;
   perform pg_advisory_xact_lock(hashtextextended('restaurant-create:'||request_key::text,0));
   select id into rid from public.restaurants where creation_request_id=request_key;
   if found then return rid; end if;
   insert into public.restaurants(name,slug,city,address,phone,whatsapp,category,cuisine,table_limit,creation_request_id)
   values(btrim(p_data->>'name'),p_data->>'slug',btrim(p_data->>'city'),btrim(p_data->>'address'),p_data->>'phone',p_data->>'whatsapp',p_data->>'category',coalesce(p_data->>'cuisine',''),(p_data->>'tableLimit')::integer,request_key)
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
     update public.restaurant_accounts set admin_user_id=null,invite_status='not_sent',invite_error=null,invited_at=null,access_version=access_version+1 where restaurant_id=rid;
   end if;
   update public.restaurant_drafts set draft=jsonb_set(draft,'{restaurant}',coalesce(draft->'restaurant','{}'::jsonb)||jsonb_build_object(
      'name',btrim(p_data->>'name'),'city',btrim(p_data->>'city'),'address',btrim(p_data->>'address'),
      'phone',p_data->>'phone','whatsapp',p_data->>'whatsapp')),updated_at=now() where restaurant_id=rid;
   update public.restaurant_accounts set admin_name=btrim(p_data->>'owner'),admin_email=lower(btrim(p_data->>'email')) where restaurant_id=rid;
 end if;
 return rid;
end;
$$;
revoke all on function public.operator_save_restaurant(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.operator_save_restaurant(uuid,jsonb) to service_role;

create or replace function public.operator_record_payment(p_id uuid,p_data jsonb,p_actor uuid) returns uuid
language plpgsql security invoker set search_path='' as $$
declare payment_id uuid; request_key uuid:=(p_data->>'requestId')::uuid; cycle text;
begin
 select billing_cycle into cycle from public.restaurant_accounts where restaurant_id=p_id for update;
 if not found then raise exception 'Restaurant account not found'; end if;
 if request_key is null then raise exception 'Payment request ID required'; end if;
 select id into payment_id from public.restaurant_payments where request_id=request_key and restaurant_id=p_id;
 if found then return payment_id; end if;
 insert into public.restaurant_payments(restaurant_id,amount,paid_date,method,reference,collected_by,request_id)
 values(p_id,(p_data->>'amount')::numeric,(p_data->>'paidDate')::date,p_data->>'paymentMethod',coalesce(p_data->>'paymentReference',''),p_actor,request_key) returning id into payment_id;
 update public.restaurant_accounts set billing_status='paid',due_date=coalesce(nullif(p_data->>'nextDueDate','')::date,(p_data->>'paidDate')::date+case cycle when 'Annual' then interval '1 year' when 'Quarterly' then interval '3 months' else interval '1 month' end) where restaurant_id=p_id;
 return payment_id;
end;
$$;
revoke all on function public.operator_record_payment(uuid,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.operator_record_payment(uuid,jsonb,uuid) to service_role;


create or replace function public.operator_assign_restaurant_admin(p_id uuid,p_email text,p_user uuid,p_status text,p_version bigint)
returns void language plpgsql security invoker set search_path='' as $$
declare account public.restaurant_accounts;
begin
 perform 1 from public.restaurants where id=p_id for update;
 select * into account from public.restaurant_accounts where restaurant_id=p_id for update;
 if not found or account.admin_email<>p_email or account.access_version<>p_version then
   raise exception 'Admin details changed while the invitation was being sent. Reload and try again.';
 end if;
 if p_status not in ('pending','accepted') or not exists(select 1 from auth.users where id=p_user and lower(email)=p_email) then
   raise exception 'Invalid admin assignment';
 end if;
 insert into public.restaurant_admins(restaurant_id,user_id) values(p_id,p_user) on conflict do nothing;
 update public.restaurant_accounts set admin_user_id=p_user,invite_status=p_status,invited_at=now(),invite_error=null
 where restaurant_id=p_id;
end;
$$;
revoke all on function public.operator_assign_restaurant_admin(uuid,text,uuid,text,bigint) from public,anon,authenticated;
grant execute on function public.operator_assign_restaurant_admin(uuid,text,uuid,text,bigint) to service_role;

create or replace function public.operator_revoke_restaurant_admin(p_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare account public.restaurant_accounts;
begin
 perform 1 from public.restaurants where id=p_id for update;
 select * into account from public.restaurant_accounts where restaurant_id=p_id for update;
 if not found then raise exception 'Restaurant not found'; end if;
 delete from public.restaurant_admins where restaurant_id=p_id and user_id=account.admin_user_id;
 update public.restaurant_accounts set invite_status='revoked',access_version=access_version+1 where restaurant_id=p_id;
end;
$$;
revoke all on function public.operator_revoke_restaurant_admin(uuid) from public,anon,authenticated;
grant execute on function public.operator_revoke_restaurant_admin(uuid) to service_role;
