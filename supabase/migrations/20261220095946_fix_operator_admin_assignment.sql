-- Auth identities are verified through auth.admin in operator-api.
-- The database function remains executable by service_role only.
CREATE OR REPLACE FUNCTION public.operator_assign_restaurant_admin(p_id uuid, p_email text, p_user uuid, p_status text, p_version bigint)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare account public.restaurant_accounts;
begin
 perform 1 from public.restaurants where id=p_id for update;
 select * into account from public.restaurant_accounts where restaurant_id=p_id for update;
 if not found or account.admin_email<>p_email or account.access_version<>p_version then
   raise exception 'Admin details changed while the invitation was being sent. Reload and try again.';
 end if;
 if p_status not in ('pending','accepted') or p_user is null then
   raise exception 'Invalid admin assignment';
 end if;
 insert into public.restaurant_admins(restaurant_id,user_id) values(p_id,p_user) on conflict do nothing;
 update public.restaurant_accounts set admin_user_id=p_user,invite_status=p_status,invited_at=now(),invite_error=null
 where restaurant_id=p_id;
end;
$function$
;
