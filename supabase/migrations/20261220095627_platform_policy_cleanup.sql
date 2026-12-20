-- Consolidate overlapping restaurant read policies without widening access.
drop policy "Operators read restaurants" on public.restaurants;
alter policy "Admins and guests read restaurant profile" on public.restaurants
using (public.is_restaurant_admin(id) or (is_published and account_status='active') or (select private.is_platform_operator()));

-- Request IDs belong to the server-side create workflow.
create or replace function private.guard_operator_settings() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if (new.table_limit is distinct from old.table_limit or new.account_status is distinct from old.account_status
     or new.creation_request_id is distinct from old.creation_request_id)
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

-- Remove the retired, simulated loyalty option while preserving every other setting.
update public.restaurants r set services=coalesce((
 select jsonb_agg(service order by position)
 from jsonb_array_elements(r.services) with ordinality as entries(service,position)
 where service->>'id'<>'loyalty'),'[]'::jsonb)
where jsonb_typeof(r.services)='array' and r.services @> '[{"id":"loyalty"}]'::jsonb;
update public.restaurant_drafts d set draft=jsonb_set(draft,'{services}',coalesce((
 select jsonb_agg(service order by position)
 from jsonb_array_elements(d.draft->'services') with ordinality as entries(service,position)
 where service->>'id'<>'loyalty'),'[]'::jsonb))
where jsonb_typeof(d.draft->'services')='array' and d.draft->'services' @> '[{"id":"loyalty"}]'::jsonb;
